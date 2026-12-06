from __future__ import annotations

import base64
import io
import json
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import onnxruntime as ort
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUTS_DIR = BASE_DIR / "ml" / "outputs_246"
MODEL_PATH = OUTPUTS_DIR / "model_246_int8.onnx"
MAPPING_PATH = OUTPUTS_DIR / "class_mapping_246.json"
METADATA_PATH = BASE_DIR / "ml" / "vme_artifacts_metadata.json"

IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)

# Maps fine-tuning folder IDs to Visitor Portal detail routes and local images.
VME_CLASS_TO_ARTIFACT: Dict[str, Tuple[str, str]] = {
    "vme_sach_la_buong_khome": ("sach-la-buong", "/images/vme-artifacts/sach-la-buong.jpg"),
    "vme_lich_doi_muong": ("lich-doi-muong", "/images/vme-artifacts/lich-doi-muong.jpg"),
    "vme_trong_paranung_cham": ("trong-paranung", "/images/vme-artifacts/trong-paranung.jpg"),
    "vme_tranh_dong_ho": ("tranh-dong-ho", "/images/vme-artifacts/tranh-dong-ho.jpg"),
    "vme_gui_co_nap_ede": ("gui-so-tieng-ede", "/images/vme-artifacts/gui-so-tieng-ede.jpg"),
    "vme_ao_dai_dao_do": ("ao-dai-dao-do", "/images/vme-artifacts/ao-dai-dao-do.jpg"),
    "vme_bu_nhin_bana": ("bu-nhin-bana", "/images/vme-artifacts/bu-nhin-bana.jpg"),
    "vme_vay_hmong_hoa": ("vay-hmong-hoa", "/images/vme-artifacts/vay-hmong-hoa.jpg"),
    "vme_do_bat_ca_co_tu": ("do-bat-ca-co-tu", "/images/vme-artifacts/do-bat-ca-co-tu.jpg"),
    "vme_goi_co_tu": ("goi-co-tu", "/images/vme-artifacts/goi-co-tu.jpg"),
    "vme_ong_dung_ten_co_tu": ("ong-dung-ten-co-tu", "/images/vme-artifacts/ong-dung-ten-co-tu.jpg"),
    "vme_vay_gie_trieng": ("vay-gie-trieng", "/images/vme-artifacts/vay-gie-trieng.jpg"),
    "vme_long_ga_pa_then": ("long-ga-pa-then", "/images/vme-artifacts/long-ga-pa-then.jpg"),
    "vme_gio_thoc_bru_van_kieu": ("gio-thoc-bru-van-kieu", "/images/vme-artifacts/gio-thoc-bru-van-kieu.jpg"),
    "vme_mu_be_gai_dao_do": ("mu-be-gai-dao-do", "/images/vme-artifacts/mu-be-gai-dao-do.jpg"),
    "vme_gui_ba_ngan_gie_trieng": ("gui-ba-ngan-gie-trieng", "/images/vme-artifacts/gui-ba-ngan-gie-trieng.jpg"),
    "vme_tau_thuoc_brau": ("tau-thuoc-brau", "/images/vme-artifacts/tau-thuoc-brau.jpg"),
}

SUPERCLASS_LABELS_VI: Dict[str, str] = {
    "ceramic_vases": "Bình gốm cổ",
    "ceramic_pots": "Chum / Nồi gốm cổ",
    "ceramic_bowls": "Bát gốm men cổ",
    "ceramic_cups": "Chén / Tách gốm cổ",
    "ceramic_plates": "Đĩa gốm cổ",
    "metal_cups": "Chén / Cốc kim loại cổ",
}

_LOCK = threading.Lock()
_SESSION: Optional[ort.InferenceSession] = None
_IDX_TO_CLASS: Dict[int, str] = {}
_METADATA: Dict[str, Any] = {}
_CLASS_META_CACHE: Dict[str, Dict[str, Any]] = {}


def _ensure_loaded() -> None:
    global _SESSION, _IDX_TO_CLASS, _METADATA
    if _SESSION is not None:
        return
    with _LOCK:
        if _SESSION is not None:
            return
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"ONNX model not found at {MODEL_PATH}")
        if not MAPPING_PATH.exists():
            raise FileNotFoundError(f"Class mapping not found at {MAPPING_PATH}")

        mapping_raw = json.loads(MAPPING_PATH.read_text(encoding="utf-8"))
        _IDX_TO_CLASS = {int(k): str(v) for k, v in mapping_raw["idx_to_class"].items()}
        if METADATA_PATH.exists():
            _METADATA = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        else:
            _METADATA = {}

        sess_opts = ort.SessionOptions()
        sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        _SESSION = ort.InferenceSession(
            str(MODEL_PATH),
            sess_options=sess_opts,
            providers=["CPUExecutionProvider"],
        )


def _resolve_superclass_prefix(class_id: str) -> str:
    for prefix in SUPERCLASS_LABELS_VI:
        if class_id.startswith(prefix):
            return prefix
    return "ceramic_vases"


def _get_class_metadata(class_id: str) -> Dict[str, Any]:
    cached = _CLASS_META_CACHE.get(class_id)
    if cached is not None:
        return cached

    vme_classes = _METADATA.get("vme_classes", {})
    if class_id in vme_classes or class_id in VME_CLASS_TO_ARTIFACT:
        meta = vme_classes.get(class_id, {})
        artifact_id, image_url = VME_CLASS_TO_ARTIFACT.get(class_id, (None, None))
        entry = {
            "class_id": class_id,
            "is_vme": True,
            "artifact_id": artifact_id,
            "detail_route": f"#/hien-vat/{artifact_id}" if artifact_id else "#/suu-tap",
            "display_name": meta.get("name") or class_id,
            "catalog_code": meta.get("catalogCode") or "",
            "ethnic_group": meta.get("ethnicGroup") or "",
            "language_family": meta.get("languageFamily") or "",
            "category": meta.get("category") or "Hiện vật Bảo tàng",
            "location": meta.get("location") or "Bảo tàng Dân tộc học Việt Nam",
            "material": meta.get("material") or "",
            "era_or_year": meta.get("eraOrYear") or "",
            "short_description": meta.get("description") or "",
            "cultural_meaning": meta.get("culturalMeaning") or "",
            "image_url": image_url,
            "reference_url": meta.get("referenceUrl") or "",
        }
    else:
        prefix = _resolve_superclass_prefix(class_id)
        templates = _METADATA.get("original_230_superclass_templates", {})
        tpl = templates.get(prefix, {})
        vi_prefix = SUPERCLASS_LABELS_VI.get(prefix, "Cổ vật trưng bày")
        short_code = class_id.split("_")[-1] if "_" in class_id else class_id
        entry = {
            "class_id": class_id,
            "is_vme": False,
            "artifact_id": None,
            "detail_route": "#/suu-tap",
            "display_name": f"{tpl.get('name') or tpl.get('title') or vi_prefix} ({short_code})",
            "catalog_code": class_id,
            "ethnic_group": tpl.get("ethnicGroup") or "Cổ vật gốm sứ & kim loại",
            "language_family": tpl.get("languageFamily") or "Bộ sưu tập gốm & kim loại",
            "category": tpl.get("category") or vi_prefix,
            "location": tpl.get("location") or "Kho sưu tập Bảo tàng",
            "material": tpl.get("material") or "Gốm sứ / Kim loại cổ",
            "era_or_year": tpl.get("eraOrYear") or "",
            "short_description": (
                tpl.get("description")
                or tpl.get("short_description")
                or f"Hiện vật thuộc nhóm {vi_prefix} trong bộ sưu tập lưu trữ của Bảo tàng."
            ),
            "cultural_meaning": tpl.get("culturalMeaning") or "",
            "image_url": None,
            "reference_url": "",
        }

    _CLASS_META_CACHE[class_id] = entry
    return entry


def _preprocess_image(raw_bytes: bytes) -> np.ndarray:
    with Image.open(io.BytesIO(raw_bytes)) as img:
        if img.mode == "RGBA":
            bg = Image.new("RGBA", img.size, (235, 235, 235, 255))
            bg.paste(img, mask=img.split()[3])
            rgb = bg.convert("RGB")
        else:
            rgb = img.convert("RGB")

        w, h = rgb.size
        min_side = min(w, h)
        if min_side != 256:
            scale = 256.0 / max(1, min_side)
            new_w = max(224, int(round(w * scale)))
            new_h = max(224, int(round(h * scale)))
            rgb = rgb.resize((new_w, new_h), Image.Resampling.BILINEAR)
        else:
            new_w, new_h = w, h

        left = max(0, (new_w - 224) // 2)
        top = max(0, (new_h - 224) // 2)
        cropped = rgb.crop((left, top, left + 224, top + 224))

        arr = np.asarray(cropped, dtype=np.float32) / 255.0
        chw = np.transpose(arr, (2, 0, 1))
        norm = (chw - IMAGENET_MEAN) / IMAGENET_STD
        return np.expand_dims(norm, axis=0).astype(np.float32)


def _softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - np.max(logits)
    exps = np.exp(shifted)
    return exps / np.sum(exps)


def decode_base64_image(image_base64: str) -> bytes:
    payload = image_base64.strip()
    if "," in payload and payload.startswith("data:"):
        payload = payload.split(",", 1)[1]
    return base64.b64decode(payload)


def get_vision_status() -> Dict[str, Any]:
    return {
        "model_ready": MODEL_PATH.exists() and MAPPING_PATH.exists(),
        "model_path": str(MODEL_PATH),
        "model_size_mb": round(MODEL_PATH.stat().st_size / (1024 * 1024), 2) if MODEL_PATH.exists() else 0.0,
        "num_classes": len(_IDX_TO_CLASS) if _IDX_TO_CLASS else 246,
        "onnx_loaded": _SESSION is not None,
    }


def classify_image_bytes(raw_bytes: bytes, top_k: int = 5) -> Dict[str, Any]:
    _ensure_loaded()
    assert _SESSION is not None

    x_input = _preprocess_image(raw_bytes)
    t0 = time.perf_counter()
    logits = _SESSION.run(["logits"], {"image": x_input})[0][0]
    inference_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    probs = _softmax(logits.astype(np.float64))
    k = max(1, min(top_k, len(probs)))
    top_indices = np.argsort(probs)[::-1][:k]

    top_predictions: List[Dict[str, Any]] = []
    for rank, cls_idx in enumerate(top_indices):
        cls_id = _IDX_TO_CLASS[int(cls_idx)]
        prob = float(probs[int(cls_idx)])
        item = dict(_get_class_metadata(cls_id))
        item.update(
            {
                "rank": rank + 1,
                "class_index": int(cls_idx),
                "confidence": round(prob, 6),
                "confidence_pct": round(prob * 100.0, 2),
            }
        )
        top_predictions.append(item)

    top1 = top_predictions[0]
    top1_conf = float(top1["confidence"])

    if top1_conf >= 0.95:
        confidence_tier = "high"
        tier_label = "Kết quả nhận diện"
        tier_message = (
            f"Hiện vật trùng khớp với {top1['display_name']} ({top1['confidence_pct']}%)."
        )
    elif top1_conf > 0.50:
        confidence_tier = "suggest_similar"
        tier_label = "Gợi ý hiện vật tương tự"
        tier_message = (
            f"Mức độ tương đồng đạt {top1['confidence_pct']}%. "
            "Mời quý khách tham khảo các hiện vật gần giống nhất kèm đường dẫn đến trang sưu tầm bên dưới."
        )
    else:
        confidence_tier = "low"
        tier_label = "Chưa nhận diện rõ"
        tier_message = (
            "Ảnh hiện tại chưa đủ rõ để xác định chính xác hiện vật. "
            "Quý khách vui lòng chụp lại gần hơn, căn giữa hiện vật và tránh ánh đèn phản chiếu từ tủ kính."
        )

    similar_suggestions: List[Dict[str, Any]] = []
    if confidence_tier == "suggest_similar":
        for pred in top_predictions:
            similar_suggestions.append(
                {
                    "class_id": pred["class_id"],
                    "artifact_id": pred["artifact_id"],
                    "detail_route": pred["detail_route"],
                    "collection_route": "#/suu-tap",
                    "display_name": pred["display_name"],
                    "ethnic_group": pred["ethnic_group"],
                    "category": pred["category"],
                    "image_url": pred["image_url"],
                    "confidence": pred["confidence"],
                    "confidence_pct": pred["confidence_pct"],
                    "short_description": pred["short_description"],
                    "is_vme": pred["is_vme"],
                    "is_top1": pred["rank"] == 1,
                    "similarity_note": (
                        "Gần giống nhất" if pred["rank"] == 1 else "Hiện vật có kiểu dáng tương tự"
                    ),
                }
            )

    return {
        "model_name": "ConvNeXt-Tiny-246-INT8",
        "num_classes": len(_IDX_TO_CLASS),
        "inference_ms": inference_ms,
        "confidence_tier": confidence_tier,
        "tier_label": tier_label,
        "tier_message": tier_message,
        "top1_prediction": top1,
        "similar_suggestions": similar_suggestions,
        "top_predictions": top_predictions,
    }
