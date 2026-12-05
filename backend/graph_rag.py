"""Engine GraphRAG (LLM + Knowledge Graph) cho Trợ lý Tham quan Bảo tàng Thông minh."""

import json
import re
import unicodedata
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Set, Tuple

from data import ARTIFACTS, GALLERIES, KG_EDGES, KG_NODES


def normalize_vi(text: str) -> str:
    """Chuẩn hóa tiếng Việt không dấu, chữ thường để truy xuất thực thể chính xác."""
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    stripped = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", stripped.lower()).strip()


_NODE_BY_ID: Dict[str, Dict[str, Any]] = {n["id"]: n for n in KG_NODES}
_ARTIFACT_BY_ID: Dict[str, Dict[str, Any]] = {a["id"]: a for a in ARTIFACTS}
_GALLERY_BY_ID: Dict[str, Dict[str, Any]] = {g["id"]: g for g in GALLERIES}

_EXTRA_KEYWORDS: Dict[str, List[str]] = {
    "art_trongdong": ["trong dong", "ngoc lu", "chim lac", "mat troi", "dong son", "ha nam"],
    "art_anvang": ["an vang", "hoang de chi bao", "kim an", "an kiem", "bao dai"],
    "art_cuudinh": ["cuu dinh", "cao dinh", "chin dinh", "the to mieu", "hue"],
    "art_mocban": ["moc ban", "van go", "quoc su quan", "dai nam thuc luc"],
    "art_biatiensi": ["bia tien si", "van mieu", "rua da", "hien tai", "quoc tu giam"],
    "art_chuongvanban": ["chuong van ban", "chuong", "do son", "hai phong"],
    "art_quanam": ["quan am", "nghin mat", "nghin tay", "but thap", "tuong phat"],
    "art_gomchudau": ["gom", "chu dau", "hoa lam", "binh ty ba", "cu lao cham"],
    "dyn_hungvuong": ["hung vuong", "van lang", "co dai", "dong son"],
    "dyn_tran": ["nha tran", "thoi tran", "dong a", "nguyen mong", "ly tran"],
    "dyn_le": ["nha le", "le so", "le trung hung", "thoi le"],
    "dyn_nguyen": ["nha nguyen", "trieu nguyen", "hoang thanh hue", "phu xuan"],
    "per_minhmang": ["minh mang"],
    "per_baodai": ["bao dai", "thoai vi"],
    "per_lethanhtong": ["le thanh tong", "hong duc"],
    "per_trannhantong": ["tran nhan tong", "phat hoang"],
    "per_truongthonam": ["truong tho nam"],
    "evt_1945": ["1945", "cach mang thang tam", "ngo mon", "trao an"],
    "evt_unesco": ["unesco", "di san tu lieu", "the gioi"],
    "evt_conduongtoluabien": ["to lua", "tren bien", "xuat khau", "thuong mai"],
    "evt_truclam": ["truc lam", "yen tu", "phat giao"],
    "mat_dong": ["chat lieu dong", "hop kim dong", "duc dong", "dong thau"],
    "mat_vang": ["vang rong", "chat lieu vang", "10 78"],
    "mat_gom": ["men tro trau", "coban", "dat set"],
}


def _extract_seed_nodes(question: str, artifact_id: Optional[str]) -> List[str]:
    seeds: List[str] = []
    if artifact_id and artifact_id in _NODE_BY_ID:
        seeds.append(artifact_id)

    norm_q = normalize_vi(question)
    tokens = set(re.findall(r"[a-z0-9]+", norm_q))

    scored: List[Tuple[int, str]] = []
    for node in KG_NODES:
        nid = node["id"]
        score = 0
        norm_label = normalize_vi(node["label"])
        if norm_label in norm_q:
            score += 10

        for kw in _EXTRA_KEYWORDS.get(nid, []):
            if kw in norm_q:
                score += 8

        label_words = [w for w in norm_label.split() if len(w) >= 3]
        overlap = sum(1 for w in label_words if w in tokens)
        score += overlap * 2

        if score > 0:
            scored.append((score, nid))

    scored.sort(reverse=True)
    for _, nid in scored[:4]:
        if nid not in seeds:
            seeds.append(nid)

    if not seeds:
        # Fallback: match by gallery or general museum overview
        if any(k in norm_q for k in ["so sanh", "cac trieu dai", "lich su", "tong quan"]):
            seeds = ["dyn_hungvuong", "dyn_tran", "dyn_le", "dyn_nguyen"]
        elif any(k in norm_q for k in ["o dau", "phong nao", "tham quan", "lo trinh"]):
            seeds = ["gal_dongson", "gal_lytran", "gal_trieunguyen", "gal_gomsu"]
        else:
            seeds = ["art_trongdong", "art_anvang"]

    return seeds


def _traverse_2hop(seed_ids: List[str], max_edges: int = 18) -> Tuple[List[str], List[Dict[str, Any]]]:
    visited_nodes: Set[str] = set(seed_ids)
    selected_edges: List[Dict[str, Any]] = []
    seen_edge_ids: Set[str] = set()

    # Hop 1
    hop1_nodes: Set[str] = set()
    for edge in KG_EDGES:
        if edge["source"] in seed_ids or edge["target"] in seed_ids:
            if edge["id"] not in seen_edge_ids:
                selected_edges.append(edge)
                seen_edge_ids.add(edge["id"])
                hop1_nodes.add(edge["source"])
                hop1_nodes.add(edge["target"])
                visited_nodes.update([edge["source"], edge["target"]])

    # Hop 2 (prioritize connecting edges between matched nodes or dynasty/event neighbors)
    if len(selected_edges) < max_edges:
        for edge in KG_EDGES:
            if edge["id"] in seen_edge_ids:
                continue
            if edge["source"] in hop1_nodes or edge["target"] in hop1_nodes:
                selected_edges.append(edge)
                seen_edge_ids.add(edge["id"])
                visited_nodes.update([edge["source"], edge["target"]])
                if len(selected_edges) >= max_edges:
                    break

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
) -> Tuple[str, List[str]]:
    norm_q = normalize_vi(question)
    matched_artifacts = [_ARTIFACT_BY_ID[sid] for sid in seed_ids if sid in _ARTIFACT_BY_ID]

    # Check if user asks about location, material, dynasty, comparison, or general facts
    ask_location = any(k in norm_q for k in ["o dau", "phong nao", "tang may", "vi tri", "khu nao"])
    ask_compare = any(k in norm_q for k in ["so sanh", "khac nhau", "ke thua", "lien quan"])

    lines: List[str] = []

    if matched_artifacts and not ask_compare:
        primary = matched_artifacts[0]
        gallery = _GALLERY_BY_ID.get(primary["gallery_id"])
        lines.append(f"**{primary['name']}** ({primary['year']} — {primary['dynasty']})")
        lines.append(f"{primary['description']}")
        lines.append(f"\n• **Ý nghĩa lịch sử:** {primary['historical_significance']}")
        lines.append(f"• **Chất liệu chế tác:** {primary['material']}.")
        if gallery:
            lines.append(
                f"• **Vị trí trưng bày:** {gallery['name']} (Tầng {gallery['floor']}, Mã {gallery['code']}) — "
                f"hiện có {gallery['current_occupancy']}/{gallery['capacity']} khách."
            )
        if not ask_location and primary.get("highlights"):
            lines.append("\n**Điểm nhấn từ Đồ thị Tri thức:**")
            for h in primary["highlights"][:2]:
                lines.append(f"- {h}")

        # Add connected insights from 2-hop graph edges
        extra_facts = [
            e["fact"]
            for e in edges
            if (e["source"] == primary["id"] or e["target"] == primary["id"])
            and e["relation"] in ("GẮN_VỚI_SỰ_KIỆN", "LIÊN_QUAN_NHÂN_VẬT")
        ]
        if extra_facts:
            lines.append("\n**Mối liên hệ đa chiều (2-hop Graph):**")
            for f in extra_facts[:2]:
                lines.append(f"- {f}")
    else:
        lines.append("**Tổng hợp suy luận từ Đồ thị Tri thức Lịch sử (Knowledge Graph):**")
        seen_facts: Set[str] = set()
        for e in edges[:6]:
            if e["fact"] not in seen_facts:
                lines.append(f"• {e['fact']}")
                seen_facts.add(e["fact"])
        if matched_artifacts:
            gal_names = []
            for a in matched_artifacts:
                g = _GALLERY_BY_ID.get(a["gallery_id"])
                if g:
                    gal_names.append(f"{a['name']} tại {g['name']}")
            if gal_names:
                lines.append("\n• **Gợi ý tham quan trực tiếp:** " + "; ".join(gal_names) + ".")

    # Follow-up suggestions
    suggestions = [
        "Hiện vật này gắn với nhân vật lịch sử và sự kiện nào?",
        "So sánh nghệ thuật đúc đồng Đông Sơn và Triều Nguyễn",
        "Những bảo vật nào được UNESCO vinh danh trong bảo tàng?",
        "Gợi ý lộ trình tham quan ít đông đúc nhất lúc này",
    ]
    if matched_artifacts:
        p = matched_artifacts[0]
        suggestions = [
            f"Vị trí trưng bày và điểm nhấn của {p['name']} là gì?",
            f"Nhân vật và sự kiện nào liên quan đến {p['name']}?",
            "Những bảo vật nào cùng thời kỳ hoặc được UNESCO công nhận?",
        ]

    return "\n".join(lines), suggestions


def query_graph_rag(
    question: str,
    artifact_id: Optional[str] = None,
    api_key: Optional[str] = None,
) -> Dict[str, Any]:
    """Thực thi truy vấn GraphRAG: trích xuất thực thể -> duyệt đồ thị 2-hop -> sinh câu trả lời."""
    seed_ids = _extract_seed_nodes(question, artifact_id)
    node_ids, traversed_edges = _traverse_2hop(seed_ids)

    triples = []
    triples_text = []
    for e in traversed_edges:
        src = _NODE_BY_ID[e["source"]]["label"]
        tgt = _NODE_BY_ID[e["target"]]["label"]
        triples.append(
            {
                "id": e["id"],
                "source": src,
                "relation": e["relation"],
                "target": tgt,
                "fact": e["fact"],
            }
        )
        triples_text.append(f"({src}) -[{e['relation']}]-> ({tgt}): {e['fact']}")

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

    llm_mode = "Local GraphRAG Engine (Zero-Hallucination)"
    answer: Optional[str] = None
    if api_key and api_key.strip():
        answer = _call_gemini_optional(api_key, question, facts, triples_text)
        if answer:
            llm_mode = "Gemini 2.0 Flash + Knowledge Graph Grounding"

    suggestions: List[str]
    if not answer:
        answer, suggestions = _synthesize_local_answer(question, seed_ids, traversed_edges)
    else:
        _, suggestions = _synthesize_local_answer(question, seed_ids, traversed_edges)

    return {
        "question": question,
        "answer": answer,
        "engine_mode": llm_mode,
        "seed_node_ids": seed_ids,
        "matched_node_ids": node_ids,
        "traversed_edge_ids": [e["id"] for e in traversed_edges],
        "triples": triples,
        "suggestions": suggestions,
    }
