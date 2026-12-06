"""Thu thập, kiểm duyệt sơ bộ và tạo contact sheet cho 17 hiện vật VME từ nguồn mở."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import math
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import requests
from ddgs import DDGS
from PIL import Image, ImageDraw, ImageOps

DATASET_ROOT = Path(r"f:\SmartMuseum\ml\vme_dataset")
REVIEW_DIR = DATASET_ROOT / "_review"
MANIFEST_PATH = DATASET_ROOT / "manifest.json"
USER_AGENT = "VME-SmartAI-AcademicDataset/1.0 (https://github.com/Daianh123/SmartMuseum)"
TARGET_MAX_PER_CLASS = 22


@dataclass(frozen=True)
class VmeClassSpec:
    class_id: str
    display_name: str
    queries: Tuple[str, ...]


VME_CLASSES: List[VmeClassSpec] = [
    VmeClassSpec(
        "vme_tranh_dong_ho",
        "Tranh Đông Hồ “Em bé ôm cá chép”",
        (
            "Tranh Đông Hồ Em bé ôm cá chép",
            "Dong Ho folk painting Vinh Hoa boy carp",
            "Dong Ho woodblock print Vietnam",
        ),
    ),
    VmeClassSpec(
        "vme_ao_dai_dao_do",
        "Áo dài của người Dao đỏ",
        (
            "áo dài truyền thống người Dao Đỏ",
            "Red Dao traditional embroidered tunic costume Vietnam",
            "trang phục thêu người Dao Đỏ Lào Cai",
        ),
    ),
    VmeClassSpec(
        "vme_do_bat_ca_co_tu",
        "Đó bắt cá bống của người Cơ-tu",
        (
            "đó bắt cá bằng tre nứa dân tộc",
            "bamboo fish trap woven basket Vietnam ethnic",
            "đó đơm cá thủ công tre nứa Tây Nguyên",
        ),
    ),
    VmeClassSpec(
        "vme_goi_co_tu",
        "Gối của người Cơ-tu",
        (
            "gối mây đan truyền thống người Cơ-tu",
            "woven rattan wooden pillow Vietnam ethnic",
            "gối thổ cẩm truyền thống người Cơ Tu",
        ),
    ),
    VmeClassSpec(
        "vme_ong_dung_ten_co_tu",
        "Ống đựng tên của người Cơ-tu",
        (
            "ống đựng tên nỏ bằng tre người Cơ-tu Tây Nguyên",
            "bamboo crossbow quiver ethnic minority Vietnam",
            "ống tên nỏ truyền thống Tây Nguyên",
        ),
    ),
    VmeClassSpec(
        "vme_vay_gie_trieng",
        "Váy của phụ nữ Gié-Triêng",
        (
            "váy thổ cẩm phụ nữ Gié Triêng",
            "trang phục truyền thống dân tộc Gié Triêng",
            "Gie Trieng ethnic costume woven skirt Vietnam",
        ),
    ),
    VmeClassSpec(
        "vme_lich_doi_muong",
        "Lịch Đoi của người Mường",
        (
            "Lịch Đoi thẻ tre người Mường",
            "Muong bamboo calendar lich doi Vietnam",
            "thẻ tre khắc Lịch Đoi Hòa Bình",
        ),
    ),
    VmeClassSpec(
        "vme_trong_paranung_cham",
        "Trống Paranưng của người Chăm",
        (
            "Trống Paranưng của người Chăm",
            "Paranung drum Cham ethnic Vietnam",
            "trống vỗ một mặt Paranưng Ninh Thuận",
        ),
    ),
    VmeClassSpec(
        "vme_long_ga_pa_then",
        "Lồng đựng gà xin dâu của người Pà Thẻn",
        (
            "lồng gà đan tre đám cưới người Pà Thẻn",
            "woven bamboo chicken basket cage Vietnam ethnic",
            "lồng đựng gà đan mây tre truyền thống",
        ),
    ),
    VmeClassSpec(
        "vme_gio_thoc_bru_van_kieu",
        "Giỏ đựng thóc giống của người Bru-Vân Kiều",
        (
            "giỏ đựng thóc đan mây tre người Bru Vân Kiều",
            "woven bamboo seed basket Vietnam ethnic",
            "gùi giỏ mây tre đựng thóc giống dân tộc thiểu số",
        ),
    ),
    VmeClassSpec(
        "vme_mu_be_gai_dao_do",
        "Mũ đội đầu của bé gái Dao Đỏ",
        (
            "mũ đội đầu trẻ em người Dao Đỏ tua đỏ",
            "Red Dao embroidered child hat cap Vietnam",
            "mũ vải thêu tua đỏ dân tộc Dao",
        ),
    ),
    VmeClassSpec(
        "vme_gui_ba_ngan_gie_trieng",
        "Gùi ba ngăn của người Gié-Triêng",
        (
            "gùi ba ngăn người Gié Triêng",
            "woven rattan back basket Tây Nguyên Vietnam",
            "gùi đan nan tre Tây Nguyên truyền thống",
        ),
    ),
    VmeClassSpec(
        "vme_sach_la_buong_khome",
        "Sách lá buông của người Khơ-me",
        (
            "Sách lá buông của người Khơ-me",
            "Khmer palm leaf manuscript Vietnam",
            "kinh lá buông An Giang Khơ me",
        ),
    ),
    VmeClassSpec(
        "vme_gui_co_nap_ede",
        "Gùi có nắp (Sơ-tiêng) của người Ê-đê",
        (
            "gùi có nắp người Ê-đê Tây Nguyên",
            "Ede lidded woven basket Vietnam",
            "gùi đan mây tre có nắp Tây Nguyên",
        ),
    ),
    VmeClassSpec(
        "vme_tau_thuoc_brau",
        "Tẩu thuốc của người Brâu",
        (
            "tẩu thuốc bằng tre gỗ người Brâu Tây Nguyên",
            "traditional bamboo wooden smoking pipe ethnic minority Vietnam",
            "tẩu hút thuốc cổ truyền dân tộc Tây Nguyên",
        ),
    ),
    VmeClassSpec(
        "vme_vay_hmong_hoa",
        "Váy của phụ nữ Hmông Hoa",
        (
            "váy xếp ly sáp ong phụ nữ Hmông Hoa",
            "Flower Hmong pleated batik indigo skirt Vietnam",
            "trang phục váy xòe thổ cẩm Hmông Hoa",
        ),
    ),
    VmeClassSpec(
        "vme_bu_nhin_bana",
        "Bù nhìn hình vượn của người Ba-na",
        (
            "bù nhìn đuổi chim giữ rẫy người Ba-na",
            "tượng gỗ dân gian Tây Nguyên nhà mồ Ba-na",
            "wooden folk figure Central Highlands Bahnar Vietnam",
        ),
    ),
]


def average_hash(img: Image.Image) -> int:
    small = img.convert("L").resize((8, 8), Image.Resampling.LANCZOS)
    pixels = list(small.getdata())
    avg = sum(pixels) / len(pixels)
    bits = 0
    for idx, px in enumerate(pixels):
        if px >= avg:
            bits |= 1 << idx
    return bits


def hamming_distance(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def search_wikimedia_commons(query: str, limit: int = 12) -> List[str]:
    urls: List[str] = []
    try:
        resp = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "format": "json",
                "generator": "search",
                "gsrsearch": query,
                "gsrnamespace": "6",
                "gsrlimit": str(limit),
                "prop": "imageinfo",
                "iiprop": "url|mime",
            },
            headers={"User-Agent": USER_AGENT},
            timeout=15,
        )
        if resp.status_code != 200:
            return urls
        pages = resp.json().get("query", {}).get("pages", {})
        for page in pages.values():
            info = (page.get("imageinfo") or [{}])[0]
            mime = info.get("mime", "")
            u = info.get("url")
            if u and mime.startswith("image/") and "svg" not in mime:
                urls.append(u)
    except Exception:
        pass
    return urls


def search_ddgs_images(query: str, limit: int = 20) -> List[str]:
    urls: List[str] = []
    try:
        with DDGS() as ddgs:
            results = ddgs.images(query, max_results=limit)
            for item in results:
                u = item.get("image") or item.get("url")
                if u and u.startswith("http"):
                    urls.append(u)
    except Exception:
        pass
    return urls


def download_and_validate_image(url: str) -> Optional[Image.Image]:
    if "vme.org.vn" in url.lower():
        return None
    try:
        resp = requests.get(
            url,
            headers={"User-Agent": USER_AGENT, "Accept": "image/*,*/*;q=0.8"},
            timeout=6,
            stream=True,
        )
        if resp.status_code != 200:
            return None
        ctype = resp.headers.get("Content-Type", "").lower()
        if ctype and "image" not in ctype:
            return None
        raw = resp.content
        if len(raw) < 4096 or len(raw) > 15 * 1024 * 1024:
            return None

        with Image.open(io.BytesIO(raw)) as probe:
            probe.verify()
        with Image.open(io.BytesIO(raw)) as img:
            rgb = ImageOps.exif_transpose(img).convert("RGB")
        w, h = rgb.size
        if min(w, h) < 160:
            return None
        if max(w, h) / max(1, min(w, h)) > 3.5:
            return None
        rgb.thumbnail((640, 640), Image.Resampling.LANCZOS)
        return rgb
    except Exception:
        return None


def make_contact_sheet(class_dir: Path, spec: VmeClassSpec, out_path: Path) -> None:
    files = sorted(class_dir.glob("*.jpg"))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if not files:
        canvas = Image.new("RGB", (600, 140), (245, 245, 245))
        draw = ImageDraw.Draw(canvas)
        draw.text((20, 20), f"{spec.class_id}: 0 images", fill=(180, 0, 0))
        canvas.save(out_path, quality=88)
        return

    cols = 5
    rows = math.ceil(len(files) / cols)
    cell_w, cell_h = 180, 180
    header_h = 44
    canvas = Image.new("RGB", (cols * cell_w, header_h + rows * cell_h), (248, 248, 248))
    draw = ImageDraw.Draw(canvas)
    draw.text((12, 12), f"{spec.class_id} ({len(files)} imgs) - {spec.display_name}", fill=(24, 24, 27))

    for idx, fpath in enumerate(files):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell_w, header_h + r * cell_h
        try:
            with Image.open(fpath) as im:
                thumb = ImageOps.fit(im.convert("RGB"), (cell_w - 8, cell_h - 26), Image.Resampling.LANCZOS)
            canvas.paste(thumb, (x0 + 4, y0 + 4))
        except Exception:
            pass
        draw.rectangle([x0 + 4, y0 + cell_h - 22, x0 + cell_w - 4, y0 + cell_h - 4], fill=(24, 24, 27))
        draw.text((x0 + 8, y0 + cell_h - 19), fpath.stem, fill=(255, 255, 255))

    canvas.save(out_path, quality=88)


def rebuild_manifest_and_sheets(source_map: Optional[Dict[str, Dict[str, str]]] = None) -> Dict[str, object]:
    existing_sources: Dict[str, Dict[str, str]] = {}
    if MANIFEST_PATH.exists():
        try:
            old = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
            for cls_info in old.get("classes", []):
                existing_sources[cls_info["class_id"]] = cls_info.get("sources", {})
        except Exception:
            pass
    if source_map:
        for k, v in source_map.items():
            existing_sources.setdefault(k, {}).update(v)

    summary_classes = []
    total_images = 0
    for spec in VME_CLASSES:
        cdir = DATASET_ROOT / spec.class_id
        cdir.mkdir(parents=True, exist_ok=True)
        files = sorted(cdir.glob("*.jpg"))
        make_contact_sheet(cdir, spec, REVIEW_DIR / f"{spec.class_id}_sheet.jpg")
        cls_sources = existing_sources.get(spec.class_id, {})
        kept_sources = {f.name: cls_sources.get(f.name, "local/curated") for f in files}
        summary_classes.append(
            {
                "class_id": spec.class_id,
                "display_name": spec.display_name,
                "count": len(files),
                "files": [f.name for f in files],
                "sources": kept_sources,
            }
        )
        total_images += len(files)

    manifest = {
        "total_classes": len(VME_CLASSES),
        "total_images": total_images,
        "classes": summary_classes,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest


def collect_all() -> None:
    DATASET_ROOT.mkdir(parents=True, exist_ok=True)
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    source_map: Dict[str, Dict[str, str]] = {}

    for spec in VME_CLASSES:
        cdir = DATASET_ROOT / spec.class_id
        cdir.mkdir(parents=True, exist_ok=True)

        existing = sorted(cdir.glob("*.jpg"))
        seen_sha: set[str] = set()
        seen_ahash: List[int] = []
        for ef in existing:
            raw = ef.read_bytes()
            seen_sha.add(hashlib.sha256(raw).hexdigest())
            with Image.open(io.BytesIO(raw)) as im:
                seen_ahash.append(average_hash(im))

        count = len(existing)
        next_idx = count + 1
        source_map[spec.class_id] = {}

        if count >= TARGET_MAX_PER_CLASS:
            print(f"[SKIP] {spec.class_id}: already {count} images")
            continue

        candidate_urls: List[str] = []
        for q in spec.queries:
            candidate_urls.extend(search_wikimedia_commons(q, limit=8))
            time.sleep(0.35)
            candidate_urls.extend(search_ddgs_images(q, limit=18))
            time.sleep(0.55)

        # Deduplicate URLs preserving order
        dedup_urls = list(dict.fromkeys(candidate_urls))[:55]
        print(f"[FETCH] {spec.class_id}: {len(dedup_urls)} candidate URLs (current={count})", flush=True)

        with ThreadPoolExecutor(max_workers=8) as pool:
            downloaded = list(pool.map(lambda u: (u, download_and_validate_image(u)), dedup_urls))

        for url, img in downloaded:
            if count >= TARGET_MAX_PER_CLASS:
                break
            if img is None:
                continue
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=92)
            jpg_bytes = buf.getvalue()
            sha = hashlib.sha256(jpg_bytes).hexdigest()
            if sha in seen_sha:
                continue
            ah = average_hash(img)
            if any(hamming_distance(ah, prev) <= 4 for prev in seen_ahash):
                continue

            fname = f"img_{next_idx:03d}.jpg"
            while (cdir / fname).exists():
                next_idx += 1
                fname = f"img_{next_idx:03d}.jpg"
            (cdir / fname).write_bytes(jpg_bytes)
            seen_sha.add(sha)
            seen_ahash.append(ah)
            source_map[spec.class_id][fname] = url
            count += 1
            next_idx += 1

        print(f"[DONE ] {spec.class_id}: {count} images", flush=True)

    manifest = rebuild_manifest_and_sheets(source_map)
    print(f"=== COMPLETE: {manifest['total_classes']} classes, {manifest['total_images']} images ===")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild-only", action="store_true", help="Rebuild sheets and manifest only")
    args = parser.parse_args()
    if args.rebuild_only:
        manifest = rebuild_manifest_and_sheets()
        print(f"Rebuilt manifest: {manifest['total_classes']} classes, {manifest['total_images']} images")
    else:
        collect_all()
