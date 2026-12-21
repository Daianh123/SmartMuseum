"""Đóng gói ConvNeXt-Tiny INT8 (246 lớp) để chạy trên trình duyệt (ONNX Runtime Web).

Cloudflare Pages chỉ nhận tệp tĩnh <= 25 MiB, còn model_246_int8.onnx nặng ~32,4 MB,
nên tệp được cắt thành nhiều phần; trình duyệt tải và ghép lại trước khi tạo phiên suy luận.

Chạy:  python ml/export_convnext_web.py
Kết quả: frontend/public/models/convnext/{model_246_int8.part*.bin, manifest.json}
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_MODEL = ROOT / "ml" / "outputs_246" / "model_246_int8.onnx"
SRC_MAPPING = ROOT / "ml" / "outputs_246" / "class_mapping_246.json"
OUT_DIR = ROOT / "frontend" / "public" / "models" / "convnext"
PART_SIZE = 20 * 1024 * 1024  # 20 MiB, dưới giới hạn 25 MiB của Cloudflare Pages


def main() -> None:
    data = SRC_MODEL.read_bytes()
    mapping = json.loads(SRC_MAPPING.read_text(encoding="utf-8"))
    class_to_idx: dict[str, int] = mapping["class_to_idx"]
    classes = [""] * len(class_to_idx)
    for name, idx in class_to_idx.items():
        classes[idx] = name
    assert all(classes), "class_mapping_246.json thiếu chỉ số lớp"

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for old in OUT_DIR.glob("model_246_int8.part*.bin"):
        old.unlink()

    parts = []
    for i, start in enumerate(range(0, len(data), PART_SIZE)):
        name = f"model_246_int8.part{i}.bin"
        (OUT_DIR / name).write_bytes(data[start : start + PART_SIZE])
        parts.append(name)

    manifest = {
        "model": "convnext_tiny.fb_in22k_ft_in1k",
        "format": "onnx-int8-dynamic",
        "version": hashlib.sha256(data).hexdigest()[:12],
        "total_bytes": len(data),
        "parts": parts,
        "input": {"name": "image", "size": 224, "resize": 256,
                  "mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225]},
        "output": "logits",
        "classes": classes,
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
    print(f"{len(parts)} phần, {len(data) / 1e6:.2f} MB, {len(classes)} lớp -> {OUT_DIR}")


if __name__ == "__main__":
    main()
