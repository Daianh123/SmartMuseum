"""Build the unified Knowledge Base, Knowledge Graph, and RAG chunks for SmartMuseum.

Reads strictly from:
- f:/SmartMuseum/backend/vme_knowledge.json (extracted from vmeData.ts / vme.org.vn)
- f:/SmartMuseum/ml/vme_artifacts_metadata.json
- f:/SmartMuseum/ml/outputs_246/class_mapping_246.json

Outputs to f:/SmartMuseum/knowledge_base/:
- knowledge_base.json
- knowledge_graph.json
- rag_chunks.jsonl
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
import re
import unicodedata
from typing import Any, Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent
KB_DIR = Path(__file__).resolve().parent

VME_KB_PATH = ROOT_DIR / "backend" / "vme_knowledge.json"
ML_META_PATH = ROOT_DIR / "ml" / "vme_artifacts_metadata.json"
CLASS_MAP_246_PATH = ROOT_DIR / "ml" / "outputs_246" / "class_mapping_246.json"
CUSTOM_FAQS_PATH = KB_DIR / "custom_faqs.json"
WEBSITE_GUIDE_PATH = KB_DIR / "website_guide_knowledge.json"

OUT_KB_PATH = KB_DIR / "knowledge_base.json"
OUT_KG_PATH = KB_DIR / "knowledge_graph.json"
OUT_RAG_PATH = KB_DIR / "rag_chunks.jsonl"

MAX_CHUNK_CHARS = 780
MIN_PARAGRAPH_CHARS = 120

ARTIFACT_STT_ALIASES: Dict[str, List[str]] = {
    "sach-la-buong": ["sach la buong", "sa la buong", "la buong", "kinh la buong", "sach kho me"],
    "lich-doi-muong": ["lich doi", "lich doi muong", "lich tre", "the tre muong"],
    "trong-paranung": ["trong paranung", "pa ra nung", "paranung", "trong cham", "trong da de"],
    "tranh-dong-ho": ["tranh dong ho", "dong ho", "tranh giay diep", "tranh tet dong ho"],
    "gui-so-tieng-ede": ["gui co nap", "gui so tieng", "gui e de", "gui ede", "so tieng"],
    "ao-dai-dao-do": ["ao dai dao do", "ao cham dao do", "ao dai nguoi dao", "ao dao do"],
    "bu-nhin-bana": ["bu nhin ba na", "bu nhin hinh vuon", "bu nhin bana", "hinh nom ba na"],
    "vay-hmong-hoa": ["vay hmong hoa", "vay xep ly hmong", "vay sap ong", "vay mong hoa", "vay meo"],
    "do-bat-ca-co-tu": ["do bat ca", "do bat ca co tu", "do co tu", "gio bat ca co tu"],
    "goi-co-tu": ["goi co tu", "goi may tre co tu", "goi may co tu"],
    "ong-dung-ten-co-tu": ["ong dung ten", "ong dung ten co tu", "ong ten co tu", "ong ten thuoc doc"],
    "vay-gie-trieng": ["vay gie trieng", "vay tho cam gie trieng", "vay je trieng"],
    "long-ga-pa-then": ["long ga pa then", "long ga tre", "long nhot ga pa then"],
    "gio-thoc-bru-van-kieu": ["gio dung thoc", "gio thoc bru van kieu", "gio thoc giong", "gio bru"],
    "mu-be-gai-dao-do": ["mu be gai dao do", "non be gai dao do", "mu dinh bac dao do"],
    "gui-ba-ngan-gie-trieng": ["gui ba ngan", "gui 3 ngan", "gui ba ngan gie trieng", "gui ba khoang"],
    "tau-thuoc-brau": ["tau thuoc brau", "tau hut thuoc brau", "tau go brau", "tau brau"],
}

FALLBACK_POLICY: Dict[str, Any] = {
    "out_of_scope_reply": {
        "VI": (
            "Xin lỗi quý khách, tôi chuyên hỗ trợ thông tin về Bảo tàng Dân tộc học Việt Nam "
            "(hiện vật, 54 dân tộc, 5 ngữ hệ, không gian trưng bày, giá vé, giờ mở cửa và kinh nghiệm tham quan). "
            "Quý khách vui lòng hỏi về các chủ đề liên quan đến Bảo tàng hoặc gửi ảnh hiện vật để tôi hỗ trợ chính xác nhất."
        ),
        "EN": (
            "I specialize in the Vietnam Museum of Ethnology — its artifacts, 54 ethnic groups, 5 language families, "
            "exhibition buildings, admission prices, opening hours, and visitor guidance. Please ask a museum-related question or upload an artifact photo."
        ),
        "FR": (
            "Je suis spécialisé dans le Musée d'Ethnographie du Vietnam : ses collections, les 54 ethnies, "
            "les espaces d'exposition, les horaires, les tarifs et les conseils de visite. N'hésitez pas à poser une question liée au musée ou à envoyer une photo d'objet."
        ),
    },
    "supported_topics": [
        "17 hiện vật VME và 230 mẫu gốm/kim loại trưng bày & lưu giữ",
        "Thông tin 54 dân tộc Việt Nam theo 5 ngữ hệ và 8 nhóm ngôn ngữ",
        "3 phân khu: Tòa Trống Đồng, Tòa Cánh Diều, Vườn Kiến trúc & Múa rối nước cuối tuần",
        "Giờ mở cửa, giá vé, chính sách miễn giảm, phí thuyết minh viên, đường đi và tiện ích",
        "Nội quy tham quan, chụp ảnh và lộ trình gợi ý theo thời gian",
    ],
}

ARTIFACT_TO_VISION_CLASS: Dict[str, str] = {
    "sach-la-buong": "vme_sach_la_buong_khome",
    "lich-doi-muong": "vme_lich_doi_muong",
    "trong-paranung": "vme_trong_paranung_cham",
    "tranh-dong-ho": "vme_tranh_dong_ho",
    "gui-so-tieng-ede": "vme_gui_co_nap_ede",
    "ao-dai-dao-do": "vme_ao_dai_dao_do",
    "bu-nhin-bana": "vme_bu_nhin_bana",
    "vay-hmong-hoa": "vme_vay_hmong_hoa",
    "do-bat-ca-co-tu": "vme_do_bat_ca_co_tu",
    "goi-co-tu": "vme_goi_co_tu",
    "ong-dung-ten-co-tu": "vme_ong_dung_ten_co_tu",
    "vay-gie-trieng": "vme_vay_gie_trieng",
    "long-ga-pa-then": "vme_long_ga_pa_then",
    "gio-thoc-bru-van-kieu": "vme_gio_thoc_bru_van_kieu",
    "mu-be-gai-dao-do": "vme_mu_be_gai_dao_do",
    "gui-ba-ngan-gie-trieng": "vme_gui_ba_ngan_gie_trieng",
    "tau-thuoc-brau": "vme_tau_thuoc_brau",
}

LANGUAGE_FAMILY_SLUG: Dict[str, str] = {
    "nam a": "nam-a",
    "thai": "thai-kadai",
    "hmong": "hmong-dao",
    "han": "han-tang",
    "nam dao": "nam-dao",
}

ARTIFACT_MULTILINGUAL: Dict[str, Dict[str, Any]] = {
    "sach-la-buong": {
        "summary_en": "Khmer palm-leaf manuscript inscribed with needle-tipped styluses and oil-inked on ~60cm talipot leaves, preserving Buddhist scriptures and folk wisdom.",
        "summary_fr": "Manuscrit khmer sur feuilles de latanier (~60 cm), gravé au stylet et enduit d'encre huileuse pour conserver textes bouddhistes et savoirs populaires.",
        "keywords_en": ["palm-leaf manuscript", "khmer", "buddhist scripture", "an giang"],
        "keywords_fr": ["livre sur feuilles de latanier", "khmer", "manuscrit"],
    },
    "lich-doi-muong": {
        "summary_en": "Traditional Mường bamboo calendar of 12 notched sticks used to calculate lunar cycles, farming seasons, and auspicious days.",
        "summary_fr": "Calendrier traditionnel mường composé de 12 lamelles de bambou gravées pour suivre le cycle lunaire et les travaux agricoles.",
        "keywords_en": ["bamboo calendar", "muong", "lunar cycle", "agriculture"],
        "keywords_fr": ["calendrier bambou", "muong", "cycle lunaire"],
    },
    "trong-paranung": {
        "summary_en": "Single-headed Cham Paranưng frame drum played by hand during Kate festivals and rituals, symbolizing human body and spirit.",
        "summary_fr": "Tambour sur cadre cham Paranưng joué à la main lors des fêtes Katê et rituels communautaires.",
        "keywords_en": ["paranung drum", "cham", "kate festival", "percussion"],
        "keywords_fr": ["tambour paranung", "cham", "percussion"],
    },
    "tranh-dong-ho": {
        "summary_en": "Đông Hồ woodblock folk paintings crafted with natural pigments on butterfly-shell-coated dó paper from Bắc Ninh.",
        "summary_fr": "Estampes populaires de Đông Hồ imprimées à la planche de bois avec des couleurs naturelles sur papier dó nacré.",
        "keywords_en": ["dong ho painting", "woodblock print", "viet folk art", "do paper"],
        "keywords_fr": ["estampe dong ho", "gravure sur bois", "art populaire"],
    },
    "gui-so-tieng-ede": {
        "summary_en": "Lidded rattan-and-bamboo back basket (gùi Sơ-tiêng) woven with geometric patterns by Ê-đê craftsmen to store valuables.",
        "summary_fr": "Hotte tressée à couvercle (gùi Sơ-tiêng) des Ê-đê, ornée de motifs géométriques en rotin et bambou.",
        "keywords_en": ["lidded basket", "ede", "bamboo weaving", "central highlands"],
        "keywords_fr": ["hotte a couvercle", "ede", "vannerie"],
    },
    "ao-dai-dao-do": {
        "summary_en": "Traditional Red Dao indigo coat adorned with red wool tufts, hand-embroidered motifs, silver coins, and protective Chu Văn characters.",
        "summary_fr": "Tunique traditionnelle indigo des Dao Rouges ornée de pompons de laine rouge, broderies et pièces d'argent.",
        "keywords_en": ["red dao coat", "indigo embroidery", "traditional costume"],
        "keywords_fr": ["tunique dao rouge", "broderie", "indigo"],
    },
    "bu-nhin-bana": {
        "summary_en": "Ba-na gibbon-shaped scarecrow built from split bamboo and bark sheets to protect upland rice fields from birds and monkeys.",
        "summary_fr": "Épouvantail ba-na en forme de gibbon fabriqué en bambou et écorce pour protéger les rizières de montagne.",
        "keywords_en": ["scarecrow", "bana", "upland rice", "bamboo craft"],
        "keywords_fr": ["epouvantail", "bana", "bambou"],
    },
    "vay-hmong-hoa": {
        "summary_en": "Flower Hmông pleated hemp skirt decorated with traditional beeswax-resist indigo dyeing and intricate embroidery.",
        "summary_fr": "Jupe plissée en chanvre des Hmông Fleurs décorée à la cire d'abeille et teinte à l'indigo.",
        "keywords_en": ["pleated skirt", "flower hmong", "beeswax batik", "hemp"],
        "keywords_fr": ["jupe plissee", "hmong fleur", "cire d'abeille"],
    },
    "do-bat-ca-co-tu": {
        "summary_en": "Double-chamber bamboo fish trap hand-plaited by Cơ-tu men to catch stream fish in rocky mountain rivers.",
        "summary_fr": "Nasse à poisson en bambou à double chambre fabriquée par les Cơ-tu pour pêcher dans les torrents.",
        "keywords_en": ["fish trap", "cotu", "bamboo basketry", "stream fishing"],
        "keywords_fr": ["nasse a poisson", "cotu", "bambou"],
    },
    "goi-co-tu": {
        "summary_en": "Cylindrical woven rattan and bamboo pillow used by the Cơ-tu in the Trường Sơn mountains, breathable in humid forests.",
        "summary_fr": "Oreiller cylindrique tressé en rotin et bambou utilisé par les Cơ-tu dans les montagnes de Trường Sơn.",
        "keywords_en": ["woven pillow", "cotu", "rattan", "bamboo"],
        "keywords_fr": ["oreiller tresse", "cotu", "rotin"],
    },
    "ong-dung-ten-co-tu": {
        "summary_en": "Cylindrical woven bamboo quiver engineered to safely hold crossbow bolts tipped with herbal poison for mountain hunting.",
        "summary_fr": "Carquois cylindrique en bambou tressé des Cơ-tu destiné à transporter les flèches d'arbalète.",
        "keywords_en": ["quiver", "cotu", "crossbow arrows", "hunting"],
        "keywords_fr": ["carquois", "cotu", "fleches d'arbalete"],
    },
    "vay-gie-trieng": {
        "summary_en": "Hand-woven brocade wraparound skirt of Gié-Triêng women, notable for geometric bands woven directly on a backstrap loom.",
        "summary_fr": "Jupe portefeuille en brocart tissé à la main des femmes Gié-Triêng.",
        "keywords_en": ["brocade skirt", "gie-trieng", "handloom weaving"],
        "keywords_fr": ["jupe brocart", "gie-trieng", "tissage"],
    },
    "long-ga-pa-then": {
        "summary_en": "Openwork hexagonal bamboo chicken coop woven by the Pà Thẻn people in Hà Giang and Tuyên Quang.",
        "summary_fr": "Cage à poulets en bambou à tressage hexagonal ajouré du peuple Pà Thẻn.",
        "keywords_en": ["bamboo coop", "pa then", "hexagonal weaving"],
        "keywords_fr": ["cage en bambou", "pa then", "vannerie"],
    },
    "gio-thoc-bru-van-kieu": {
        "summary_en": "Square-base, tightly plaited bamboo seed basket smoked over hearths by the Bru – Vân Kiều to protect rice seeds from insects.",
        "summary_fr": "Panier à semences en bambou tressé et fumé au foyer des Bru – Vân Kiều pour protéger les grains de riz.",
        "keywords_en": ["seed basket", "bru van kieu", "bamboo weaving"],
        "keywords_fr": ["panier a semences", "bru van kieu", "bambou"],
    },
    "mu-be-gai-dao-do": {
        "summary_en": "Ceremonial cap for Red Dao young girls embellished with hand embroidery, red yarn tassels, and protective silver ornaments.",
        "summary_fr": "Bonnet de fillette dao rouge orné de broderies, pompons rouges et breloques en argent porte-bonheur.",
        "keywords_en": ["girl cap", "red dao", "silver ornaments", "embroidery"],
        "keywords_fr": ["bonnet fillette", "dao rouge", "argent"],
    },
    "gui-ba-ngan-gie-trieng": {
        "summary_en": "Three-compartment rattan-and-bamboo back basket crafted by Gié-Triêng men with smoked resin-seal water-resistance.",
        "summary_fr": "Hotte à trois compartiments en rotin et bambou des Gié-Triêng, imperméabilisée à la résine et fumée.",
        "keywords_en": ["three-compartment basket", "gie-trieng", "rattan"],
        "keywords_fr": ["hotte trois compartiments", "gie-trieng", "rotin"],
    },
    "tau-thuoc-brau": {
        "summary_en": "Hand-carved root-wood and bamboo smoking pipe of the Brâu community, among Vietnam's smallest ethnic groups in Kon Tum.",
        "summary_fr": "Pipe traditionnelle en bois et bambou sculptée par les Brâu du Kon Tum.",
        "keywords_en": ["smoking pipe", "brau", "wood carving", "kon tum"],
        "keywords_fr": ["pipe traditionnelle", "brau", "sculpture bois"],
    },
}


def clean_str(val: str) -> str:
    return re.sub(r"\s+", " ", (val or "").replace("\xa0", " ")).strip()


def clean_recursive(obj: Any) -> Any:
    if isinstance(obj, str):
        return clean_str(obj)
    if isinstance(obj, list):
        return [clean_recursive(x) for x in obj]
    if isinstance(obj, dict):
        return {k: clean_recursive(v) for k, v in obj.items()}
    return obj


def norm_vi(text: str) -> str:
    s = clean_str(text).replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", s)
    stripped = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", stripped.lower()).strip()


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", norm_vi(text)).strip("-")


def split_text_by_sentences(prefix: str, body: str, max_len: int = MAX_CHUNK_CHARS) -> List[str]:
    """Split a long body into balanced chunks with `prefix` keeping each <= max_len chars."""
    full = clean_str(f"{prefix} {body}".strip())
    if len(full) <= max_len:
        return [full]

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", clean_str(body)) if s.strip()]
    if len(sentences) <= 1:
        # Fallback split at commas/semicolons or spaces if no sentence punctuation exists
        sentences = [s.strip() for s in re.split(r"(?<=[,;:])\s+", clean_str(body)) if s.strip()]

    budget = max(200, max_len - len(prefix) - 2)
    chunks: List[str] = []
    cur: List[str] = []
    cur_len = 0

    for sent in sentences:
        if len(sent) > budget:
            if cur:
                chunks.append(clean_str(f"{prefix} {' '.join(cur)}"))
                cur, cur_len = [], 0
            words = sent.split(" ")
            w_buf: List[str] = []
            w_len = 0
            for w in words:
                add = len(w) + (1 if w_buf else 0)
                if w_len + add > budget and w_buf:
                    chunks.append(clean_str(f"{prefix} {' '.join(w_buf)}"))
                    w_buf, w_len = [w], len(w)
                else:
                    w_buf.append(w)
                    w_len += add
            if w_buf:
                chunks.append(clean_str(f"{prefix} {' '.join(w_buf)}"))
            continue

        add = len(sent) + (1 if cur else 0)
        if cur_len + add > budget and cur:
            chunks.append(clean_str(f"{prefix} {' '.join(cur)}"))
            cur, cur_len = [sent], len(sent)
        else:
            cur.append(sent)
            cur_len += add

    if cur:
        chunks.append(clean_str(f"{prefix} {' '.join(cur)}"))
    return chunks


def normalize_paragraphs_for_rag(
    paragraphs: List[str],
    min_len: int = MIN_PARAGRAPH_CHARS,
) -> List[str]:
    """Merge short trailing/leading paragraphs so no tiny orphan chunks (<min_len) remain."""
    cleaned = [clean_str(p) for p in paragraphs if clean_str(p)]
    if len(cleaned) <= 1:
        return cleaned

    merged: List[str] = []
    carry = ""
    for para in cleaned:
        candidate = f"{carry} {para}".strip() if carry else para
        carry = ""
        if len(candidate) < min_len:
            if merged:
                merged[-1] = f"{merged[-1]} {candidate}".strip()
            else:
                carry = candidate
        else:
            merged.append(candidate)

    if carry:
        if merged:
            merged[-1] = f"{merged[-1]} {carry}".strip()
        else:
            merged.append(carry)
    return merged


def resolve_language_family_id(lang_family_str: str) -> str:
    nf = norm_vi(lang_family_str)
    for key, fid in LANGUAGE_FAMILY_SLUG.items():
        if key in nf:
            return fid
    return "nam-a"


def resolve_space_id(location_str: str) -> str:
    nl = norm_vi(location_str)
    if "canh dieu" in nl:
        return "canh-dieu"
    if "vuon" in nl or "ngoai troi" in nl:
        return "vuon-kien-truc"
    return "trong-dong"


def build_faqs() -> List[Dict[str, Any]]:
    return [
        {
            "id": "faq-hours",
            "category": "Thông tin tham quan",
            "question_vi": "Bảo tàng Dân tộc học Việt Nam mở cửa vào giờ nào và nghỉ ngày nào?",
            "question_en": "What are the opening hours of the Vietnam Museum of Ethnology?",
            "question_fr": "Quels sont les horaires d'ouverture et les jours de fermeture du Musée d'Ethnographie du Vietnam ?",
            "answer_vi": "Bảo tàng mở cửa từ 08:30 đến 17:30 hằng ngày, đóng cửa vào các ngày Thứ Hai và dịp Tết Nguyên đán.",
            "answer_en": "The Museum is open daily from 08:30 to 17:30, closed on Mondays and Lunar New Year.",
            "answer_fr": "Le Musée est ouvert tous les jours de 08h30 à 17h30 et fermé les lundis ainsi que pendant le Têt (Nouvel An lunaire).",
            "related_entity_ids": ["vme-museum"],
            "tags": [
                "giờ mở cửa", "mở cửa", "mấy giờ", "lịch nghỉ", "thứ hai", "tết",
                "opening hours", "open", "horaires", "ouverture", "heures"
            ],
        },
        {
            "id": "faq-address-contact",
            "category": "Thông tin tham quan",
            "question_vi": "Địa chỉ và thông tin liên hệ của Bảo tàng ở đâu?",
            "question_en": "Where is the museum located and how can visitors contact it?",
            "question_fr": "Où se trouve le musée et comment le contacter ?",
            "answer_vi": "Bảo tàng tọa lạc tại đường Nguyễn Văn Huyên, Nghĩa Đô, Hà Nội. Điện thoại: +84-24-3756-2193, email: information@vme.org.vn.",
            "answer_en": "Located on Nguyen Van Huyen Street, Nghia Do, Hanoi. Phone: +84-24-3756-2193, email: information@vme.org.vn.",
            "answer_fr": "Le Musée est situé rue Nguyen Van Huyen, Nghia Do, Hanoï. Téléphone : +84-24-3756-2193, e-mail : information@vme.org.vn.",
            "related_entity_ids": ["vme-museum"],
            "tags": ["địa chỉ", "liên hệ", "nguyễn văn huyên", "hà nội", "address", "adresse", "contact"],
        },
        {
            "id": "faq-ticket-prices",
            "category": "Giá vé & Dịch vụ",
            "question_vi": "Giá vé tham quan Bảo tàng hiện nay bao nhiêu?",
            "question_en": "How much are admission tickets?",
            "question_fr": "Quels sont les tarifs d'entrée du Musée ?",
            "answer_vi": "Giá vé niêm yết: Người lớn 40.000 ₫/lượt; Sinh viên (có thẻ) 20.000 ₫/lượt; Học sinh 10.000 ₫/lượt; Đối tượng giảm 50% (người cao tuổi, khuyết tật nặng, người dân tộc thiểu số) 20.000 ₫/lượt; Miễn vé cho trẻ em dưới 6 tuổi, thẻ ICOM, Bạn của Bảo tàng, nhà báo và nhà tài trợ.",
            "answer_en": "Standard admission: Adults 40,000 VND; Students (with ID) 20,000 VND; School pupils 10,000 VND; 50% discount 20,000 VND (seniors, severely disabled, ethnic minority visitors); Free for children under 6, ICOM cardholders, and journalists.",
            "answer_fr": "Tarifs officiels : Adultes 40 000 VND ; Étudiants (avec carte) 20 000 VND ; Élèves 10 000 VND ; Tarif réduit -50% 20 000 VND ; Gratuit pour les enfants de moins de 6 ans et détenteurs de la carte ICOM.",
            "related_entity_ids": ["vme-museum"],
            "tags": ["giá vé", "miễn giảm", "sinh viên", "học sinh", "ticket", "admission", "price", "tarifs", "billet", "prix"],
        },
        {
            "id": "faq-tour-guide",
            "category": "Giá vé & Dịch vụ",
            "question_vi": "Bảo tàng có dịch vụ thuyết minh theo đoàn hay thuyết minh tự động không?",
            "question_en": "Does the museum offer guided tours or audio guides?",
            "question_fr": "Le musée propose-t-il des visites guidées ou des audioguides ?",
            "answer_vi": "Có. Đoàn tối đa 30 khách/thuyết minh viên với mức phí 200.000 ₫ (Tiếng Việt) hoặc 300.000 ₫ (ngoại ngữ). Ngoài ra còn có ứng dụng thuyết minh tự động (Audioguide) và hỗ trợ hỏi đáp trực tuyến.",
            "answer_en": "Yes. Guided group tours (up to 30 guests per guide) cost 200,000 VND (Vietnamese) or 300,000 VND (foreign language). Audioguide apps and interactive visitor assistance are also available.",
            "answer_fr": "Oui. Des visites guidées (jusqu'à 30 personnes par guide) sont proposées à 200 000 VND (vietnamien) ou 300 000 VND (langue étrangère), en plus de l'audioguide.",
            "related_entity_ids": ["vme-museum"],
            "tags": ["thuyết minh viên", "hướng dẫn viên", "đoàn khách", "audioguide", "tour guide", "visite guidée"],
        },
        {
            "id": "faq-water-puppetry",
            "category": "Hoạt động cuối tuần",
            "question_vi": "Múa rối nước dân gian biểu diễn khi nào và ở khu vực nào?",
            "question_en": "When and where does water puppetry take place?",
            "answer_vi": "Múa rối nước dân gian được biểu diễn vào Thứ Bảy và Chủ nhật tại thủy đình trước Nhà Việt thuộc Vườn Kiến trúc ngoài trời.",
            "answer_en": "Folk water puppetry performances take place on Saturdays and Sundays at the pond pavilion in front of the Viet House in the Outdoor Architecture Garden.",
            "related_entity_ids": ["vuon-kien-truc", "act-water-puppetry"],
            "tags": ["múa rối nước", "cuối tuần", "vườn kiến trúc"],
        },
        {
            "id": "faq-rules",
            "category": "Nội quy tham quan",
            "question_vi": "Du khách cần lưu ý những nội quy gì khi tham quan và chụp ảnh?",
            "question_en": "What are the visitor and photography rules?",
            "answer_vi": "Không cầm, sờ, ngồi lên hoặc di chuyển hiện vật; không bật đèn flash khi chụp ảnh trong phòng trưng bày; giữ trật tự và không mang đồ ăn thức uống vào khu vực hiện vật; không trèo cây hoặc tác động lên nhà cổ tại Vườn Kiến trúc.",
            "answer_en": "Do not touch, sit on, or move artifacts; no flash photography in galleries; no food or drinks near exhibits; and do not climb trees or alter traditional houses in the Architecture Garden.",
            "related_entity_ids": ["vme-museum"],
            "tags": ["nội quy", "chụp ảnh", "đèn flash", "bảo tồn"],
        },
        {
            "id": "faq-three-spaces",
            "category": "Không gian trưng bày",
            "question_vi": "Bảo tàng có những khu trưng bày chính nào?",
            "question_en": "What are the three main exhibition areas of the museum?",
            "answer_vi": "Bảo tàng gồm 3 phân khu: (1) Tòa Trống Đồng (2 tầng, 12 không gian giới thiệu 54 dân tộc Việt Nam theo 5 ngữ hệ); (2) Tòa Cánh Diều (hơn 300 m² tầng 2 giới thiệu văn hóa Đông Nam Á, Nhật Bản, Indonesia và thế giới); (3) Vườn Kiến trúc ngoài trời (10 công trình nhà cổ và thủy đình rối nước).",
            "answer_en": "Three main spaces: (1) Bronze Drum Building (54 ethnic groups of Vietnam across 5 language families); (2) Kite Building (Southeast Asian & global collections); (3) Outdoor Architecture Garden (10 original traditional houses and water puppetry stage).",
            "related_entity_ids": ["trong-dong", "canh-dieu", "vuon-kien-truc"],
            "tags": ["tòa trống đồng", "tòa cánh diều", "vườn kiến trúc"],
        },
        {
            "id": "faq-outdoor-houses",
            "category": "Không gian trưng bày",
            "question_vi": "Vườn Kiến trúc ngoài trời có những ngôi nhà dân gian nào?",
            "question_en": "Which traditional houses are showcased in the Outdoor Architecture Garden?",
            "answer_vi": "Vườn quy tụ 10 công trình nguyên bản gồm: Nhà rông Ba-na, Nhà sàn dài Ê-đê, Nhà sàn Tày, Nhà nửa sàn nửa đất Dao, Nhà trệt ván pơmu Hmông, Nhà ngói Việt, Nhà sàn thấp Chăm, Nhà trình tường Hà Nhì, Nhà mồ tập thể Gia-rai và Nhà mồ cá nhân Cơ-tu (cùng ghe Ngo Khơ-me và cối giã gạo nước của người Dao).",
            "answer_en": "Ten original folk structures: Ba-na communal house, Ê-đê longhouse, Tày stilt house, Dao semi-stilt house, Hmông wood-shingle house, Viet tiled house, Chăm low stilt house, Hà Nhì rammed-earth house, Gia-rai collective tomb house, and Cơ-tu tomb house.",
            "related_entity_ids": ["vuon-kien-truc"],
            "tags": ["nhà rông", "nhà dài ê-đê", "nhà mồ", "kiến trúc dân gian"],
        },
        {
            "id": "faq-language-families",
            "category": "Dân tộc học",
            "question_vi": "54 dân tộc Việt Nam được phân loại theo những ngữ hệ nào?",
            "question_en": "How are Vietnam's 54 ethnic groups organized by language families?",
            "answer_vi": "Theo 5 ngữ hệ (8 nhóm ngôn ngữ): Nam Á (Việt-Mường, Môn-Khơ-me), Thái-Kađai (Tày-Thái, Kađai), Hmông-Dao, Hán-Tạng (Hán, Tạng-Miến) và Nam Đảo (Chăm, Ê-đê, Gia-rai, Ra-glai, Chu-ru).",
            "answer_en": "Into 5 language families (8 subgroups): Austroasiatic, Tai-Kadai, Hmong-Dao, Sino-Tibetan, and Austronesian.",
            "related_entity_ids": ["nam-a", "thai-kadai", "hmong-dao", "han-tang", "nam-dao"],
            "tags": ["5 ngữ hệ", "54 dân tộc", "ngôn ngữ"],
        },
        {
            "id": "faq-cotu-artifacts",
            "category": "Bộ sưu tập hiện vật",
            "question_vi": "Dân tộc Cơ-tu có những hiện vật nào đang giới thiệu trên cổng thông tin?",
            "question_en": "Which Cơ-tu ethnic artifacts are featured in the collection?",
            "answer_vi": "Có 3 hiện vật đan lát và săn bắt tiêu biểu của người Cơ-tu: Đó bắt cá hai ngăn bằng tre, Gối mây tre hình trụ, và Ống đựng tên tẩm thuốc độc cho nỏ săn.",
            "answer_en": "Three traditional bamboo/rattan crafts of the Cơ-tu people: Double-chamber Bamboo Fish Trap, Woven Rattan Pillow, and Crossbow Poison-Arrow Quiver.",
            "related_entity_ids": ["do-bat-ca-co-tu", "goi-co-tu", "ong-dung-ten-co-tu"],
            "tags": ["cơ-tu", "đó bắt cá", "gối", "ống đựng tên"],
        },
        {
            "id": "faq-dao-do-artifacts",
            "category": "Bộ sưu tập hiện vật",
            "question_vi": "Dân tộc Dao Đỏ có những trang phục nào nổi bật trong sưu tập?",
            "question_en": "What Red Dao garments are featured?",
            "answer_vi": "Nổi bật có Áo dài chàm thêu thủ công gắn chỉ len đỏ cùng hình chữ 'Vạn' bảo vệ và Mũ bé gái Dao Đỏ đính tua đỏ, đồng xu cùng đồ trang sức bạc tượng trưng cho bình an.",
            "answer_en": "The Red Dao hand-embroidered indigo long coat with red wool accents and a ceremonial Red Dao girl's cap with silver coins and red tassels.",
            "related_entity_ids": ["ao-dai-dao-do", "mu-be-gai-dao-do"],
            "tags": ["dao đỏ", "áo dài", "mũ bé gái", "trang phục"],
        },
        {
            "id": "faq-gie-trieng-artifacts",
            "category": "Bộ sưu tập hiện vật",
            "question_vi": "Người Gié-Triêng nổi tiếng với hiện vật thủ công nào?",
            "question_en": "What handicrafts represent the Gié-Triêng people?",
            "answer_vi": "Tiêu biểu là Gùi ba ngăn (ba phần kết hợp mây tre quét nhựa rái chống thấm và hun khói bền chắc) và Váy dệt thổ cẩm hoa văn hình học bằng khung cửi truyền thống.",
            "answer_en": "A three-compartment smoked and resin-waterproofed rattan/bamboo basket and a handwoven brocade wraparound skirt.",
            "related_entity_ids": ["gui-ba-ngan-gie-trieng", "vay-gie-trieng"],
            "tags": ["gié-triêng", "gùi ba ngăn", "váy thổ cẩm"],
        },
        {
            "id": "faq-la-buong-technique",
            "category": "Kỹ thuật chế tác",
            "question_vi": "Kỹ thuật làm Sách lá buông của người Khơ-me công phu ra sao?",
            "question_en": "How are Khmer palm-leaf manuscripts crafted?",
            "answer_vi": "Lá buông chọn lọc được phơi xử lý rồi cắt phiến dài ~60 cm, rộng 5 cm. Nghệ nhân dùng bút đầu kim khắc chữ (mỗi mặt ~5 dòng), xoa mực để mực thấm vào rãnh khắc, lau sạch bề mặt, quét lớp dầu chống mối mọt và xâu dây buộc thành tập.",
            "answer_en": "Selected talipot palm leaves are cured and cut into ~60x5cm strips, engraved with a metal stylus, rubbed with oil-based ink so letters stand out, coated against insects, and bound with cord.",
            "related_entity_ids": ["sach-la-buong"],
            "tags": ["sách lá buông", "khơ-me", "di sản phi vật thể"],
        },
        {
            "id": "faq-compare-baskets",
            "category": "So sánh hiện vật",
            "question_vi": "Gùi có nắp (Sơ-tiêng) của người Ê-đê khác gì với Gùi ba ngăn của người Gié-Triêng?",
            "question_en": "How does the Ê-đê lidded basket differ from the Gié-Triêng three-compartment basket?",
            "answer_vi": "Gùi Sơ-tiêng của người Ê-đê (ngữ hệ Nam Đảo) có dáng tròn, nắp đậy vừa khít chuyên để cất giữ vật quý, trang sức hoặc đồ dùng gia đình gọn gàng; trong khi Gùi ba ngăn của người Gié-Triêng (ngữ hệ Nam Á) chia 3 khoang riêng biệt bằng nan tre phủ nhựa cây và hun khói bếp chống nước để đi rừng, lên rẫy dài ngày.",
            "answer_en": "The Ê-đê lidded basket has a fitted cylindrical lid suited for storing valuables and household goods, whereas the Gié-Triêng basket separates items into three resin-sealed, hearth-smoked waterproof compartments for long forest journeys.",
            "related_entity_ids": ["gui-so-tieng-ede", "gui-ba-ngan-gie-trieng"],
            "tags": ["so sánh", "gùi", "ê-đê", "gié-triêng"],
        },
        {
            "id": "faq-compare-skirts",
            "category": "So sánh hiện vật",
            "question_vi": "Váy Hmông Hoa và Váy Gié-Triêng khác nhau ở kỹ thuật tạo hoa văn thế nào?",
            "question_en": "How do Flower Hmông and Gié-Triêng skirts differ in decoration technique?",
            "answer_vi": "Váy Hmông Hoa dệt từ sợi lanh, xếp ly rộng, vẽ hoa văn bằng sáp ong nóng chảy rồi nhuộm chàm kết hợp thêu chỉ màu; còn Váy Gié-Triêng quấn thân dệt thổ cẩm trực tiếp các dải sọc và hình học đối xứng trên khung cửi thủ công.",
            "answer_en": "The Flower Hmông pleated hemp skirt uses beeswax-resist indigo dyeing combined with colorful embroidery, whereas the Gié-Triêng wrap skirt weaves geometric bands directly on a traditional loom.",
            "related_entity_ids": ["vay-hmong-hoa", "vay-gie-trieng"],
            "tags": ["so sánh", "váy", "hmông hoa", "sáp ong", "thổ cẩm"],
        },
        {
            "id": "faq-lich-doi",
            "category": "Kỹ thuật chế tác",
            "question_vi": "Lịch Đoi của người Mường dùng để làm gì?",
            "question_en": "What is the Mường bamboo calendar (Lịch Đoi) used for?",
            "answer_vi": "Gồm 12 thẻ tre khắc vạch tương ứng 12 tháng âm lịch, giúp thầy mo và người dân Mường theo dõi con nước, thời tiết, chọn ngày xuống đồng cày cấy và làm lễ nghi truyền thống.",
            "answer_en": "Twelve notched bamboo sticks tracking lunar months, weather patterns, agricultural planting seasons, and auspicious days.",
            "related_entity_ids": ["lich-doi-muong"],
            "tags": ["lịch đoi", "mường", "nông lịch"],
        },
        {
            "id": "faq-paranung",
            "category": "Nhạc cụ & Tín ngưỡng",
            "question_vi": "Trống Paranưng có ý nghĩa gì đối với người Chăm?",
            "question_en": "What is the cultural significance of the Cham Paranưng drum?",
            "answer_vi": "Là nhạc cụ một mặt bịt da dê dùng trong lễ hội Katê và nghi lễ cộng đồng; hình dáng trống thường được quan niệm tượng trưng cho sự hài hòa của vũ trụ và con người, đánh bằng lòng bàn tay và ngón tay tạo âm sắc đa dạng.",
            "answer_en": "A goatskin single-headed frame drum played bare-handed in Kate festivals and ceremonies, symbolizing harmony and community vitality.",
            "related_entity_ids": ["trong-paranung"],
            "tags": ["trống paranưng", "chăm", "katê", "nhạc cụ"],
        },
        {
            "id": "faq-dong-ho",
            "category": "Nghệ thuật dân gian",
            "question_vi": "Tranh dân gian Đông Hồ được in trên giấy gì và dùng màu gì?",
            "question_en": "What paper and pigments are used in Đông Hồ paintings?",
            "answer_vi": "Tranh in khắc ván gỗ nhiều bản trên giấy dó quét điệp (vỏ điệp giã trộn hồ nếp tạo ánh xà cừ); màu sắc lấy hoàn toàn từ thiên nhiên như tro lá tre (đen), sỏi son (đỏ), hoa hòe (vàng), rỉ đồng (xanh).",
            "answer_en": "Woodblock-printed onto dó paper coated with crushed sea-shell powder, using natural pigments from burnt bamboo leaves, vermilion earth, pagoda-tree flowers, and indigo.",
            "related_entity_ids": ["tranh-dong-ho"],
            "tags": ["tranh đông hồ", "giấy điệp", "khắc gỗ"],
        },
        {
            "id": "faq-brau",
            "category": "Bộ sưu tập hiện vật",
            "question_vi": "Hiện vật nào đại diện cho dân tộc Brâu (một trong những dân tộc ít người nhất Việt Nam)?",
            "question_en": "Which artifact represents the Brâu ethnic group?",
            "answer_vi": "Là chiếc Tẩu thuốc bằng gốc gỗ và thân trúc chạm khắc thủ công của người Brâu tại Kon Tum — vật dụng gắn bó trong sinh hoạt hằng ngày và giao tiếp cộng đồng.",
            "answer_en": "A hand-carved wood and bamboo smoking pipe of the Brâu community in Kon Tum.",
            "related_entity_ids": ["tau-thuoc-brau"],
            "tags": ["brâu", "tẩu thuốc", "kon tum"],
        },
        {
            "id": "faq-bru-gio-thoc",
            "category": "Bộ sưu tập hiện vật",
            "question_vi": "Tại sao người Bru – Vân Kiều lại hun khói giỏ đựng thóc giống?",
            "question_en": "Why do the Bru – Vân Kiều smoke their seed baskets?",
            "answer_vi": "Giỏ đan kín đáy vuông đặt trên gác bếp để lớp bồ hóng và khói bám phủ bên ngoài giúp chống ẩm mốc và xua đuổi mọt sâu, giữ hạt thóc giống nguyên vẹn qua mùa mưa.",
            "answer_en": "Placing woven baskets over kitchen hearths coats the bamboo in smoke and soot, waterproofing the weave and repelling pests during rainy seasons.",
            "related_entity_ids": ["gio-thoc-bru-van-kieu"],
            "tags": ["bru vân kiều", "giỏ thóc", "hun khói"],
        },
        {
            "id": "faq-photo-lookup",
            "category": "Dịch vụ tra cứu ảnh",
            "question_vi": "Làm sao để tra cứu nhanh một hiện vật bằng hình ảnh khi đang tham quan?",
            "question_en": "How can visitors look up an artifact using a photo?",
            "answer_vi": "Quý khách vào trang Tra cứu Cổ vật (#/tra-cuu-co-vat) hoặc bấm biểu tượng đính kèm ảnh ngay trong khung Hỗ trợ khách tham quan để tải ảnh chụp lên. Hệ thống đối chiếu với 246 nhóm hiện vật; nếu kết quả ở mức tương đồng (>50% – <95%), hệ thống sẽ tự động gợi ý các hiện vật gần giống nhất kèm đường dẫn đến trang sưu tầm.",
            "answer_en": "Open the Artifact Lookup page (#/tra-cuu-co-vat) or attach a photo directly in the visitor support chat to match against 246 museum classes, with similar artifact suggestions and collection links when confidence is moderate.",
            "related_entity_ids": ["vme-museum"],
            "tags": ["tra cứu ảnh", "đề xuất tương tự", "bộ sưu tập"],
        },
    ]


def build_itineraries() -> List[Dict[str, Any]]:
    return [
        {
            "id": "quick-60m",
            "title": "Tham quan Nhanh (60 phút)",
            "duration_minutes": 60,
            "audience": "Du khách có quỹ thời gian ngắn",
            "stops": [
                {"order": 1, "space_id": "trong-dong", "minutes": 35, "focus": "Tầng 1–2 Tòa Trống Đồng: Sách lá buông Khơ-me, Trống Paranưng Chăm, Lịch Đoi Mường."},
                {"order": 2, "space_id": "vuon-kien-truc", "minutes": 25, "focus": "Dạo bộ Vườn Kiến trúc: Nhà rông Ba-na, Nhà sàn dài Ê-đê, Nhà ngói Việt."},
            ],
            "featured_artifact_ids": ["sach-la-buong", "trong-paranung", "lich-doi-muong", "gui-so-tieng-ede"],
        },
        {
            "id": "standard-120m",
            "title": "Hành trình Tiêu chuẩn 3 Phân khu (120 phút)",
            "duration_minutes": 120,
            "audience": "Du khách cá nhân & nhóm bạn lần đầu đến Bảo tàng",
            "stops": [
                {"order": 1, "space_id": "trong-dong", "minutes": 50, "focus": "12 không gian 54 dân tộc theo 5 ngữ hệ; xem bộ trang phục Dao Đỏ, Hmông Hoa và đan lát Cơ-tu."},
                {"order": 2, "space_id": "vuon-kien-truc", "minutes": 40, "focus": "Tham quan đủ 10 ngôi nhà dân gian và nhà mồ Tây Nguyên."},
                {"order": 3, "space_id": "canh-dieu", "minutes": 30, "focus": "Tòa Cánh Diều: Văn hóa Đông Nam Á, tranh kính Indonesia và bộ sưu tập gốm sứ châu Á."},
            ],
            "featured_artifact_ids": ["ao-dai-dao-do", "vay-hmong-hoa", "bu-nhin-bana", "tranh-dong-ho"],
        },
        {
            "id": "family-weekend",
            "title": "Cuối tuần Gia đình & Múa rối nước (150 phút)",
            "duration_minutes": 150,
            "audience": "Gia đình có trẻ nhỏ tham quan Thứ Bảy / Chủ nhật",
            "stops": [
                {"order": 1, "space_id": "vuon-kien-truc", "minutes": 60, "focus": "Xem múa rối nước dân gian tại thủy đình trước Nhà Việt, thăm nhà rông và cối giã gạo nước."},
                {"order": 2, "space_id": "trong-dong", "minutes": 50, "focus": "Trẻ em khám phá Tranh Đông Hồ, Bù nhìn hình vượn Ba-na và Mũ bé gái Dao Đỏ."},
                {"order": 3, "space_id": "canh-dieu", "minutes": 40, "focus": "Không gian diều truyền thống châu Á và nghệ thuật rối dây Myanmar."},
            ],
            "featured_artifact_ids": ["tranh-dong-ho", "bu-nhin-bana", "mu-be-gai-dao-do"],
        },
        {
            "id": "central-highlands-craft",
            "title": "Chuyên đề Văn hóa Trường Sơn – Tây Nguyên & Thủ công (90 phút)",
            "duration_minutes": 90,
            "audience": "Khách yêu thích nghề thủ công mây tre, dệt thổ cẩm & Tây Nguyên",
            "stops": [
                {"order": 1, "space_id": "trong-dong", "minutes": 50, "focus": "Không gian Môn – Khơ-me Trường Sơn – Tây Nguyên & Nam Đảo (Gùi Ê-đê, Gùi 3 ngăn Gié-Triêng, Váy Gié-Triêng, Đồ đan lát Cơ-tu, Tẩu Brâu)."},
                {"order": 2, "space_id": "vuon-kien-truc", "minutes": 40, "focus": "Nhà rông Ba-na, Nhà sàn dài Ê-đê, Nhà mồ Gia-rai và Cơ-tu."},
            ],
            "featured_artifact_ids": [
                "gui-so-tieng-ede",
                "gui-ba-ngan-gie-trieng",
                "vay-gie-trieng",
                "do-bat-ca-co-tu",
                "goi-co-tu",
                "ong-dung-ten-co-tu",
                "gio-thoc-bru-van-kieu",
                "tau-thuoc-brau",
            ],
        },
    ]


def build_all() -> None:
    vme_kb = clean_recursive(json.loads(VME_KB_PATH.read_text(encoding="utf-8")))
    ml_meta = clean_recursive(json.loads(ML_META_PATH.read_text(encoding="utf-8")))
    class_map = json.loads(CLASS_MAP_246_PATH.read_text(encoding="utf-8"))

    class_to_idx: Dict[str, int] = class_map["class_to_idx"]
    vme_classes_trained = set(class_map.get("vme_class_ids", []))

    raw_artifacts: List[Dict[str, Any]] = vme_kb["artifacts"]
    raw_spaces: List[Dict[str, Any]] = vme_kb["exhibition_spaces"]
    raw_families: List[Dict[str, Any]] = vme_kb["language_families"]

    # Enrich 17 artifacts
    enriched_artifacts: List[Dict[str, Any]] = []
    artifacts_by_space: Dict[str, List[str]] = {s["id"]: [] for s in raw_spaces}
    artifacts_by_family: Dict[str, List[str]] = {f["id"]: [] for f in raw_families}
    stt_alias_index: Dict[str, str] = {}

    for art in raw_artifacts:
        aid = art["id"]
        vis_cand = ARTIFACT_TO_VISION_CLASS.get(aid)
        vis_id: Optional[str] = vis_cand if vis_cand in vme_classes_trained else None
        vis_idx: Optional[int] = class_to_idx.get(vis_id) if vis_id else None
        space_id = resolve_space_id(art.get("location", ""))
        family_id = resolve_language_family_id(art.get("languageFamily", ""))

        artifacts_by_space.setdefault(space_id, []).append(aid)
        artifacts_by_family.setdefault(family_id, []).append(aid)

        aliases = ARTIFACT_STT_ALIASES.get(aid, [norm_vi(art["name"])])
        for al in aliases:
            stt_alias_index[norm_vi(al)] = aid

        ml_lang = ARTIFACT_MULTILINGUAL.get(aid, {})
        enriched_artifacts.append(
            {
                "id": aid,
                "catalog_code": art["catalogCode"],
                "name": art["name"],
                "ethnic_group": art["ethnicGroup"],
                "language_family": art["languageFamily"],
                "language_family_id": family_id,
                "category": art["category"],
                "space_id": space_id,
                "location": art["location"],
                "material": art["material"],
                "era_or_year": art["eraOrYear"],
                "short_note": art["shortNote"],
                "description": art["description"],
                "cultural_meaning": art["culturalMeaning"],
                "full_content": art.get("fullContent", []),
                "summary_en": ml_lang.get("summary_en", ""),
                "summary_fr": ml_lang.get("summary_fr", ""),
                "keywords_vi": [
                    art["name"],
                    art["ethnicGroup"],
                    art["category"],
                    art["catalogCode"],
                ],
                "keywords_en": ml_lang.get("keywords_en", []),
                "keywords_fr": ml_lang.get("keywords_fr", []),
                "stt_aliases": aliases,
                "image": art["image"],
                "gallery_images": art.get("galleryImages", [art["image"]]),
                "image_caption": art.get("imageCaption", ""),
                "author_credit": art.get("authorCredit", ""),
                "source_url": art["sourceUrl"],
                "detail_route": f"#/hien-vat/{aid}",
                "vision_class_id": vis_id,
                "vision_class_index": vis_idx,
            }
        )

    # Enrich 3 exhibition spaces
    enriched_spaces: List[Dict[str, Any]] = []
    for sp in raw_spaces:
        sid = sp["id"]
        enriched_spaces.append(
            {
                "id": sid,
                "code": sp["code"],
                "name": sp["name"],
                "subtitle": sp["subtitle"],
                "area_label": sp["areaLabel"],
                "summary": sp["summary"],
                "image": sp["image"],
                "image_alt": sp["imageAlt"],
                "highlights": sp["highlights"],
                "zones_title": sp["zonesTitle"],
                "zones": sp["zones"],
                "linked_artifact_ids": artifacts_by_space.get(sid, []),
                "route": "#/trung-bay",
            }
        )

    # Enrich 5 language families
    enriched_families: List[Dict[str, Any]] = []
    for fam in raw_families:
        fid = fam["id"]
        enriched_families.append(
            {
                "id": fid,
                "name": fam["name"],
                "groups": fam["groups"],
                "representative_peoples": fam["representativePeoples"],
                "distribution": fam["distribution"],
                "cultural_trait": fam["culturalTrait"],
                "linked_artifact_ids": artifacts_by_family.get(fid, []),
                "route": "#/trung-bay",
            }
        )

    # Ceramic/metal 230 superclasses from class_mapping_246.json + metadata
    templates = ml_meta.get("original_230_superclass_templates", {})
    superclasses: List[Dict[str, Any]] = []
    total_orig_classes = 0
    for sc_id, tpl in templates.items():
        matched_ids = sorted(
            cid for cid in class_to_idx.keys() if cid.startswith(f"{sc_id}_")
        )
        total_orig_classes += len(matched_ids)
        superclasses.append(
            {
                "id": sc_id,
                "category_label": tpl.get("categoryLabel", sc_id),
                "cultural_area": tpl.get("culturalArea", ""),
                "material": tpl.get("material", ""),
                "description_template": tpl.get("descriptionTemplate", ""),
                "cultural_meaning": tpl.get("culturalMeaning", ""),
                "vision_class_count": len(matched_ids),
                "vision_class_ids": matched_ids,
                "detail_route": "#/suu-tap",
            }
        )

    core_faqs = build_faqs()
    custom_faqs: List[Dict[str, Any]] = []
    if CUSTOM_FAQS_PATH.exists():
        custom_faqs = clean_recursive(json.loads(CUSTOM_FAQS_PATH.read_text(encoding="utf-8")))

    website_guide_data: Dict[str, Any] = {"metadata": {}, "features": [], "faqs": []}
    if WEBSITE_GUIDE_PATH.exists():
        website_guide_data = clean_recursive(
            json.loads(WEBSITE_GUIDE_PATH.read_text(encoding="utf-8"))
        )
    website_features: List[Dict[str, Any]] = website_guide_data.get("features", [])
    website_guide_faqs: List[Dict[str, Any]] = website_guide_data.get("faqs", [])

    faq_by_id: Dict[str, Dict[str, Any]] = {}
    for fq in core_faqs + custom_faqs + website_guide_faqs:
        faq_by_id[fq["id"]] = fq
    faqs = list(faq_by_id.values())
    itineraries = build_itineraries()

    # Build Knowledge Graph
    nodes: List[Dict[str, Any]] = []
    node_ids: set[str] = set()
    edges: List[Dict[str, Any]] = []
    edge_counter = 1

    def add_node(nid: str, ntype: str, label: str, **attrs: Any) -> None:
        if nid in node_ids:
            return
        node_ids.add(nid)
        nodes.append({"id": nid, "type": ntype, "label": label, **attrs})

    def add_edge(src: str, rel: str, tgt: str, fact: str) -> None:
        nonlocal edge_counter
        if src not in node_ids or tgt not in node_ids:
            raise ValueError(f"Broken edge reference: {src} -[{rel}]-> {tgt}")
        edges.append(
            {
                "id": f"edge-{edge_counter:03d}",
                "source": src,
                "relation": rel,
                "target": tgt,
                "fact": fact,
            }
        )
        edge_counter += 1

    add_node(
        "vme-museum",
        "Museum",
        vme_kb["vme_info"]["brand"],
        address=vme_kb["vme_info"]["address"],
        hours=vme_kb["vme_info"]["hours"],
    )
    add_node(
        "act-water-puppetry",
        "Activity",
        "Múa rối nước dân gian cuối tuần",
        schedule="Thứ Bảy & Chủ nhật",
    )

    for sp in enriched_spaces:
        add_node(sp["id"], "ExhibitionSpace", sp["name"], subtitle=sp["subtitle"])
        add_edge("vme-museum", "HAS_SPACE", sp["id"], f"{vme_kb['vme_info']['brand']} có phân khu {sp['name']} ({sp['subtitle']}).")

    add_edge(
        "act-water-puppetry",
        "HOSTED_AT",
        "vuon-kien-truc",
        "Biểu diễn múa rối nước dân gian diễn ra vào Thứ Bảy & Chủ nhật trước Nhà Việt trong Vườn Kiến trúc.",
    )

    for fam in enriched_families:
        add_node(fam["id"], "LanguageFamily", fam["name"], groups=fam["groups"])
        add_edge("vme-museum", "ORGANIZES_BY", fam["id"], f"Trưng bày 54 dân tộc Việt Nam theo cấu trúc {fam['name']} ({fam['groups']}).")

    for art in enriched_artifacts:
        eth_id = f"eth-{slugify(art['ethnic_group'])}"
        cat_id = f"cat-{slugify(art['category'])}"
        add_node(art["id"], "Artifact", art["name"], catalog_code=art["catalog_code"], vision_class_id=art["vision_class_id"])
        add_node(eth_id, "EthnicGroup", art["ethnic_group"])
        add_node(cat_id, "Category", art["category"])

        add_edge(art["id"], "BELONGS_TO_ETHNIC", eth_id, f"{art['name']} là hiện vật văn hóa của dân tộc {art['ethnic_group']}.")
        add_edge(eth_id, "ETHNIC_IN_LANGUAGE_FAMILY", art["language_family_id"], f"Dân tộc {art['ethnic_group']} thuộc {art['language_family']}.")
        add_edge(art["id"], "DISPLAYED_IN", art["space_id"], f"{art['name']} được trưng bày tại {art['location']}.")
        add_edge(art["id"], "HAS_CATEGORY", cat_id, f"{art['name']} thuộc nhóm chuyên mục {art['category']}.")

    # Domain craft similarity links
    craft_pairs = [
        ("gui-so-tieng-ede", "gui-ba-ngan-gie-trieng", "Đều là gùi đan mây tre truyền thống của cư dân Trường Sơn – Tây Nguyên."),
        ("gui-ba-ngan-gie-trieng", "gio-thoc-bru-van-kieu", "Đều áp dụng kỹ thuật đan kín nan tre và hun khói bếp chống ẩm mọt."),
        ("vay-hmong-hoa", "vay-gie-trieng", "Đều là trang phục váy nữ truyền thống dệt thủ công với hoa văn hình học đặc sắc."),
        ("ao-dai-dao-do", "mu-be-gai-dao-do", "Cùng thuộc bộ sưu tập trang phục truyền thống của người Dao Đỏ."),
        ("do-bat-ca-co-tu", "goi-co-tu", "Cùng do nghệ nhân đan lát người Cơ-tu chế tác từ mây tre rừng."),
        ("ong-dung-ten-co-tu", "goi-co-tu", "Cùng nằm trong bộ sưu tập đan lát mây tre của người Cơ-tu."),
    ]
    for a1, a2, reason in craft_pairs:
        add_edge(a1, "SIMILAR_CRAFT_TO", a2, reason)

    for sc in superclasses:
        add_node(sc["id"], "Superclass", sc["category_label"], vision_class_count=sc["vision_class_count"])
        add_edge(sc["id"], "DISPLAYED_IN", "canh-dieu", f"Nhóm {sc['category_label']} ({sc['vision_class_count']} mẫu số hóa) liên kết trưng bày với Tòa Cánh Diều / Kho sưu tập.")

    # Build RAG Chunks (with balanced <=780-char splitting and VI/EN/FR multilingual coverage)
    rag_chunks: List[Dict[str, Any]] = []
    chunk_lang_counts: Dict[str, int] = {"VI": 0, "EN": 0, "FR": 0}

    def add_chunk(cid: str, text: str, **meta: Any) -> None:
        cleaned_txt = clean_str(text)
        rag_chunks.append({"id": cid, "text": cleaned_txt, "metadata": meta})
        lang = str(meta.get("language", "VI")).upper()
        chunk_lang_counts[lang] = chunk_lang_counts.get(lang, 0) + 1

    def add_split_chunks(base_cid: str, prefix: str, body: str, **meta: Any) -> None:
        parts = split_text_by_sentences(prefix, body, max_len=MAX_CHUNK_CHARS)
        for idx, part in enumerate(parts, start=1):
            cid = base_cid if idx == 1 else f"{base_cid}-part{idx}"
            add_chunk(cid, part, **meta)

    vme = vme_kb["vme_info"]
    add_split_chunks(
        "chunk-museum-overview-vi",
        f"[{vme['brand']}]",
        f"Địa chỉ: {vme['address']}. Giờ mở cửa: {vme['hours']} ({vme['closedNote']}). "
        f"Điện thoại: {vme['phone']}, Email: {vme['email']}. Bảo tàng giới thiệu 54 dân tộc Việt Nam theo 5 ngữ hệ, 8 nhóm ngôn ngữ, hơn 15.000 hiện vật và 10 công trình Vườn Kiến trúc.",
        doc_type="museum_overview",
        entity_id="vme-museum",
        title=vme["brand"],
        detail_route="#/",
        language="VI",
    )
    add_split_chunks(
        "chunk-museum-overview-en",
        "[Vietnam Museum of Ethnology]",
        f"Located at Nguyen Van Huyen Street, Nghia Do, Hanoi. Open {vme['hours']} (closed Mondays and Lunar New Year). "
        f"Phone: {vme['phone']}, Email: {vme['email']}. Showcases 54 ethnic groups across 5 language families, 15,000+ artifacts, and 10 traditional folk houses.",
        doc_type="museum_overview",
        entity_id="vme-museum",
        title="Vietnam Museum of Ethnology",
        detail_route="#/",
        language="EN",
    )
    add_split_chunks(
        "chunk-museum-overview-fr",
        "[Musée d'Ethnographie du Vietnam]",
        f"Situé rue Nguyen Van Huyen, Nghia Do, Hanoï. Ouvert de 08h30 à 17h30 (fermé le lundi et le Têt). "
        f"Téléphone : {vme['phone']}, Email : {vme['email']}. Présente les 54 ethnies du Vietnam selon 5 familles linguistiques et 10 maisons traditionnelles en plein air.",
        doc_type="museum_overview",
        entity_id="vme-museum",
        title="Musée d'Ethnographie du Vietnam",
        detail_route="#/",
        language="FR",
    )

    ticket_text = "; ".join(f"{t['label']}: {t['price']} ({t['note']})" for t in vme_kb["ticket_tiers"])
    add_split_chunks(
        "chunk-ticketing-rules-vi",
        "[Biểu giá vé & Nội quy]",
        f"{ticket_text}. Phí thuyết minh viên theo đoàn (tối đa 30 người): 200.000 ₫ (Tiếng Việt), 300.000 ₫ (Ngoại ngữ). "
        "Nội quy: " + "; ".join(vme_kb["conservation_rules"]),
        doc_type="ticketing_and_rules",
        entity_id="vme-museum",
        title="Biểu giá vé & Nội quy tham quan",
        detail_route="#/dat-ve",
        language="VI",
    )
    add_split_chunks(
        "chunk-ticketing-rules-en",
        "[Admission & Visitor Rules]",
        "Tickets: Adult 40,000 VND; Student 20,000 VND; Pupil 10,000 VND; 50% discount 20,000 VND; Free for children under 6, ICOM cardholders, and journalists. "
        "Group tour guide (max 30 guests): 200,000 VND (Vietnamese) or 300,000 VND (foreign language). Rules: no touching artifacts, no flash photography, no food indoors.",
        doc_type="ticketing_and_rules",
        entity_id="vme-museum",
        title="Admission & Visitor Rules",
        detail_route="#/dat-ve",
        language="EN",
    )
    add_split_chunks(
        "chunk-ticketing-rules-fr",
        "[Tarifs & Règlement]",
        "Billets : Adulte 40 000 VND, Étudiant 20 000 VND, Élève 10 000 VND, tarif réduit 50 % à 20 000 VND, gratuit pour les moins de 6 ans. "
        "Guide de groupe (30 pers. max) : 200 000 VND (vietnamien) / 300 000 VND (langue étrangère). Ne pas toucher les objets ni utiliser le flash.",
        doc_type="ticketing_and_rules",
        entity_id="vme-museum",
        title="Tarifs & Règlement",
        detail_route="#/dat-ve",
        language="FR",
    )

    space_en_fr = {
        "trong-dong": (
            "Bronze Drum Building (2 floors, 12 sequential galleries): showcases the material life, customs, and arts of all 54 ethnic groups of Vietnam organized by 5 language families in Vietnamese, English, and French.",
            "Bâtiment Tambour de Bronze (2 niveaux, 12 espaces) : présente la vie quotidienne, les costumes et les traditions des 54 ethnies du Vietnam selon 5 familles linguistiques.",
        ),
        "canh-dieu": (
            "Kite Building (Southeast Asia & World Cultures): over 300 sqm featuring 11 Southeast Asian countries, Indonesian reverse-glass paintings, 560 Asian artifacts donated by Prof. Kaneko Kazushige, and global art.",
            "Bâtiment Cerf-Volant (Asie du Sud-Est & Monde) : plus de 300 m² consacrés aux 11 pays d'Asie du Sud-Est, aux peintures sur verre indonésiennes et aux collections d'Asie.",
        ),
        "vuon-kien-truc": (
            "Outdoor Architecture Garden: showcases 10 original traditional houses (Ba-na communal house, Ê-đê longhouse, Tày stilt house, Viet tiled house, rammed-earth houses) plus weekend folk water puppetry.",
            "Jardin architectural en plein air : rassemble 10 maisons traditionnelles authentiques (maison commune ba-na, longue maison ê-đê, maison viet...) et des spectacles de marionnettes sur l'eau le week-end.",
        ),
    }

    for sp in enriched_spaces:
        add_split_chunks(
            f"chunk-space-{sp['id']}",
            f"[{sp['name']} — {sp['subtitle']}]",
            f"({sp['area_label']}). {sp['summary']} Điểm nổi bật: "
            + " | ".join(sp["highlights"])
            + ". Khu vực gồm: "
            + ", ".join(sp["zones"]),
            doc_type="exhibition_space",
            entity_id=sp["id"],
            title=sp["name"],
            detail_route=sp["route"],
            language="VI",
        )
        en_sp, fr_sp = space_en_fr.get(sp["id"], ("", ""))
        if en_sp:
            add_split_chunks(
                f"chunk-space-{sp['id']}-en",
                f"[{sp['name']}]",
                en_sp,
                doc_type="exhibition_space",
                entity_id=sp["id"],
                title=sp["name"],
                detail_route=sp["route"],
                language="EN",
            )
        if fr_sp:
            add_split_chunks(
                f"chunk-space-{sp['id']}-fr",
                f"[{sp['name']}]",
                fr_sp,
                doc_type="exhibition_space",
                entity_id=sp["id"],
                title=sp["name"],
                detail_route=sp["route"],
                language="FR",
            )

    family_en_fr = {
        "nam-a": (
            "Austroasiatic language family (Việt-Mường & Môn-Khơ-me): includes Việt (Kinh), Mường, Khơ-me, Ba-na, Cơ-tu, Bru–Vân Kiều, Gié-Triêng, and Brâu.",
            "Famille austroasiatique (Việt-Mường & Môn-Khmer) : comprend les Việt, Mường, Khmers, Ba-na, Cơ-tu, Bru–Vân Kiều, Gié-Triêng et Brâu.",
        ),
        "thai-kadai": (
            "Tai-Kadai language family: includes Tày, Thái, Nùng, Giáy, Lào, Lự, Bố Y, La Chí, La Ha, Cờ Lao, and Pu Péo living in northern valleys.",
            "Famille taï-kadaï : regroupe les Tày, Thái, Nùng, Giáy, Lào, Lự et communautés des vallées du Nord.",
        ),
        "hmong-dao": (
            "Hmong-Dao language family: includes Hmông, Dao, and Pà Thẻn communities in the northern highlands known for hemp batik and silverwork.",
            "Famille hmong-dao : rassemble les Hmông, Dao et Pà Thẻn des hautes montagnes du Nord, célèbres pour le batik à la cire et la broderie.",
        ),
        "han-tang": (
            "Sino-Tibetan language family: includes Hoa, Ngái, Sán Dìu, Hà Nhì, Lô Lô, La Hủ, Phù Lá, Si La, and Cống.",
            "Famille sino-tibétaine : inclut les Hoa, Hà Nhì, Lô Lô, La Hủ, Phù Lá, Si La et Cống.",
        ),
        "nam-dao": (
            "Austronesian language family: matrilineal communities including Chăm, Ê-đê, Gia-rai, Ra-glai, and Chu-ru across South-Central Vietnam and the Central Highlands.",
            "Famille austronésienne : communautés matrilinéaires Chăm, Ê-đê, Gia-rai, Ra-glai et Chu-ru du Centre et des Hauts Plateaux.",
        ),
    }

    for fam in enriched_families:
        add_split_chunks(
            f"chunk-family-{fam['id']}",
            f"[{fam['name']} — {fam['groups']}]",
            f"Các dân tộc tiêu biểu: {fam['representative_peoples']}. Phân bố: {fam['distribution']}. Đặc trưng văn hóa: {fam['cultural_trait']}",
            doc_type="language_family",
            entity_id=fam["id"],
            title=fam["name"],
            language_family=fam["name"],
            detail_route=fam["route"],
            language="VI",
        )
        en_f, fr_f = family_en_fr.get(fam["id"], ("", ""))
        if en_f:
            add_chunk(
                f"chunk-family-{fam['id']}-en",
                f"[{fam['name']}] {en_f}",
                doc_type="language_family",
                entity_id=fam["id"],
                title=fam["name"],
                language_family=fam["name"],
                detail_route=fam["route"],
                language="EN",
            )
        if fr_f:
            add_chunk(
                f"chunk-family-{fam['id']}-fr",
                f"[{fam['name']}] {fr_f}",
                doc_type="language_family",
                entity_id=fam["id"],
                title=fam["name"],
                language_family=fam["name"],
                detail_route=fam["route"],
                language="FR",
            )

    for art in enriched_artifacts:
        summary_body = (
            f"Dân tộc {art['ethnic_group']} ({art['language_family']}), nhóm {art['category']}. "
            f"Vị trí trưng bày: {art['location']}. Chất liệu: {art['material']}. Thời kỳ/danh hiệu: {art['era_or_year']}. "
            f"Mô tả: {art['description']} Ý nghĩa văn hóa: {art['cultural_meaning']}"
        )
        add_split_chunks(
            f"chunk-artifact-summary-{art['id']}",
            f"[{art['name']} · {art['catalog_code']}]",
            summary_body,
            doc_type="artifact_summary",
            entity_id=art["id"],
            title=art["name"],
            ethnic_group=art["ethnic_group"],
            language_family=art["language_family"],
            vision_class_id=art["vision_class_id"],
            detail_route=art["detail_route"],
            source_url=art["source_url"],
            language="VI",
        )

        merged_paras = normalize_paragraphs_for_rag(art["full_content"], min_len=MIN_PARAGRAPH_CHARS)
        for p_idx, para in enumerate(merged_paras, start=1):
            add_split_chunks(
                f"chunk-artifact-para-{art['id']}-{p_idx:02d}",
                f"[{art['name']} — Dân tộc {art['ethnic_group']}]",
                para,
                doc_type="artifact_article",
                entity_id=art["id"],
                title=art["name"],
                paragraph_index=p_idx,
                ethnic_group=art["ethnic_group"],
                language_family=art["language_family"],
                vision_class_id=art["vision_class_id"],
                detail_route=art["detail_route"],
                source_url=art["source_url"],
                language="VI",
            )

        if art["summary_en"]:
            add_split_chunks(
                f"chunk-artifact-summary-{art['id']}-en",
                f"[{art['name']} ({art['catalog_code']}) — {art['ethnic_group']}]",
                f"{art['summary_en']} Location: {art['location']}.",
                doc_type="artifact_summary",
                entity_id=art["id"],
                title=art["name"],
                ethnic_group=art["ethnic_group"],
                language_family=art["language_family"],
                vision_class_id=art["vision_class_id"],
                detail_route=art["detail_route"],
                source_url=art["source_url"],
                language="EN",
            )
        if art["summary_fr"]:
            add_split_chunks(
                f"chunk-artifact-summary-{art['id']}-fr",
                f"[{art['name']} ({art['catalog_code']}) — {art['ethnic_group']}]",
                f"{art['summary_fr']} Lieu d'exposition : {art['location']}.",
                doc_type="artifact_summary",
                entity_id=art["id"],
                title=art["name"],
                ethnic_group=art["ethnic_group"],
                language_family=art["language_family"],
                vision_class_id=art["vision_class_id"],
                detail_route=art["detail_route"],
                source_url=art["source_url"],
                language="FR",
            )

    for sc in superclasses:
        add_split_chunks(
            f"chunk-superclass-{sc['id']}",
            f"[Nhóm cổ vật {sc['category_label']}]",
            f"Số lớp nhận diện: {sc['vision_class_count']}. Không gian liên kết: {sc['cultural_area']}. Chất liệu: {sc['material']}. Ý nghĩa: {sc['cultural_meaning']}",
            doc_type="ceramic_metal_superclass",
            entity_id=sc["id"],
            title=sc["category_label"],
            detail_route="#/suu-tap",
            language="VI",
        )

    for fq in faqs:
        add_split_chunks(
            f"chunk-faq-{fq['id']}-vi",
            "[Hỏi đáp Bảo tàng]",
            f"Hỏi: {fq['question_vi']} Đáp: {fq['answer_vi']}",
            doc_type="faq",
            entity_id=fq["id"],
            title=fq["question_vi"],
            category=fq["category"],
            related_entity_ids=fq["related_entity_ids"],
            language="VI",
        )
        if fq.get("question_en") and fq.get("answer_en"):
            add_split_chunks(
                f"chunk-faq-{fq['id']}-en",
                "[Museum FAQ]",
                f"Q: {fq['question_en']} A: {fq['answer_en']}",
                doc_type="faq",
                entity_id=fq["id"],
                title=fq["question_en"],
                category=fq["category"],
                related_entity_ids=fq["related_entity_ids"],
                language="EN",
            )
        if fq.get("question_fr") and fq.get("answer_fr"):
            add_split_chunks(
                f"chunk-faq-{fq['id']}-fr",
                "[FAQ Musée]",
                f"Q : {fq['question_fr']} R : {fq['answer_fr']}",
                doc_type="faq",
                entity_id=fq["id"],
                title=fq["question_fr"],
                category=fq["category"],
                related_entity_ids=fq["related_entity_ids"],
                language="FR",
            )

    for it in itineraries:
        stops_txt = " ".join(f"Chặng {s['order']} ({s['minutes']} phút): {s['focus']}" for s in it["stops"])
        add_split_chunks(
            f"chunk-itinerary-{it['id']}",
            f"[Lộ trình {it['title']}]",
            f"({it['duration_minutes']} phút, dành cho {it['audience']}): {stops_txt}",
            doc_type="itinerary",
            entity_id=it["id"],
            title=it["title"],
            featured_artifact_ids=it["featured_artifact_ids"],
            language="VI",
        )

    for wf in website_features:
        steps_txt = " ".join(f"Bước {idx + 1}: {st}" for idx, st in enumerate(wf.get("steps", [])))
        add_split_chunks(
            f"chunk-web-{wf['id']}",
            f"[Hướng dẫn Website — {wf['name']} ({wf.get('route', '')})]",
            f"Mục đích: {wf.get('purpose', '')} Cách dùng: {steps_txt} Mẹo: {wf.get('tips', '')}",
            doc_type="website_feature",
            entity_id=wf["id"],
            title=wf["name"],
            category="Hướng dẫn sử dụng Website",
            detail_route=wf.get("route", "#/"),
            language="VI",
        )

    kb_master = {
        "metadata": {
            "version": "2.2.0",
            "title": "SmartMuseum Knowledge Base — Bảo tàng Dân tộc học Việt Nam",
            "source": "vme.org.vn + custom_faqs.json + website_guide_knowledge.json + SmartMuseum 246-class Vision Mapping",
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "counts": {
                "vme_artifacts": len(enriched_artifacts),
                "vme_artifacts_with_vision_class": sum(1 for a in enriched_artifacts if a["vision_class_id"]),
                "ceramic_metal_classes": total_orig_classes,
                "ceramic_metal_superclasses": len(superclasses),
                "total_vision_classes": len(class_to_idx),
                "exhibition_spaces": len(enriched_spaces),
                "language_families": len(enriched_families),
                "core_faqs": len(core_faqs),
                "custom_faqs": len(custom_faqs),
                "website_guide_faqs": len(website_guide_faqs),
                "website_features": len(website_features),
                "total_faqs": len(faqs),
                "itineraries": len(itineraries),
                "stt_aliases": len(stt_alias_index),
                "graph_nodes": len(nodes),
                "graph_edges": len(edges),
                "rag_chunks": len(rag_chunks),
                "rag_chunks_by_language": chunk_lang_counts,
            },
        },
        "museum_profile": {
            **vme_kb["vme_info"],
            "guide_service": {
                "max_visitors_per_guide": 30,
                "vietnamese_fee_vnd": 200000,
                "foreign_language_fee_vnd": 300000,
            },
            "weekend_activities": [
                {
                    "id": "act-water-puppetry",
                    "name": "Múa rối nước dân gian",
                    "schedule": "Thứ Bảy & Chủ nhật hằng tuần",
                    "location": "Thủy đình trước Nhà Việt — Vườn Kiến trúc",
                }
            ],
        },
        "ticketing_and_rules": {
            "ticket_tiers": vme_kb["ticket_tiers"],
            "booking_tiers": vme_kb["booking_tiers"],
            "conservation_rules": vme_kb["conservation_rules"],
        },
        "fallback_policy": FALLBACK_POLICY,
        "stt_alias_index": stt_alias_index,
        "exhibition_spaces": enriched_spaces,
        "language_families": enriched_families,
        "artifacts": enriched_artifacts,
        "ceramic_metal_superclasses": superclasses,
        "faqs": faqs,
        "website_guide": {
            "metadata": website_guide_data.get("metadata", {}),
            "features": website_features,
        },
        "itineraries": itineraries,
    }

    kg_payload = {
        "metadata": {
            "version": "2.0.0",
            "node_count": len(nodes),
            "edge_count": len(edges),
            "node_types": sorted({n["type"] for n in nodes}),
            "relation_types": sorted({e["relation"] for e in edges}),
        },
        "nodes": nodes,
        "edges": edges,
    }

    KB_DIR.mkdir(parents=True, exist_ok=True)
    OUT_KB_PATH.write_text(json.dumps(kb_master, indent=2, ensure_ascii=False), encoding="utf-8")
    OUT_KG_PATH.write_text(json.dumps(kg_payload, indent=2, ensure_ascii=False), encoding="utf-8")
    with OUT_RAG_PATH.open("w", encoding="utf-8") as fout:
        for ch in rag_chunks:
            fout.write(json.dumps(ch, ensure_ascii=False) + "\n")

    print(
        "BUILT KNOWLEDGE BASE:",
        json.dumps(kb_master["metadata"]["counts"], ensure_ascii=False),
    )


if __name__ == "__main__":
    build_all()
