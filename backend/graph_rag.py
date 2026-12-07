"""Engine GraphRAG (LLM + Knowledge Graph) cho Trợ lý Tham quan Bảo tàng Thông minh."""

import json
import math
import re
import time
import unicodedata
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from data import ARTIFACTS, GALLERIES, KG_EDGES, KG_NODES


def normalize_vi(text: str) -> str:
    """Chuẩn hóa tiếng Việt không dấu, chữ thường để truy xuất thực thể chính xác."""
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    stripped = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", stripped.lower()).strip()


def _tokenize_vi(text: str) -> List[str]:
    """Tách từ không dấu phục vụ chỉ mục tìm kiếm TF-IDF."""
    return re.findall(r"[a-z0-9]+", normalize_vi(text))


EXTENDED_KG_PATH = (
    Path(__file__).resolve().parent / "data" / "processed" / "extended_kg.json"
)


def _load_knowledge_graph() -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Ưu tiên nạp đồ thị mở rộng từ extended_kg.json; dự phòng lùi về data.py."""
    if EXTENDED_KG_PATH.exists():
        payload = json.loads(EXTENDED_KG_PATH.read_text(encoding="utf-8"))
        return (
            payload.get("nodes", KG_NODES),
            payload.get("edges", KG_EDGES),
            payload.get("qa_index", []),
        )
    return KG_NODES, KG_EDGES, []


_ALL_NODES, _ALL_EDGES, _QA_RECORDS = _load_knowledge_graph()

_NODE_BY_ID: Dict[str, Dict[str, Any]] = {n["id"]: n for n in _ALL_NODES}
_NODE_BY_LABEL: Dict[str, str] = {}
for _n in _ALL_NODES:
    _NODE_BY_LABEL[normalize_vi(_n["label"])] = _n["id"]
    for _al in _n.get("aliases", []):
        _NODE_BY_LABEL.setdefault(normalize_vi(_al), _n["id"])

_ARTIFACT_BY_ID: Dict[str, Dict[str, Any]] = {a["id"]: a for a in ARTIFACTS}
_GALLERY_BY_ID: Dict[str, Dict[str, Any]] = {g["id"]: g for g in GALLERIES}

_ADJACENCY: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
for _edge in _ALL_EDGES:
    _ADJACENCY[_edge["source"]].append(_edge)
    _ADJACENCY[_edge["target"]].append(_edge)


class LightweightTfidfIndex:
    """Chỉ mục TF-IDF thuần Python để tìm nút & câu QA tương đồng theo Cosine."""

    def __init__(self, texts: List[str]) -> None:
        self.n_docs = len(texts)
        self.idf: Dict[str, float] = {}
        self.doc_vectors: List[Dict[str, float]] = []

        if self.n_docs == 0:
            return

        doc_tfs: List[Counter] = []
        df: Counter = Counter()
        for text in texts:
            tf = Counter(_tokenize_vi(text))
            doc_tfs.append(tf)
            for token in tf.keys():
                df[token] += 1

        self.idf = {
            token: math.log((self.n_docs + 1) / (freq + 1)) + 1.0
            for token, freq in df.items()
        }

        for tf in doc_tfs:
            raw_vec = {t: count * self.idf[t] for t, count in tf.items()}
            norm = math.sqrt(sum(v * v for v in raw_vec.values())) or 1.0
            self.doc_vectors.append({t: v / norm for t, v in raw_vec.items()})

    def search(self, query: str, top_k: int = 5) -> List[Tuple[float, int]]:
        if self.n_docs == 0:
            return []
        q_tf = Counter(_tokenize_vi(query))
        q_raw = {t: count * self.idf[t] for t, count in q_tf.items() if t in self.idf}
        if not q_raw:
            return []
        q_norm = math.sqrt(sum(v * v for v in q_raw.values())) or 1.0
        q_vec = {t: v / q_norm for t, v in q_raw.items()}

        scored: List[Tuple[float, int]] = []
        for idx, doc_vec in enumerate(self.doc_vectors):
            dot = sum(val * doc_vec[t] for t, val in q_vec.items() if t in doc_vec)
            if dot > 0.0:
                scored.append((dot, idx))
        scored.sort(reverse=True)
        return scored[:top_k]


_NODE_INDEX = LightweightTfidfIndex(
    [f"{n['label']} {n.get('summary', '')}" for n in _ALL_NODES]
)
_QA_INDEX = LightweightTfidfIndex(
    [
        f"{q['query']} {' '.join(q.get('entities', []))} {q.get('doc_name') or ''}"
        for q in _QA_RECORDS
    ]
)

_EXTRA_KEYWORDS: Dict[str, List[str]] = {
    "art_trongdong": ["trong dong", "ngoc lu", "chim lac", "mat troi", "dong son", "ngoc lu ha nam"],
    "art_anvang": ["an vang", "hoang de chi bao", "kim an", "an kiem", "bao dai"],
    "art_cuudinh": ["cuu dinh", "cao dinh", "chin dinh", "the to mieu", "cuu dinh hue"],
    "art_mocban": ["moc ban", "van go", "quoc su quan", "dai nam thuc luc"],
    "art_biatiensi": ["bia tien si", "van mieu", "rua da", "hien tai nguyen khi", "quoc tu giam"],
    "art_chuongvanban": ["chuong van ban", "chua van ban", "do son hai phong"],
    "art_quanam": ["quan am", "nghin mat", "nghin tay", "but thap", "tuong phat"],
    "art_gomchudau": ["gom chu dau", "binh gom", "hoa lam", "binh ty ba", "cu lao cham"],
    "dyn_hungvuong": ["hung vuong", "van lang", "co dai", "van hoa dong son"],
    "dyn_tran": ["nha tran", "thoi tran", "dong a", "nguyen mong", "ly tran"],
    "dyn_le": ["nha le", "le so", "le trung hung", "thoi le"],
    "dyn_nguyen": ["nha nguyen", "trieu nguyen", "hoang thanh hue", "phu xuan"],
    "per_minhmang": ["minh mang"],
    "per_baodai": ["bao dai", "thoai vi"],
    "per_lethanhtong": ["le thanh tong", "hong duc"],
    "per_trannhantong": ["tran nhan tong", "phat hoang"],
    "per_truongthonam": ["truong tho nam"],
    "evt_1945": ["cach mang thang tam", "ngo mon", "trao an", "thang tam 1945"],
    "evt_unesco": ["unesco", "di san tu lieu", "di san the gioi"],
    "evt_conduongtoluabien": ["con duong to lua", "to lua tren bien"],
    "evt_truclam": ["truc lam", "yen tu", "thien phai truc lam"],
    "mat_dong": ["chat lieu dong", "hop kim dong", "duc dong", "dong thau"],
    "mat_vang": ["vang rong", "chat lieu vang", "10 78"],
    "mat_gom": ["men tro trau", "lam coban", "gom hoa lam"],
}

_HISTORY_DOMAIN_CUES = (
    "lich su", "hien vat", "bao vat", "co vat", "ky vat",
    "di san", "di tich", "van hoa", "trieu dai", "phong kien",
    "nha ly", "nha tran", "nha le", "nha nguyen", "nha ho", "nha dinh", "nha tien le",
    "dong son", "hung vuong", "van lang", "au lac", "bach dang", "dien bien phu",
    "khang chien", "chien dich", "chien tranh", "cach mang", "khoi nghia",
    "hoang de", "duc vua", "nha vua", "danh tuong", "anh hung", "liet si",
    "the ky", "nien dai", "thoi ky", "unesco",
)

_LOGISTICS_OOS_CUES = (
    "gia ve", "ve vao cua", "mo cua", "ngay le", "xe buyt", "bai do xe",
    "cang tin", "do an", "tinh nguyen vien", "huong dan vien du lich",
    "dien tich", "met vuong", "tau du lich", "audio guide", "tai nghe",
    "tong so luong hien vat luu kho", "so do phan bo", "ban do phan bo",
)


def _detect_intent(norm_q: str) -> str:
    """Phân loại ý định câu hỏi dựa trên taxonomy của Vimuseum_QA."""
    if any(k in norm_q for k in ["so sanh", "khac nhau", "khac gi", "ke thua", "diem chung"]):
        return "compare"
    if any(k in norm_q for k in ["nhung bao vat nao", "nhung hien vat nao", "gom nhung", "liet ke", "co nhung", "bao nhieu bao vat"]):
        return "listing"
    if any(k in norm_q for k in ["o dau", "phong nao", "tang may", "vi tri", "khu nao", "chien truong nao", "noi nao"]):
        return "location"
    if any(k in norm_q for k in ["nam nao", "khi nao", "thoi ky nao", "giai doan nao", "the ky", "thoi gian", "nien dai"]):
        return "temporal"
    if any(k in norm_q for k in ["chat lieu", "lam bang", "duc tu", "bang gi", "thanh phan"]):
        return "material"
    if any(k in norm_q for k in ["vi vua nao", "ai la", "bac si nao", "tuong nao", "tac gia", "nhan vat", "ai cho", "ai sang lap"]):
        return "person"
    if any(k in norm_q for k in ["su kien", "chien dich", "unesco", "y nghia", "tai sao", "tac dong"]):
        return "event"
    return "factoid"


def _is_history_domain(question: str) -> bool:
    """Kiểm tra câu hỏi có thuộc miền Lịch sử - Di sản (loại trừ hỏi hậu cần/vé/xe buýt)."""
    norm_q = normalize_vi(question)
    if any(cue in norm_q for cue in _LOGISTICS_OOS_CUES):
        return False
    if any(cue in norm_q for cue in _HISTORY_DOMAIN_CUES):
        return True
    if re.search(r"\b(nam\s+(9\d{2}|1[0-8]\d{2}|19[0-8]\d|199[0-4]))\b", norm_q):
        return True
    return False


_GENERIC_LABELS = {
    "ha noi", "viet nam", "truyen thong", "the gioi", "hoa binh", "quan doi",
    "mien nam", "mien bac", "khong quan", "hai quan", "bo binh", "bao tang",
    "chien tranh", "giai phong", "cach mang", "chien thang", "doc lap",
    "bao tang lich su quan su viet nam", "quan doi nhan dan viet nam",
    "hoi thao", "ngon ngu", "ban do", "thuc an", "tu dien", "lich su",
    "van hoa", "dat nuoc", "nhan dan", "bo doi", "hien vat", "ky vat",
}

_NODE_WORD_BOUNDARY_CACHE: Dict[str, Tuple[str, re.Pattern]] = {}
for _n in _ALL_NODES:
    _nl = normalize_vi(_n["label"])
    if _nl and _nl not in _GENERIC_LABELS:
        _NODE_WORD_BOUNDARY_CACHE[_n["id"]] = (
            _nl,
            re.compile(rf"(?<!\w){re.escape(_nl)}(?!\w)"),
        )

_EXTRA_KW_COMPILED: Dict[str, List[Tuple[str, re.Pattern]]] = {
    nid: [(kw, re.compile(rf"(?<!\w){re.escape(kw)}(?!\w)")) for kw in kws]
    for nid, kws in _EXTRA_KEYWORDS.items()
}


def _extract_seed_nodes(
    question: str, artifact_id: Optional[str]
) -> Tuple[List[str], Optional[Dict[str, Any]], float]:
    """Tìm hạt giống lai: khớp cụm thực thể chuẩn (word-boundary) + TF-IDF trên qa_index & nodes."""
    seeds: List[str] = []
    if artifact_id and artifact_id in _NODE_BY_ID:
        seeds.append(artifact_id)

    norm_q = normalize_vi(question)
    norm_q_acc = re.sub(r"\s+", " ", question.lower()).strip()

    # 1. Khớp cụm thực thể trực tiếp (nhanh O(1) pre-check substring trước khi dùng regex)
    scored: List[Tuple[float, str]] = []
    for node in _ALL_NODES:
        nid = node["id"]
        score = 0.0
        is_core = node.get("scope") == "core"

        cached = _NODE_WORD_BOUNDARY_CACHE.get(nid)
        if cached is not None:
            norm_label, pat = cached
            if (len(norm_label) >= 8 or is_core) and norm_label in norm_q:
                if pat.search(norm_q):
                    # Với nút mở rộng ngắn (< 16 ký tự), ưu tiên khớp có dấu để tránh trùng âm (vd "phan khac" vs "Phan Khắc")
                    raw_label = node["label"].lower()
                    if is_core or len(norm_label) >= 16 or raw_label in norm_q_acc:
                        score += 14.0

        for kw, kw_pat in _EXTRA_KW_COMPILED.get(nid, []):
            if kw in norm_q and kw_pat.search(norm_q):
                score += 10.0

        if score >= 8.0:
            scored.append((score, nid))

    scored.sort(reverse=True)
    for _, nid in scored[:4]:
        if nid not in seeds:
            seeds.append(nid)

    # 2. Tìm kiếm lai trên 676 QA mẫu (Vimuseum_QA) với ngưỡng phân tách rõ OOS
    best_qa: Optional[Dict[str, Any]] = None
    best_qa_score = 0.0
    qa_hits = _QA_INDEX.search(question, top_k=3)
    if qa_hits and qa_hits[0][0] >= 0.42:
        best_qa_score, qa_idx = qa_hits[0]
        best_qa = _QA_RECORDS[qa_idx]

        doc_name = best_qa.get("doc_name")
        if doc_name:
            doc_nid = _NODE_BY_LABEL.get(normalize_vi(doc_name))
            if doc_nid and doc_nid not in seeds:
                seeds.append(doc_nid)

        for ent in best_qa.get("entities", []):
            ent_norm = normalize_vi(ent)
            if ent_norm in _GENERIC_LABELS:
                continue
            ent_nid = _NODE_BY_LABEL.get(ent_norm)
            if ent_nid and ent_nid not in seeds and len(seeds) < 5:
                seeds.append(ent_nid)

    # 3. Bổ sung bằng TF-IDF trên mô tả 1.372 nút nếu vẫn chưa có hạt giống
    if not seeds:
        for sim, n_idx in _NODE_INDEX.search(question, top_k=3):
            if sim < 0.42:
                break
            nid = _ALL_NODES[n_idx]["id"]
            if normalize_vi(_ALL_NODES[n_idx]["label"]) in _GENERIC_LABELS:
                continue
            if nid not in seeds:
                seeds.append(nid)

    # 4. Chỉ fallback nếu hỏi đúng về tổng quan bảo tàng (KHÔNG đoán bừa)
    if not seeds:
        if any(k in norm_q for k in ["tong quan bao tang", "gioi thieu bao tang", "cac trieu dai trong bao tang", "so sanh cac trieu dai"]):
            seeds = ["dyn_hungvuong", "dyn_tran", "dyn_le", "dyn_nguyen"]
        elif any(k in norm_q for k in ["lo trinh tham quan", "cac phong trung bay"]):
            seeds = ["gal_dongson", "gal_lytran", "gal_trieunguyen", "gal_gomsu"]

    return seeds, best_qa, best_qa_score


_INTENT_REL_BOOST: Dict[str, Set[str]] = {
    "location": {"TRƯNG_BÀY_TẠI"},
    "temporal": {"THUỘC_TRIỀU_ĐẠI", "GẮN_VỚI_SỰ_KIỆN"},
    "material": {"CHẾ_TÁC_TỪ"},
    "person": {"LIÊN_QUAN_NHÂN_VẬT", "SÁNG_LẬP"},
    "event": {"GẮN_VỚI_SỰ_KIỆN", "SÁNG_LẬP"},
    "compare": {"KẾ_THỪA_BỞI", "THUỘC_TRIỀU_ĐẠI", "CHẾ_TÁC_TỪ"},
    "listing": {"THUỘC_TRIỀU_ĐẠI", "TRƯNG_BÀY_TẠI", "GẮN_VỚI_SỰ_KIỆN"},
}


def _traverse_2hop(
    seed_ids: List[str],
    intent: str = "factoid",
    max_edges: int = 14,
) -> Tuple[List[str], List[Dict[str, Any]]]:
    """Duyệt 2-hop BFS qua bảng kề, gắn nhãn hop (1/2) và ưu tiên cạnh khớp ý định."""
    visited_nodes: Set[str] = set(seed_ids)
    selected_edges: List[Dict[str, Any]] = []
    seen_edge_ids: Set[str] = set()
    boost_rels = _INTENT_REL_BOOST.get(intent, set())

    # Hop 1: cạnh nối trực tiếp với seed_ids (ưu tiên quan hệ khớp intent)
    hop1_candidates: List[Tuple[int, Dict[str, Any]]] = []
    for sid in seed_ids:
        for edge in _ADJACENCY.get(sid, []):
            if edge["id"] in seen_edge_ids:
                continue
            seen_edge_ids.add(edge["id"])
            rel_score = 2 if edge["relation"] in boost_rels else 0
            if edge.get("scope") == "core":
                rel_score += 1
            hop1_candidates.append((rel_score, edge))

    hop1_candidates.sort(key=lambda item: item[0], reverse=True)
    hop1_limit = min(len(hop1_candidates), max(8, max_edges - 4))
    hop1_nodes: Set[str] = set()
    for _, edge in hop1_candidates[:hop1_limit]:
        selected_edges.append({**edge, "hop": 1})
        hop1_nodes.add(edge["source"])
        hop1_nodes.add(edge["target"])
        visited_nodes.update([edge["source"], edge["target"]])

    # Hop 2: xếp hạng cạnh từ các nút biên Hop 1 (tránh bùng nổ từ nút chuyên đề rộng)
    if len(selected_edges) < max_edges:
        hop2_candidates: List[Tuple[int, Dict[str, Any]]] = []
        hop2_seen: Set[str] = set(e["id"] for e in selected_edges)
        for nid in hop1_nodes:
            is_broad_gallery = nid.startswith("gal_vm_chuyen_de_")
            for edge in _ADJACENCY.get(nid, []):
                if edge["id"] in hop2_seen:
                    continue
                hop2_seen.add(edge["id"])
                score = 0
                if edge["source"] in visited_nodes and edge["target"] in visited_nodes:
                    score += 4
                if edge["relation"] in boost_rels:
                    score += 3
                other_id = edge["target"] if edge["source"] == nid else edge["source"]
                other_type = (_NODE_BY_ID.get(other_id) or {}).get("type", "")
                if other_type in ("person", "event", "dynasty", "material"):
                    score += 1
                if is_broad_gallery:
                    score -= 3
                hop2_candidates.append((score, edge))

        hop2_candidates.sort(key=lambda item: item[0], reverse=True)
        remaining = max_edges - len(selected_edges)
        for _, edge in hop2_candidates[:remaining]:
            selected_edges.append({**edge, "hop": 2})
            visited_nodes.update([edge["source"], edge["target"]])

    return list(visited_nodes), selected_edges


def _call_gemini_optional(api_key: str, question: str, facts: List[str], triples_text: List[str]) -> Optional[str]:
    """Tùy chọn gọi Gemini API nếu người dùng nhập API Key, có context GraphRAG chống ảo giác."""
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={api_key.strip()}"
    )
    prompt = (
        "Bạn là Trợ lý Hướng dẫn viên Bảo tàng Thông minh sử dụng công nghệ GraphRAG.\n"
        "Hãy trả lời câu hỏi của khách tham quan bằng tiếng Việt tự nhiên, súc tích, giàu chiều sâu văn hóa - lịch sử, "
        "CHỈ dựa trên đồ thị tri thức được cung cấp dưới đây.\n\n"
        f"Câu hỏi: {question}\n\n"
        "Bộ ba tri thức (Knowledge Graph Triples):\n"
        + "\n".join(f"- {t}" for t in triples_text)
        + "\n\nThông tin chi tiết hiện vật:\n"
        + "\n".join(f"- {f}" for f in facts)
    )
    payload = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 550},
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            candidates = body.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts and "text" in parts[0]:
                    return parts[0]["text"].strip()
    except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError):
        return None
    return None


def _synthesize_local_answer(
    question: str,
    seed_ids: List[str],
    edges: List[Dict[str, Any]],
    intent: str = "factoid",
    best_qa: Optional[Dict[str, Any]] = None,
    qa_score: float = 0.0,
) -> Tuple[str, List[str]]:
    """Tổng hợp câu trả lời bám sát đồ thị (0% ảo giác) theo ý định và cả dữ liệu Vimuseum_QA."""
    matched_artifacts = [_ARTIFACT_BY_ID[sid] for sid in seed_ids if sid in _ARTIFACT_BY_ID]
    lines: List[str] = []

    if matched_artifacts and intent not in ("compare", "listing"):
        primary = matched_artifacts[0]
        gallery = _GALLERY_BY_ID.get(primary["gallery_id"])
        lines.append(f"**{primary['name']}** ({primary['year']} — {primary['dynasty']})")

        if intent == "location" and gallery:
            lines.append(
                f"• **Vị trí trưng bày:** {gallery['name']} (Tầng {gallery['floor']}, Mã {gallery['code']}) — "
                f"hiện có {gallery['current_occupancy']}/{gallery['capacity']} khách."
            )
            lines.append(f"• **Giới thiệu nhanh:** {primary['description']}")
        elif intent == "temporal":
            lines.append(f"• **Niên đại & Triều đại:** {primary['year']} — {primary['dynasty']}.")
            lines.append(f"• **Ý nghĩa lịch sử:** {primary['historical_significance']}")
        elif intent == "material":
            lines.append(f"• **Chất liệu chế tác:** {primary['material']}.")
            mat_facts = [e["fact"] for e in edges if e["relation"] == "CHẾ_TÁC_TỪ"]
            for mf in mat_facts[:2]:
                lines.append(f"- {mf}")
        else:
            lines.append(f"{primary['description']}")
            lines.append(f"\n• **Ý nghĩa lịch sử:** {primary['historical_significance']}")
            lines.append(f"• **Chất liệu chế tác:** {primary['material']}.")
            if gallery:
                lines.append(
                    f"• **Vị trí trưng bày:** {gallery['name']} (Tầng {gallery['floor']}, Mã {gallery['code']}) — "
                    f"hiện có {gallery['current_occupancy']}/{gallery['capacity']} khách."
                )
            if primary.get("highlights"):
                lines.append("\n**Điểm nhấn nổi bật:**")
                for h in primary["highlights"][:2]:
                    lines.append(f"- {h}")

        rel_filter = ("GẮN_VỚI_SỰ_KIỆN", "LIÊN_QUAN_NHÂN_VẬT", "SÁNG_LẬP")
        extra_facts: List[str] = []
        seen_f: Set[str] = set()
        for e in edges:
            if e["relation"] in rel_filter and e["fact"] not in seen_f:
                seen_f.add(e["fact"])
                extra_facts.append(e["fact"])
        if extra_facts:
            lines.append("\n**Thông tin lịch sử liên quan:**")
            for f in extra_facts[:3]:
                lines.append(f"- {f}")

    elif best_qa and qa_score >= 0.42 and intent not in ("compare", "listing"):
        ref_ans = best_qa["reference_answer"].strip()
        lines.append(ref_ans)

        seen_facts: Set[str] = {normalize_vi(ref_ans)}
        extra_graph_facts: List[str] = []
        for e in edges:
            norm_f = normalize_vi(e["fact"])
            if norm_f not in seen_facts:
                seen_facts.add(norm_f)
                extra_graph_facts.append(e["fact"])
        if extra_graph_facts:
            lines.append("\n**Thông tin liên quan thêm:**")
            for f in extra_graph_facts[:3]:
                lines.append(f"- {f}")

    else:
        lines.append("**Thông tin lịch sử liên quan:**")
        seen_facts = set()
        for e in edges[:6]:
            norm_f = normalize_vi(e["fact"])
            if norm_f not in seen_facts:
                seen_facts.add(norm_f)
                lines.append(f"• {e['fact']}")
        if matched_artifacts:
            gal_names = []
            for a in matched_artifacts:
                g = _GALLERY_BY_ID.get(a["gallery_id"])
                if g:
                    gal_names.append(f"{a['name']} tại {g['name']}")
            if gal_names:
                lines.append("\n• **Gợi ý tham quan trực tiếp:** " + "; ".join(gal_names) + ".")

    # Gợi ý câu hỏi tiếp theo (động theo nút lõi hoặc nút Vimuseum_QA)
    if matched_artifacts:
        p = matched_artifacts[0]
        suggestions = [
            f"Vị trí trưng bày và điểm nhấn của {p['name']} là gì?",
            f"Nhân vật và sự kiện nào liên quan đến {p['name']}?",
            "Những bảo vật nào cùng thời kỳ hoặc được UNESCO công nhận?",
        ]
    elif seed_ids and seed_ids[0] in _NODE_BY_ID:
        seed_label = _NODE_BY_ID[seed_ids[0]]["label"]
        suggestions = [
            f"Nhân vật và sự kiện lịch sử nào gắn với {seed_label}?",
            f"{seed_label} thuộc nhóm trưng bày nào?",
            "Ấn vàng Hoàng đế chi bảo gắn với sự kiện lịch sử nào?",
        ]
    else:
        suggestions = [
            "Hiện vật này gắn với nhân vật lịch sử và sự kiện nào?",
            "So sánh nghệ thuật đúc đồng Đông Sơn và Triều Nguyễn",
            "Những bảo vật nào được UNESCO vinh danh trong bảo tàng?",
        ]

    return "\n".join(lines), suggestions


def _with_latency(payload: Dict[str, Any], started_at: float) -> Dict[str, Any]:
    payload["latency_ms"] = round((time.perf_counter() - started_at) * 1000, 2)
    return payload


def query_graph_rag(
    question: str,
    artifact_id: Optional[str] = None,
    api_key: Optional[str] = None,
) -> Dict[str, Any]:
    """Thực thi truy vấn GraphRAG: trích xuất thực thể -> duyệt đồ thị 2-hop -> sinh câu trả lời."""
    t0 = time.perf_counter()
    norm_q = normalize_vi(question)
    intent = _detect_intent(norm_q)

    # Chặn sớm câu hỏi hậu cần ngoài phạm vi (giá vé, xe buýt, mở cửa, căng tin...) trừ khi có artifact_id
    if not artifact_id and any(cue in norm_q for cue in _LOGISTICS_OOS_CUES):
        return _with_latency(
            {
                "question": question,
                "answer": "Xin lỗi, câu hỏi này nằm ngoài phạm vi tri thức lịch sử và bảo tàng của hệ thống.",
                "engine_mode": "OOS Guard (Out-of-Scope Blocked)",
                "intent": "out_of_scope",
                "is_oos": True,
                "seed_node_ids": [],
                "matched_node_ids": [],
                "traversed_edge_ids": [],
                "triples": [],
                "suggestions": [
                    "Trống đồng Ngọc Lũ thuộc thời kỳ nào và trưng bày ở đâu?",
                    "Ấn vàng Hoàng đế chi bảo gắn với vị vua và sự kiện lịch sử nào?",
                    "Những bảo vật nào được UNESCO công nhận Di sản Tư liệu?",
                ],
            },
            t0,
        )

    seed_ids, best_qa, qa_score = _extract_seed_nodes(question, artifact_id)

    # Tầng 2 & Tầng 3: Không trúng đồ thị -> phân biệt Lịch sử mở vs. Ngoài phạm vi (OOS)
    if not seed_ids:
        if _is_history_domain(question):
            open_answer: Optional[str] = None
            engine_mode = "Open History Mode (Offline Guidance)"
            if api_key and api_key.strip():
                open_answer = _call_gemini_optional(
                    api_key,
                    question,
                    ["Câu hỏi thuộc chủ đề Lịch sử Việt Nam / Thế giới ngoài kho tri thức nội bộ của bảo tàng."],
                    [],
                )
                if open_answer:
                    engine_mode = "Open History Mode (Gemini)"
            if not open_answer:
                open_answer = (
                    "Chủ đề lịch sử này hiện chưa có trong kho tri thức nội bộ của bảo tàng "
                    "(gồm 8 bảo vật quốc gia và dữ liệu Vimuseum_QA). "
                    "Bạn có thể cấu hình **Gemini API Key** để hỏi kiến thức lịch sử mở, "
                    "hoặc hỏi về các hiện vật/chiến dịch trong bảo tàng."
                )
            return _with_latency(
                {
                    "question": question,
                    "answer": open_answer,
                    "engine_mode": engine_mode,
                    "intent": intent,
                    "is_oos": False,
                    "seed_node_ids": [],
                    "matched_node_ids": [],
                    "traversed_edge_ids": [],
                    "triples": [],
                    "suggestions": [
                        "Trống đồng Ngọc Lũ thuộc thời kỳ nào và trưng bày ở đâu?",
                        "Chiếc áo dù ngụy trang của Trung tướng Lê Hữu Đức ở chiến trường nào?",
                        "Ấn vàng Hoàng đế chi bảo gắn với sự kiện lịch sử nào?",
                    ],
                },
                t0,
            )

        return _with_latency(
            {
                "question": question,
                "answer": "Xin lỗi, câu hỏi này nằm ngoài phạm vi tri thức lịch sử và bảo tàng của hệ thống.",
                "engine_mode": "OOS Guard (Out-of-Scope Blocked)",
                "intent": "out_of_scope",
                "is_oos": True,
                "seed_node_ids": [],
                "matched_node_ids": [],
                "traversed_edge_ids": [],
                "triples": [],
                "suggestions": [
                    "Trống đồng Ngọc Lũ thuộc thời kỳ nào và trưng bày ở đâu?",
                    "Ấn vàng Hoàng đế chi bảo gắn với vị vua và sự kiện lịch sử nào?",
                    "Những bảo vật nào được UNESCO công nhận Di sản Tư liệu?",
                ],
            },
            t0,
        )

    node_ids, traversed_edges = _traverse_2hop(seed_ids, intent=intent)

    triples = []
    triples_text = []
    for e in traversed_edges:
        src = _NODE_BY_ID[e["source"]]["label"]
        tgt = _NODE_BY_ID[e["target"]]["label"]
        hop_num = e.get("hop", 1)
        triples.append(
            {
                "id": e["id"],
                "source": src,
                "relation": e["relation"],
                "target": tgt,
                "fact": e["fact"],
                "hop": hop_num,
            }
        )
        triples_text.append(f"[Hop {hop_num}] ({src}) -[{e['relation']}]-> ({tgt}): {e['fact']}")

    facts: List[str] = []
    for nid in node_ids:
        if nid in _ARTIFACT_BY_ID:
            art = _ARTIFACT_BY_ID[nid]
            gal = _GALLERY_BY_ID.get(art["gallery_id"])
            gal_name = gal["name"] if gal else art["gallery_id"]
            facts.append(
                f"{art['name']} ({art['year']}, {art['dynasty']}, chất liệu {art['material']}, trưng bày tại {gal_name}): "
                f"{art['description']} Ý nghĩa: {art['historical_significance']}"
            )
    if best_qa:
        facts.insert(0, best_qa["reference_answer"])

    llm_mode = "Local GraphRAG Engine (Zero-Hallucination)"
    answer: Optional[str] = None
    if api_key and api_key.strip():
        answer = _call_gemini_optional(api_key, question, facts, triples_text)
        if answer:
            llm_mode = "Gemini 2.0 Flash + Knowledge Graph Grounding"

    suggestions: List[str]
    if not answer:
        answer, suggestions = _synthesize_local_answer(
            question,
            seed_ids,
            traversed_edges,
            intent=intent,
            best_qa=best_qa,
            qa_score=qa_score,
        )
    else:
        _, suggestions = _synthesize_local_answer(
            question,
            seed_ids,
            traversed_edges,
            intent=intent,
            best_qa=best_qa,
            qa_score=qa_score,
        )

    return _with_latency(
        {
            "question": question,
            "answer": answer,
            "engine_mode": llm_mode,
            "intent": intent,
            "is_oos": False,
            "seed_node_ids": seed_ids,
            "matched_node_ids": node_ids,
            "traversed_edge_ids": [e["id"] for e in traversed_edges],
            "triples": triples,
            "suggestions": suggestions,
        },
        t0,
    )
