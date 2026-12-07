from __future__ import annotations

import asyncio
from collections import OrderedDict
import json
import os
from pathlib import Path
import re
import tempfile
import threading
import unicodedata
from typing import Any, Dict, List, Optional, Tuple

import edge_tts
import networkx as nx

from vision_onnx import classify_image_bytes

BASE_DIR = Path(__file__).resolve().parent
KNOWLEDGE_PATH = BASE_DIR / "vme_knowledge.json"

_LOCK = threading.Lock()
_KNOWLEDGE: Optional[Dict[str, Any]] = None
_GRAPH: Optional[nx.Graph] = None
_ARTIFACTS_BY_ID: Dict[str, Dict[str, Any]] = {}

_TTS_CACHE_LOCK = threading.Lock()
_TTS_CACHE: "OrderedDict[Tuple[str, str], bytes]" = OrderedDict()
_TTS_MAX_CACHE = 64

_WHISPER_LOCK = threading.Lock()
_WHISPER_MODEL: Any = None

_VOICE_BY_LANG = {
    "VI": "vi-VN-HoaiMyNeural",
    "EN": "en-US-JennyNeural",
    "FR": "fr-FR-DeniseNeural",
}

_WHISPER_LANG_CODE = {
    "VI": "vi",
    "EN": "en",
    "FR": "fr",
}

_ARTIFACT_KEYWORDS: Dict[str, List[str]] = {
    "sach-la-buong": ["sach la buong", "la buong", "kho me", "khmer", "kinh phat", "palm leaf", "latanier"],
    "lich-doi-muong": ["lich doi", "the tre", "muong", "lam nong", "tinh ngay"],
    "trong-paranung": ["trong paranung", "paranung", "trong cham", "tambour", "paranung drum"],
    "tranh-dong-ho": ["tranh dong ho", "dong ho", "tranh dan gian", "vinh hoa", "phat to", "bac ninh"],
    "gui-so-tieng-ede": ["gui co nap", "so tieng", "so-tieng", "ede", "e de", "gui ede", "basket"],
    "ao-dai-dao-do": ["ao dai dao", "ao dai cua nguoi dao", "ao cham", "chu van", "theu dao"],
    "bu-nhin-bana": ["bu nhin", "hinh vuon", "bana", "ba na", "ba-na", "duoi chim", "scarecrow"],
    "vay-hmong-hoa": ["vay hmong", "hmong hoa", "sap ong", "xep ly", "vay lanh", "beeswax"],
    "do-bat-ca-co-tu": ["do bat ca", "do co tu", "bat ca", "fish trap"],
    "goi-co-tu": ["goi co tu", "goi may", "goi tre", "goi ke dau", "pillow"],
    "ong-dung-ten-co-tu": ["ong dung ten", "ong ten", "ten thuoc doc", "ban no", "quiver"],
    "vay-gie-trieng": ["vay gie trieng", "vay quan", "gie trieng", "gie-trieng", "quai vay"],
    "long-ga-pa-then": ["long ga", "pa then", "pa-then", "nhot ga"],
    "gio-thoc-bru-van-kieu": ["gio thoc", "gio dung thoc", "bru", "van kieu", "thoc giong"],
    "mu-be-gai-dao-do": ["mu be gai", "mu dao", "mu dinh bac", "non be gai"],
    "gui-ba-ngan-gie-trieng": ["gui ba ngan", "gui 3 ngan", "ba ngan", "gui gie trieng"],
    "tau-thuoc-brau": ["tau thuoc", "hut thuoc", "brau", "pipe"],
}

_ETHNIC_GROUPS: List[str] = [
    "Khơ-me",
    "Mường",
    "Chăm",
    "Việt (Kinh)",
    "Ê-đê",
    "Dao Đỏ",
    "Ba-na",
    "Hmông Hoa",
    "Cơ-tu",
    "Gié-Triêng",
    "Pà Thẻn",
    "Bru – Vân Kiều",
    "Brâu",
]


def normalize_vi(text: str) -> str:
    clean = (text or "").replace("\xa0", " ").replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", clean)
    stripped = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", stripped.lower()).strip()


def _clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


def _ensure_knowledge() -> Tuple[Dict[str, Any], nx.Graph]:
    global _KNOWLEDGE, _GRAPH, _ARTIFACTS_BY_ID
    if _KNOWLEDGE is not None and _GRAPH is not None:
        return _KNOWLEDGE, _GRAPH

    with _LOCK:
        if _KNOWLEDGE is not None and _GRAPH is not None:
            return _KNOWLEDGE, _GRAPH

        if not KNOWLEDGE_PATH.exists():
            raise FileNotFoundError(f"VME knowledge base missing at {KNOWLEDGE_PATH}")

        data = json.loads(KNOWLEDGE_PATH.read_text(encoding="utf-8"))
        graph = nx.Graph()

        by_id: Dict[str, Dict[str, Any]] = {}
        for art in data.get("artifacts", []):
            aid = art["id"]
            by_id[aid] = art
            art_node = f"art:{aid}"
            eth_node = f"eth:{normalize_vi(art.get('ethnicGroup', ''))}"
            cat_node = f"cat:{normalize_vi(art.get('category', ''))}"
            fam_raw = art.get("languageFamily", "")
            fam_key = fam_raw.split("(")[0].strip()
            fam_node = f"fam:{normalize_vi(fam_key)}"

            graph.add_node(art_node, kind="artifact", artifact_id=aid, label=art["name"])
            graph.add_node(eth_node, kind="ethnic", label=art.get("ethnicGroup", ""))
            graph.add_node(cat_node, kind="category", label=art.get("category", ""))
            graph.add_node(fam_node, kind="family", label=fam_key)

            graph.add_edge(art_node, eth_node, weight=3)
            graph.add_edge(art_node, cat_node, weight=2)
            graph.add_edge(art_node, fam_node, weight=2)

            loc_norm = normalize_vi(art.get("location", ""))
            if "trong dong" in loc_norm:
                graph.add_edge(art_node, "space:trong-dong", weight=1)
            elif "canh dieu" in loc_norm:
                graph.add_edge(art_node, "space:canh-dieu", weight=1)

        _KNOWLEDGE = data
        _GRAPH = graph
        _ARTIFACTS_BY_ID = by_id
        return data, graph


def _format_artifact_card(art: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": art["id"],
        "catalog_code": art.get("catalogCode", ""),
        "name": art["name"],
        "ethnic_group": art.get("ethnicGroup", ""),
        "language_family": art.get("languageFamily", ""),
        "category": art.get("category", ""),
        "location": art.get("location", ""),
        "image": art.get("image", ""),
        "detail_route": f"#/hien-vat/{art['id']}",
    }


def _find_related_artifacts_via_graph(artifact_id: str, limit: int = 3) -> List[Dict[str, Any]]:
    _, graph = _ensure_knowledge()
    src_node = f"art:{artifact_id}"
    if src_node not in graph:
        return []

    scores: Dict[str, int] = {}
    for shared_neighbor in graph.neighbors(src_node):
        edge_w = graph[src_node][shared_neighbor].get("weight", 1)
        for cand_node in graph.neighbors(shared_neighbor):
            if not cand_node.startswith("art:") or cand_node == src_node:
                continue
            cid = graph.nodes[cand_node]["artifact_id"]
            scores[cid] = scores.get(cid, 0) + edge_w

    ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return [_format_artifact_card(_ARTIFACTS_BY_ID[cid]) for cid, _ in ranked[:limit] if cid in _ARTIFACTS_BY_ID]


def _match_artifacts_from_query(question: str, attached_artifact_id: Optional[str]) -> List[Dict[str, Any]]:
    knowledge, _ = _ensure_knowledge()
    norm_q = normalize_vi(question)
    tokens = set(re.findall(r"[a-z0-9]+", norm_q))

    scored: List[Tuple[int, Dict[str, Any]]] = []
    for art in knowledge.get("artifacts", []):
        aid = art["id"]
        score = 0
        if attached_artifact_id and aid == attached_artifact_id:
            score += 100

        norm_name = normalize_vi(art["name"])
        if norm_name in norm_q or normalize_vi(art.get("catalogCode", "")) in norm_q:
            score += 30

        for kw in _ARTIFACT_KEYWORDS.get(aid, []):
            if re.search(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])", norm_q):
                score += 12 if " " in kw else 6

        name_words = [w for w in norm_name.split() if len(w) >= 3 and w not in {"cua", "nguoi"}]
        overlap = sum(1 for w in name_words if w in tokens)
        if overlap >= 2:
            score += overlap * 3

        if score > 0:
            scored.append((score, art))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [item[1] for item in scored]


def _find_last_artifact_in_history(history: Optional[List[Dict[str, Any]]]) -> Optional[str]:
    if not history:
        return None
    for turn in reversed(history):
        aid = turn.get("active_artifact_id")
        if aid and aid in _ARTIFACTS_BY_ID:
            return aid
    return None


def _polish_with_gemini_if_available(
    question: str,
    language: str,
    facts: str,
    fallback_reply: str,
) -> str:
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        return fallback_reply

    try:
        from google import genai  # type: ignore

        lang_label = {"VI": "tiếng Việt", "EN": "English", "FR": "français"}.get(language, "tiếng Việt")
        client = genai.Client(api_key=api_key.strip())
        prompt = (
            f"Bạn là nhân viên hướng dẫn khách tham quan Bảo tàng Dân tộc học Việt Nam. "
            f"Hãy trả lời ngắn gọn, thân thiện, tự nhiên bằng {lang_label}, CHỈ dựa trên thông tin dưới đây. "
            "Không dùng thuật ngữ kỹ thuật hay AI.\n\n"
            f"Câu hỏi: {question}\n\n"
            f"Tư liệu bảo tàng:\n{facts}"
        )
        resp = client.models.generate_content(model="gemini-2.0-flash", contents=prompt)
        text = getattr(resp, "text", None)
        if text and text.strip():
            return text.strip()
    except Exception:
        return fallback_reply
    return fallback_reply


def _build_artifact_reply(art: Dict[str, Any], norm_q: str, language: str) -> str:
    ask_location = any(k in norm_q for k in ["o dau", "tang may", "phong nao", "vi tri", "khu nao", "where", "located", "ou ", "salle"])
    ask_material = any(k in norm_q for k in ["chat lieu", "lam tu gi", "lam bang", "cach lam", "ky thuat", "che tac", "material", "made", "technique", "comment"])
    ask_meaning = any(k in norm_q for k in ["y nghia", "gia tri", "dung de lam gi", "cong dung", "why", "meaning", "purpose", "pourquoi"])
    ask_ethnic = any(k in norm_q for k in ["dan toc nao", "ngu he", "ai lam", "which ethnic", "ethnie"])

    if language == "EN":
        parts = [
            f"{art['name']} ({art['catalogCode']}) belongs to the {art['ethnicGroup']} people ({art['languageFamily']}).",
            f"Exhibition location: {art['location']}.",
            f"Material & craft: {art['material']}.",
            f"Cultural significance: {art['culturalMeaning']}",
        ]
        if art.get("eraOrYear"):
            parts.append(f"Note: {art['eraOrYear']}.")
        return "\n".join(parts)

    if language == "FR":
        return (
            f"{art['name']} ({art['catalogCode']}) appartient à la culture {art['ethnicGroup']} ({art['languageFamily']}).\n"
            f"Lieu d'exposition : {art['location']}.\n"
            f"Matériau et savoir-faire : {art['material']}.\n"
            f"Valeur culturelle : {art['culturalMeaning']}"
        )

    # Natural museum Vietnamese tailored to specific user aspect
    if ask_location and not (ask_material or ask_meaning):
        return (
            f"{art['name']} ({art['catalogCode']}) của dân tộc {art['ethnicGroup']} hiện được trưng bày tại: {art['location']}.\n"
            f"Quý khách có thể bấm vào thẻ hiện vật bên dưới để xem thêm hình ảnh và bài viết giới thiệu chi tiết."
        )

    if ask_material:
        full_paras = art.get("fullContent") or []
        technique_para = ""
        for p in full_paras:
            np = normalize_vi(p)
            if any(k in np for k in ["ky thuat", "che tac", "lam tu", "khac", "dan", "det", "ve", "cat thanh"]):
                technique_para = _clean_text(p)
                break
        lines = [
            f"{art['name']} (dân tộc {art['ethnicGroup']}) được chế tác từ: {art['material']}.",
        ]
        if technique_para:
            lines.append(technique_para)
        else:
            lines.append(_clean_text(art.get("description", "")))
        lines.append(f"Vị trí trưng bày: {art['location']}.")
        return "\n\n".join(lines)

    if ask_meaning:
        lines = [
            f"Giá trị văn hóa của {art['name']} (dân tộc {art['ethnicGroup']}):",
            art["culturalMeaning"],
            _clean_text(art.get("description", "")),
        ]
        return "\n\n".join(lines)

    if ask_ethnic:
        return (
            f"{art['name']} thuộc về đồng bào dân tộc {art['ethnicGroup']} (ngữ hệ {art['languageFamily']}).\n"
            f"Hiện vật được trưng bày tại {art['location']}. {art['culturalMeaning']}"
        )

    # Rich overview grounded in authentic description + highlights
    lines = [
        f"{art['name']} ({art['catalogCode']}) là hiện vật tiêu biểu của dân tộc {art['ethnicGroup']} (ngữ hệ {art['languageFamily']}).",
        _clean_text(art.get("description", "")),
        f"• Chất liệu & chế tác: {art['material']}.",
        f"• Vị trí trưng bày: {art['location']}.",
        f"• Ý nghĩa văn hóa: {art['culturalMeaning']}",
    ]
    return "\n".join(lines)


def _followup_prompts_for_artifact(art: Dict[str, Any], language: str) -> List[str]:
    if language == "EN":
        return [
            f"Where is {art['name']} displayed?",
            f"What materials were used for {art['name']}?",
            "What are ticket prices and opening hours?",
        ]
    if language == "FR":
        return [
            f"Où est exposé {art['name']} ?",
            f"Quels matériaux composent {art['name']} ?",
            "Quels sont les horaires et tarifs ?",
        ]
    return [
        f"{art['name']} được làm từ chất liệu và kỹ thuật gì?",
        f"{art['name']} trưng bày ở khu vực nào?",
        f"Có hiện vật nào khác của dân tộc {art['ethnicGroup']} hoặc cùng nhóm không?",
    ]


def handle_multimodal_chat(
    message: str = "",
    language: str = "VI",
    attached_artifact_id: Optional[str] = None,
    current_page: Optional[str] = None,
    history: Optional[List[Dict[str, Any]]] = None,
    image_bytes: Optional[bytes] = None,
) -> Dict[str, Any]:
    knowledge, _ = _ensure_knowledge()
    lang = language.upper() if language and language.upper() in {"VI", "EN", "FR"} else "VI"
    query = _clean_text(message)
    norm_q = normalize_vi(query)

    # 1. Image-in-Chat pipeline via real 246-class ONNX classifier
    if image_bytes:
        vision_res = classify_image_bytes(image_bytes, top_k=5)
        tier = vision_res["confidence_tier"]
        top1 = vision_res["top1_prediction"]
        pct = top1["confidence_pct"]
        matched_art = _ARTIFACTS_BY_ID.get(top1["artifact_id"]) if top1.get("artifact_id") else None

        similar_suggestions = vision_res.get("similar_suggestions", [])
        related_cards: List[Dict[str, Any]] = []
        seen_ids = set()

        for cand in vision_res.get("top_predictions", []):
            aid = cand.get("artifact_id")
            if aid and aid in _ARTIFACTS_BY_ID and aid not in seen_ids:
                related_cards.append(_format_artifact_card(_ARTIFACTS_BY_ID[aid]))
                seen_ids.add(aid)

        if tier == "high":
            intent = "vision_high"
            if matched_art:
                if query:
                    detail = _build_artifact_reply(matched_art, norm_q, lang)
                else:
                    detail = _build_artifact_reply(matched_art, "", lang)
                prefix = (
                    f"Matched artifact ({pct:.1f}%): "
                    if lang == "EN"
                    else f"Objet identifié ({pct:.1f}%) : "
                    if lang == "FR"
                    else f"Ảnh quý khách gửi trùng khớp với **{matched_art['name']}** ({pct:.1f}%).\n\n"
                )
                reply_text = prefix + detail
                follow_ups = _followup_prompts_for_artifact(matched_art, lang)
            else:
                reply_text = (
                    f"Ảnh trùng khớp với {top1['display_name']} ({pct:.1f}%). {top1.get('short_description', '')}"
                )
                follow_ups = ["Giá vé và giờ mở cửa bảo tàng", "Các khu vực trưng bày chính"]
            active_id = matched_art["id"] if matched_art else None

        elif tier == "suggest_similar":
            intent = "vision_suggest"
            if lang == "EN":
                reply_text = (
                    f"The photo shows {pct:.1f}% similarity to {top1['display_name']}. "
                    "Please check the closest matching artifacts below along with links to each collection page."
                )
            elif lang == "FR":
                reply_text = (
                    f"L'image correspond à {pct:.1f}% à {top1['display_name']}. "
                    "Veuillez consulter les objets similaires ci-dessous avec leurs liens vers la collection."
                )
            else:
                extra = f"\n\n{matched_art['shortNote']}" if matched_art else ""
                reply_text = (
                    f"Hiện vật trong ảnh có độ tương đồng {pct:.1f}% với **{top1['display_name']}**.{extra}\n\n"
                    "Mời quý khách xem các hiện vật gần giống nhất bên dưới kèm đường dẫn tới trang sưu tầm để đối chiếu chi tiết."
                )
            active_id = matched_art["id"] if matched_art else None
            follow_ups = (
                _followup_prompts_for_artifact(matched_art, lang)
                if matched_art
                else ["Xem toàn bộ bộ sưu tập hiện vật", "Giờ mở cửa Bảo tàng hôm nay"]
            )

        else:
            intent = "vision_low"
            if lang == "EN":
                reply_text = (
                    "The photo isn't clear enough to identify the artifact reliably. "
                    "Please try taking a closer photo centered on the artifact without glass glare."
                )
            elif lang == "FR":
                reply_text = (
                    "La photo n'est pas assez nette pour identifier l'objet avec certitude. "
                    "Veuillez prendre une photo plus proche en évitant les reflets de la vitrine."
                )
            else:
                reply_text = (
                    f"Ảnh hiện tại chưa đủ rõ để xác định chính xác hiện vật (mức khớp cao nhất đạt {pct:.1f}%). "
                    "Quý khách vui lòng chụp lại gần hơn, căn giữa hiện vật và tránh ánh đèn phản chiếu từ tủ kính."
                )
            active_id = None
            follow_ups = [
                "Bảo tàng trưng bày những hiện vật tiêu biểu nào?",
                "Mở trang Tra cứu Cổ vật để thử ảnh khác",
            ]

        return {
            "reply": reply_text,
            "language": lang,
            "detected_intent": intent,
            "active_artifact_id": active_id,
            "vision_result": vision_res,
            "similar_suggestions": similar_suggestions,
            "related_artifacts": related_cards[:4],
            "follow_up_prompts": follow_ups,
        }

    # 2. Text / Voice transcript multimodal handling
    vme_info = knowledge["vme_info"]
    spaces = knowledge["exhibition_spaces"]
    families = knowledge["language_families"]
    tickets = knowledge["ticket_tiers"]
    rules = knowledge["conservation_rules"]
    all_artifacts = knowledge["artifacts"]

    if not query and attached_artifact_id and attached_artifact_id in _ARTIFACTS_BY_ID:
        art = _ARTIFACTS_BY_ID[attached_artifact_id]
        reply = _build_artifact_reply(art, "", lang)
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "artifact_detail",
            "active_artifact_id": art["id"],
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": _find_related_artifacts_via_graph(art["id"], limit=2),
            "follow_up_prompts": _followup_prompts_for_artifact(art, lang),
        }

    # Check ticketing / hours intent (unless query specifically targets a museum artifact)
    if any(k in norm_q for k in ["gia ve", "ve vao cua", "mua ve", "dat ve", "gio mo cua", "may gio", "dong cua", "dia chi", "o dau vay", "sdt", "so dien thoai", "ticket", "hours", "price", "open", "tarif", "horaire", "billet"]):
        if not _match_artifacts_from_query(query, None):
            if lang == "EN":
                ticket_str = "; ".join(f"{t['label']}: {t['price']}" for t in tickets)
                reply = (
                    f"The Vietnam Museum of Ethnology is open {vme_info['hours']} (closed Mondays and Lunar New Year) "
                    f"at {vme_info['address']}.\n"
                    f"Admission fees: {ticket_str}.\n"
                    "Tour guide service (max 30 visitors/group): 200,000 VND (Vietnamese) or 300,000 VND (foreign language)."
                )
                prompts = ["What are the 3 main exhibition zones?", "What rules should visitors follow?"]
            elif lang == "FR":
                reply = (
                    f"Le Musée d'Ethnographie du Vietnam est ouvert de 08h30 à 17h30 (fermé le lundi et le Têt), "
                    f"situé au {vme_info['address']}.\n"
                    "Tarifs d'entrée : Adulte 40 000 VND, Étudiant 20 000 VND, Élève 10 000 VND, gratuit pour les enfants de moins de 6 ans."
                )
                prompts = ["Parlez-moi du Jardin architectural.", "Quels sont les groupes linguistiques ?"]
            else:
                ticket_lines = "\n".join(f"• {t['label']}: {t['price']} ({t['note']})" for t in tickets)
                reply = (
                    f"Giờ mở cửa Bảo tàng Dân tộc học Việt Nam: **{vme_info['hours']}** ({vme_info['closedNote']}).\n"
                    f"Địa chỉ: {vme_info['address']} • Điện thoại: {vme_info['phone']}.\n\n"
                    f"Biểu giá vé niêm yết:\n{ticket_lines}\n\n"
                    "Phí thuê thuyết minh viên theo đoàn (tối đa 30 người): 200.000 ₫ (Tiếng Việt) / 300.000 ₫ (Ngoại ngữ)."
                )
                prompts = [
                    "Bảo tàng có những khu trưng bày nào?",
                    "Múa rối nước biểu diễn vào ngày nào?",
                    "Nội quy khi tham quan hiện vật là gì?",
                ]
            reply = _polish_with_gemini_if_available(query, lang, reply, reply)
            return {
                "reply": reply,
                "language": lang,
                "detected_intent": "ticketing",
                "active_artifact_id": None,
                "vision_result": None,
                "similar_suggestions": [],
                "related_artifacts": [],
                "follow_up_prompts": prompts,
            }

    # Check conservation rules
    if any(k in norm_q for k in ["noi quy", "quy dinh", "chup anh", "flash", "cham vao", "rule", "photo", "reglement"]):
        rules_text = "\n".join(f"• {r}" for r in rules)
        if lang == "EN":
            reply = (
                "Visitor guidelines at the Museum:\n"
                "• Do not touch, sit on, or move exhibited artifacts.\n"
                "• Do not use flash photography in exhibition halls.\n"
                "• Keep quiet and do not bring food or drinks into gallery rooms.\n"
                "• Guided groups are limited to 30 visitors per guide."
            )
        elif lang == "FR":
            reply = (
                "Règlement intérieur pour les visiteurs :\n"
                "• Ne pas toucher ni déplacer les objets exposés.\n"
                "• Ne pas utiliser le flash pour les photographies en salle.\n"
                "• Groupes accompagnés d'un guide limités à 30 personnes maximum."
            )
        else:
            reply = f"Nội quy tham quan và bảo vệ hiện vật tại Bảo tàng:\n{rules_text}"
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "rules",
            "active_artifact_id": None,
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": [],
            "follow_up_prompts": ["Giá vé và giờ mở cửa bảo tàng", "Gợi ý lộ trình tham quan Bảo tàng"],
        }

    # Check exhibition zones / water puppetry / buildings
    if any(k in norm_q for k in ["canh dieu", "trong dong", "vuon kien truc", "roi nuoc", "nha rong", "nha dai", "khu trung bay", "phan khu", "ngoai troi", "bat dong", "bat thang", "exhibition", "garden", "water puppet", "jardin", "batiment", "tambour"]):
        matched_space = None
        if any(k in norm_q for k in ["canh dieu", "dong nam a", "chau a"]):
            matched_space = spaces[1]
        elif any(k in norm_q for k in ["vuon", "roi nuoc", "nha rong", "nha dai", "ngoai troi", "kien truc", "garden", "puppet", "jardin"]):
            matched_space = spaces[2]
        elif "trong dong" in norm_q or "tambour" in norm_q:
            matched_space = spaces[0]

        if lang == "EN":
            target = matched_space or spaces[2]
            reply = f"{target['name']} ({target['subtitle']}): {target['summary']}\nHighlights: " + "; ".join(target["highlights"])
        elif lang == "FR":
            target = matched_space or spaces[2]
            reply = f"{target['name']} ({target['subtitle']}) : {target['summary']}"
        elif matched_space:
            hl = "\n".join(f"• {h}" for h in matched_space["highlights"])
            reply = f"**{matched_space['name']}** — {matched_space['subtitle']} ({matched_space['areaLabel']}).\n\n{matched_space['summary']}\n\nĐiểm nổi bật:\n{hl}"
        else:
            space_lines = "\n".join(f"• **{s['name']}** ({s['subtitle']}): {s['summary']}" for s in spaces)
            reply = f"Bảo tàng Dân tộc học Việt Nam gồm 3 khu vực trưng bày chính:\n\n{space_lines}"

        reply = _polish_with_gemini_if_available(query, lang, reply, reply)
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "exhibition",
            "active_artifact_id": None,
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": [_format_artifact_card(a) for a in all_artifacts[:3]],
            "follow_up_prompts": [
                "5 ngữ hệ của 54 dân tộc Việt Nam gồm những nhóm nào?",
                "Đi tham quan trong 1–2 giờ nên xem gì trước?",
            ],
        }

    # Check 5 language families intent
    if any(k in norm_q for k in ["ngu he", "nhom ngon ngu", "language famil", "austronesian", "mon khmer", "tai kadai", "famille linguistique"]):
        fam_lines = "\n".join(
            f"• **{f['name']}** ({f['groups']}): {f['representativePeoples']} — {f['culturalTrait']}"
            for f in families
        )
        if lang == "EN":
            reply = (
                "The 54 ethnic groups of Vietnam are classified into 5 language families and 8 language subgroups: "
                "Austroasiatic (Việt-Mường, Môn-Khơ-me), Tai-Kadai (Tày-Thái, Kađai), Hmong-Dao, Sino-Tibetan (Hán, Tạng-Miến), and Austronesian (Chăm, Ê-đê, Gia-rai, Ra-glai, Chu-ru)."
            )
        elif lang == "FR":
            reply = (
                "Les 54 ethnies du Vietnam se répartissent en 5 familles linguistiques : "
                "austroasiatique, taï-kadaï, hmong-dao, sino-tibétaine et austronésienne."
            )
        else:
            reply = f"54 dân tộc Việt Nam được sắp xếp theo **5 ngữ hệ** (với 8 nhóm ngôn ngữ):\n\n{fam_lines}"
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "language_family",
            "active_artifact_id": None,
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": [],
            "follow_up_prompts": [
                "Dân tộc Cơ-tu có những hiện vật nào?",
                "Trống Paranưng thuộc ngữ hệ nào?",
            ],
        }

    # Check itinerary / recommendation intent
    if any(k in norm_q for k in ["lo trinh", "nen xem gi", "goi y tham quan", "1 tieng", "2 tieng", "bat dau tu dau", "itinerary", "recommend"]):
        if lang == "EN":
            reply = (
                "Suggested 90-minute visit route:\n"
                "1. Bronze Drum Building (45 min): Explore the 54 ethnic groups across Floors 1–2, including Khmer palm-leaf manuscripts and Cham Paranưng drums.\n"
                "2. Outdoor Architecture Garden (30 min): Walk through the Ba-na communal house, Ê-đê longhouse, and weekend water puppetry.\n"
                "3. Kite Building (15–20 min): Southeast Asian & world cultural collections."
            )
        else:
            reply = (
                "Gợi ý lộ trình tham quan hợp lý trong khoảng 1,5 – 2 giờ:\n"
                "1. **Tòa Trống Đồng (45 phút):** Đi qua 12 không gian giới thiệu 54 dân tộc Việt Nam; ghé Tầng 2 xem Sách lá buông của người Khơ-me và Trống Paranưng của người Chăm.\n"
                "2. **Vườn Kiến trúc Ngoài trời (30 phút):** Tham quan Nhà rông Ba-na, Nhà sàn dài Ê-đê, Nhà ngói Việt và xem múa rối nước (nếu đi Thứ Bảy / Chủ nhật).\n"
                "3. **Tòa Cánh Diều (20–30 phút):** Khám phá văn hóa Đông Nam Á và các chuyên đề quốc tế."
            )
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "general",
            "active_artifact_id": None,
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": [_format_artifact_card(a) for a in all_artifacts[:3]],
            "follow_up_prompts": ["Giá vé và giờ mở cửa bảo tàng", "Vườn Kiến trúc có những ngôi nhà nào?"],
        }

    # Direct artifact matches or ethnic-group matches
    matched_artifacts = _match_artifacts_from_query(query, attached_artifact_id)
    ask_compare = any(k in norm_q for k in ["so sanh", "khac nhau", "giong nhau", "khac gi", "compare"])

    # Check if user asked by ethnic group specifically ("Dân tộc Cơ-tu có hiện vật nào?")
    matched_ethnic_arts: List[Dict[str, Any]] = []
    matched_eth_label: Optional[str] = None
    for eth in _ETHNIC_GROUPS:
        eth_tokens = [w for w in normalize_vi(eth).split("-") if len(w) >= 2]
        eth_full_norm = normalize_vi(eth).replace("-", " ")
        if eth_full_norm in norm_q or (len(eth_tokens) >= 2 and all(t in norm_q for t in eth_tokens)):
            matched_eth_label = eth
            matched_ethnic_arts = [
                a for a in all_artifacts if normalize_vi(a.get("ethnicGroup", "")) == normalize_vi(eth)
            ]
            break

    if matched_ethnic_arts and (
        len(matched_ethnic_arts) > 1
        or any(k in norm_q for k in ["nhung hien vat", "co hien vat nao", "co nhung", "bo suu tap", "liệt ke", "liet ke"])
    ):
        names = "\n".join(
            f"• **{a['name']}** ({a['catalogCode']}) — {a['shortNote']} (Trưng bày: {a['location']})"
            for a in matched_ethnic_arts
        )
        reply = f"Trong bộ sưu tập hiện tại có {len(matched_ethnic_arts)} hiện vật tiêu biểu của đồng bào dân tộc **{matched_eth_label}**:\n\n{names}"
        reply = _polish_with_gemini_if_available(query, lang, reply, reply)
        cards = [_format_artifact_card(a) for a in matched_ethnic_arts]
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "ethnic_query",
            "active_artifact_id": matched_ethnic_arts[0]["id"],
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": cards,
            "follow_up_prompts": _followup_prompts_for_artifact(matched_ethnic_arts[0], lang),
        }

    # Artifact comparison intent
    if ask_compare and len(matched_artifacts) >= 2:
        a1, a2 = matched_artifacts[0], matched_artifacts[1]
        reply = (
            f"So sánh giữa **{a1['name']}** và **{a2['name']}**:\n"
            f"• **Dân tộc & Ngữ hệ:** {a1['ethnicGroup']} ({a1['languageFamily']}) vs {a2['ethnicGroup']} ({a2['languageFamily']}).\n"
            f"• **Chất liệu chế tác:** {a1['name']} dùng {a1['material']}; còn {a2['name']} dùng {a2['material']}.\n"
            f"• **Ý nghĩa văn hóa:** {a1['culturalMeaning']} Trong khi đó, {a2['culturalMeaning']}"
        )
        reply = _polish_with_gemini_if_available(query, lang, reply, reply)
        return {
            "reply": reply,
            "language": lang,
            "detected_intent": "comparison",
            "active_artifact_id": a1["id"],
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": [_format_artifact_card(a1), _format_artifact_card(a2)],
            "follow_up_prompts": [
                f"Xem chi tiết {a1['name']}",
                f"Xem chi tiết {a2['name']}",
            ],
        }

    # Multi-turn follow-up resolution if no explicit artifact mentioned in query
    resolved_art: Optional[Dict[str, Any]] = None
    if matched_artifacts:
        resolved_art = matched_artifacts[0]
    else:
        last_aid = _find_last_artifact_in_history(history)
        if last_aid and any(
            k in norm_q
            for k in [
                "o dau", "tang may", "phong nao", "vi tri",
                "chat lieu", "lam tu gi", "cach lam", "ky thuat",
                "y nghia", "gia tri", "cong dung", "dung de",
                "dan toc nao", "ngu he", "ai lam", "no", "hien vat nay", "do vat nay",
            ]
        ):
            resolved_art = _ARTIFACTS_BY_ID.get(last_aid)

    if resolved_art:
        raw_facts = "\n".join(
            [
                f"Tên: {resolved_art['name']} ({resolved_art['catalogCode']})",
                f"Dân tộc: {resolved_art['ethnicGroup']} ({resolved_art['languageFamily']})",
                f"Vị trí: {resolved_art['location']}",
                f"Chất liệu: {resolved_art['material']}",
                f"Ý nghĩa: {resolved_art['culturalMeaning']}",
                "Tư liệu: " + " ".join(resolved_art.get("fullContent", [])[:3]),
            ]
        )
        base_reply = _build_artifact_reply(resolved_art, norm_q, lang)
        final_reply = _polish_with_gemini_if_available(query, lang, raw_facts, base_reply)
        related = [_format_artifact_card(resolved_art)] + _find_related_artifacts_via_graph(resolved_art["id"], limit=2)
        return {
            "reply": final_reply,
            "language": lang,
            "detected_intent": "artifact_detail",
            "active_artifact_id": resolved_art["id"],
            "vision_result": None,
            "similar_suggestions": [],
            "related_artifacts": related,
            "follow_up_prompts": _followup_prompts_for_artifact(resolved_art, lang),
        }

    # Fallback sang Module 4 GraphRAG (8 bảo vật + Vimuseum_QA + OOS Guard) cho các câu lịch sử ngoài 17 hiện vật VME
    is_greeting = bool(
        re.match(r"^(xin chao|chao ban|chao|hello|hi|cam on|ban la ai)\b", norm_q)
    )
    if lang == "VI" and query.strip() and not is_greeting:
        from graph_rag import query_graph_rag

        gr_res = query_graph_rag(question=query, api_key=os.environ.get("GEMINI_API_KEY") or None)
        if gr_res.get("seed_node_ids") or gr_res.get("is_oos") or "Open History" in gr_res.get("engine_mode", ""):
            return {
                "reply": gr_res["answer"],
                "language": lang,
                "detected_intent": "out_of_scope" if gr_res.get("is_oos") else f"graphrag_{gr_res.get('intent', 'factoid')}",
                "active_artifact_id": None,
                "vision_result": None,
                "similar_suggestions": [],
                "related_artifacts": [],
                "follow_up_prompts": gr_res.get("suggestions", [])[:3],
            }

    # Fallback helpful museum response with quick featured artifacts
    if lang == "EN":
        reply = (
            "I can help you explore the Vietnam Museum of Ethnology: 54 ethnic groups, 5 language families, "
            "the Outdoor Architecture Garden, opening hours & ticket prices, or identify an artifact from a photo you upload here."
        )
        prompts = [
            "What are the opening hours and ticket prices?",
            "Tell me about the Outdoor Architecture Garden",
            "Which ethnic groups belong to the Austronesian family?",
        ]
    elif lang == "FR":
        reply = (
            "Je peux vous renseigner sur les collections des 54 ethnies, les horaires et tarifs, "
            "le Jardin architectural ou identifier un objet à partir d'une photo."
        )
        prompts = [
            "Quels sont les horaires et tarifs ?",
            "Parlez-moi du Jardin architectural",
        ]
    else:
        reply = (
            "Tôi có thể hỗ trợ quý khách tìm hiểu về **17 hiện vật tiêu biểu** (Sách lá buông, Trống Paranưng, "
            "Tranh Đông Hồ, Bù nhìn Ba-na, Váy Hmông Hoa, Lịch Đoi Mường...), **3 khu trưng bày** "
            "(Tòa Trống Đồng, Tòa Cánh Diều, Vườn Kiến trúc), **giá vé & giờ mở cửa**, "
            "hoặc **nhận diện cổ vật trực tiếp từ ảnh** quý khách gửi vào khung chat."
        )
        prompts = [
            "Dân tộc Cơ-tu có những hiện vật nào?",
            "Kỹ thuật khắc Sách lá buông của người Khơ-me",
            "Giá vé và giờ mở cửa hôm nay",
        ]

    return {
        "reply": reply,
        "language": lang,
        "detected_intent": "general",
        "active_artifact_id": None,
        "vision_result": None,
        "similar_suggestions": [],
        "related_artifacts": [_format_artifact_card(a) for a in all_artifacts[:2]],
        "follow_up_prompts": prompts,
    }


def _strip_markdown_for_speech(text: str) -> str:
    cleaned = re.sub(r"\*\*(.*?)\*\*", r"\1", text or "")
    cleaned = cleaned.replace("&", " và ").replace("<", " ").replace(">", " ").replace("·", ", ").replace("–", "-")
    cleaned = re.sub(r"[•#*_`]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) > 900:
        cut = cleaned[:900]
        last_dot = max(cut.rfind("."), cut.rfind("!"), cut.rfind("?"))
        cleaned = cut[: last_dot + 1] if last_dot > 300 else cut + "..."
    return cleaned


async def synthesize_speech_mp3(text: str, language: str = "VI") -> bytes:
    lang = language.upper() if language and language.upper() in _VOICE_BY_LANG else "VI"
    clean_speech = _strip_markdown_for_speech(text)
    if not clean_speech:
        raise ValueError("Empty text for speech synthesis")

    cache_key = (lang, clean_speech)
    with _TTS_CACHE_LOCK:
        if cache_key in _TTS_CACHE:
            _TTS_CACHE.move_to_end(cache_key)
            return _TTS_CACHE[cache_key]

    voice = _VOICE_BY_LANG[lang]
    audio_bytes = b""
    last_exc: Optional[Exception] = None
    for attempt in range(2):
        try:
            communicate = edge_tts.Communicate(clean_speech, voice=voice)
            buf = bytearray()
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio":
                    buf.extend(chunk["data"])
            if buf:
                audio_bytes = bytes(buf)
                break
        except Exception as exc:
            last_exc = exc
            if attempt == 0:
                await asyncio.sleep(0.35)

    if not audio_bytes:
        raise RuntimeError(f"No audio returned by edge-tts: {last_exc or 'empty stream'}")

    with _TTS_CACHE_LOCK:
        _TTS_CACHE[cache_key] = audio_bytes
        if len(_TTS_CACHE) > _TTS_MAX_CACHE:
            _TTS_CACHE.popitem(last=False)

    return audio_bytes


def _ensure_whisper_model():
    global _WHISPER_MODEL
    if _WHISPER_MODEL is not None:
        return _WHISPER_MODEL
    with _WHISPER_LOCK:
        if _WHISPER_MODEL is None:
            from faster_whisper import WhisperModel  # type: ignore

            _WHISPER_MODEL = WhisperModel("tiny", device="cpu", compute_type="int8")
        return _WHISPER_MODEL


def transcribe_audio_bytes(audio_bytes: bytes, language: str = "VI", filename: str = "audio.webm") -> str:
    if not audio_bytes:
        raise ValueError("Empty audio input")

    lang = language.upper() if language and language.upper() in _WHISPER_LANG_CODE else "VI"
    lang_code = _WHISPER_LANG_CODE[lang]
    suffix = Path(filename).suffix or ".webm"

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        model = _ensure_whisper_model()
        segments, _ = model.transcribe(tmp_path, language=lang_code, beam_size=1)
        transcript = " ".join(seg.text.strip() for seg in segments).strip()
        return transcript
    finally:
        if tmp_path:
            try:
                Path(tmp_path).unlink(missing_ok=True)
            except OSError:
                pass
