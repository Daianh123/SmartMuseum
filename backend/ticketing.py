"""Hệ thống Đặt vé Thông minh, Định giá Động (Dynamic Pricing) & Check-in QR."""

import json
import random
import string
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

from data import ARTIFACTS, GALLERIES, TIME_SLOTS

BOOKINGS_FILE = Path(__file__).parent / "bookings.json"

VISITOR_TYPE_MULTIPLIER: Dict[str, Dict[str, Any]] = {
    "adult": {"label": "Người lớn", "multiplier": 1.0},
    "student": {"label": "Sinh viên / Học sinh", "multiplier": 0.65},
    "child": {"label": "Trẻ em (< 12 tuổi)", "multiplier": 0.45},
    "vip": {"label": "VIP + Kính AR/Audio", "multiplier": 1.45},
}

DEFAULT_BOOKINGS: List[Dict[str, Any]] = [
    {
        "ticket_code": "MUS-2026-8841",
        "visitor_name": "Nguyễn Minh Anh",
        "email": "minhanh@hust.edu.vn",
        "visit_date": "2026-12-04",
        "slot_id": "slot_0800",
        "slot_label": "08:00 – 10:00",
        "visitor_type": "student",
        "visitor_type_label": "Sinh viên / Học sinh",
        "quantity": 2,
        "interest": "Cổ đại & Đông Sơn",
        "unit_price": 66000,
        "total_price": 132000,
        "pricing_tag": "Giảm 15% giờ thấp điểm",
        "recommended_route": [
            "Sảnh Chính & Lễ Tân Thông Minh (A0)",
            "Phòng Văn Hóa Đông Sơn (B1)",
            "Phòng Trải Nghiệm Số VR/AR (D1)",
        ],
        "qr_payload": "SMARTMUSEUM|MUS-2026-8841|2026-12-04|08:00-10:00|QTY:2",
        "checked_in": True,
        "created_at": "2026-12-04T08:12:00",
    },
    {
        "ticket_code": "MUS-2026-9052",
        "visitor_name": "Trần Quốc Bảo",
        "email": "quocbao.hist@gmail.com",
        "visit_date": "2026-12-04",
        "slot_id": "slot_1530",
        "slot_label": "15:30 – 17:30",
        "visitor_type": "adult",
        "visitor_type_label": "Người lớn",
        "quantity": 1,
        "interest": "Triều đại Phong kiến",
        "unit_price": 102000,
        "total_price": 102000,
        "pricing_tag": "Giảm 15% giờ thấp điểm",
        "recommended_route": [
            "Sảnh Chính & Lễ Tân Thông Minh (A0)",
            "Phòng Đại Việt Lý - Trần (B2)",
            "Phòng Di Sản Triều Nguyễn (C1)",
        ],
        "qr_payload": "SMARTMUSEUM|MUS-2026-9052|2026-12-04|15:30-17:30|QTY:1",
        "checked_in": False,
        "created_at": "2026-12-04T09:30:00",
    },
]


def _load_bookings() -> List[Dict[str, Any]]:
    if not BOOKINGS_FILE.exists():
        BOOKINGS_FILE.write_text(json.dumps(DEFAULT_BOOKINGS, ensure_ascii=False, indent=2), encoding="utf-8")
        return list(DEFAULT_BOOKINGS)
    try:
        return json.loads(BOOKINGS_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return list(DEFAULT_BOOKINGS)


def _save_bookings(bookings: List[Dict[str, Any]]) -> None:
    BOOKINGS_FILE.write_text(json.dumps(bookings, ensure_ascii=False, indent=2), encoding="utf-8")


def _generate_route(interest: str) -> List[str]:
    route = ["Sảnh Chính & Lễ Tân Thông Minh (A0) — Quét QR nhận thiết bị"]
    if interest == "Cổ đại & Đông Sơn":
        ordered = ["gal_dongson", "gal_vrar", "gal_lytran"]
    elif interest == "Triều đại Phong kiến":
        ordered = ["gal_lytran", "gal_trieunguyen", "gal_vrar"]
    elif interest == "Nghệ thuật & Gốm sứ":
        ordered = ["gal_gomsu", "gal_trieunguyen", "gal_dongson"]
    else:
        # Optimal anti-congestion route: sort galleries by lowest occupancy ratio first
        content_gals = [g for g in GALLERIES if g["id"] != "gal_main"]
        content_gals.sort(key=lambda g: g["current_occupancy"] / g["capacity"])
        ordered = [g["id"] for g in content_gals[:4]]

    gal_map = {g["id"]: g for g in GALLERIES}
    for gid in ordered:
        g = gal_map.get(gid)
        if g:
            ratio = round((g["current_occupancy"] / g["capacity"]) * 100)
            route.append(f"{g['name']} ({g['code']}) — Mật độ {ratio}%")
    return route


def get_smart_slots(visitor_type: str = "adult", interest: str = "Tất cả") -> Dict[str, Any]:
    """Tính toán khung giờ thông minh với định giá động, dự báo chờ đợi & khuyến nghị AI."""
    bookings = _load_bookings()
    v_info = VISITOR_TYPE_MULTIPLIER.get(visitor_type, VISITOR_TYPE_MULTIPLIER["adult"])

    # Add booked counts from newly created bookings
    extra_counts: Dict[str, int] = {}
    for b in bookings:
        if b["ticket_code"] not in {"MUS-2026-8841", "MUS-2026-9052"}:
            extra_counts[b["slot_id"]] = extra_counts.get(b["slot_id"], 0) + int(b.get("quantity", 1))

    enriched: List[Dict[str, Any]] = []
    best_slot_id = None
    best_score = -1.0

    for slot in TIME_SLOTS:
        booked = min(slot["capacity"], slot["booked"] + extra_counts.get(slot["id"], 0))
        ratio = booked / slot["capacity"]

        if ratio < 0.45:
            dynamic_factor = 0.85
            pricing_tag = "Giảm 15% giờ thấp điểm"
            crowd_level = "Thông thoáng"
        elif ratio <= 0.80:
            dynamic_factor = 1.0
            pricing_tag = "Giá tiêu chuẩn"
            crowd_level = "Vừa phải"
        else:
            dynamic_factor = 1.15
            pricing_tag = "Phụ thu +15% cao điểm"
            crowd_level = "Đông đúc"

        unit_price = int(round(slot["base_price"] * dynamic_factor * v_info["multiplier"] / 1000.0) * 1000)
        wait_minutes = max(1, int(round((ratio ** 2) * 26)))
        comfort_score = max(12, min(98, int(round((1 - ratio * 0.85) * 100))))

        ai_score = comfort_score - (dynamic_factor - 0.85) * 30
        if booked < slot["capacity"] and ai_score > best_score:
            best_score = ai_score
            best_slot_id = slot["id"]

        enriched.append(
            {
                **slot,
                "booked": booked,
                "remaining": slot["capacity"] - booked,
                "occupancy_pct": round(ratio * 100),
                "dynamic_factor": dynamic_factor,
                "pricing_tag": pricing_tag,
                "crowd_level": crowd_level,
                "unit_price": unit_price,
                "wait_minutes": wait_minutes,
                "comfort_score": comfort_score,
                "ai_recommended": False,
            }
        )

    for s in enriched:
        if s["id"] == best_slot_id:
            s["ai_recommended"] = True

    return {
        "visitor_type": visitor_type,
        "visitor_type_label": v_info["label"],
        "recommended_route": _generate_route(interest),
        "slots": enriched,
    }


def create_booking(
    visitor_name: str,
    email: str,
    visit_date: str,
    slot_id: str,
    visitor_type: str,
    quantity: int,
    interest: str,
) -> Dict[str, Any]:
    slots_info = get_smart_slots(visitor_type=visitor_type, interest=interest)
    slot = next((s for s in slots_info["slots"] if s["id"] == slot_id), None)
    if not slot:
        raise ValueError("Khung giờ không hợp lệ.")
    if slot["remaining"] < quantity:
        raise ValueError("Khung giờ này không đủ số lượng vé trống.")

    suffix = "".join(random.choices(string.digits, k=4))
    ticket_code = f"MUS-2026-{suffix}"
    total_price = slot["unit_price"] * quantity

    booking = {
        "ticket_code": ticket_code,
        "visitor_name": visitor_name.strip() or "Khách tham quan",
        "email": email.strip() or "visitor@smartmuseum.vn",
        "visit_date": visit_date,
        "slot_id": slot["id"],
        "slot_label": slot["label"],
        "visitor_type": visitor_type,
        "visitor_type_label": slots_info["visitor_type_label"],
        "quantity": quantity,
        "interest": interest,
        "unit_price": slot["unit_price"],
        "total_price": total_price,
        "pricing_tag": slot["pricing_tag"],
        "recommended_route": slots_info["recommended_route"],
        "qr_payload": f"SMARTMUSEUM|{ticket_code}|{visit_date}|{slot['label']}|QTY:{quantity}",
        "checked_in": False,
        "created_at": datetime.now().isoformat(timespec="seconds"),
    }

    bookings = _load_bookings()
    bookings.insert(0, booking)
    _save_bookings(bookings)
    return booking


def list_bookings() -> List[Dict[str, Any]]:
    return _load_bookings()


def checkin_ticket(ticket_code: str) -> Dict[str, Any]:
    code = ticket_code.strip().upper()
    bookings = _load_bookings()
    target = next((b for b in bookings if b["ticket_code"].upper() == code), None)
    if not target:
        raise ValueError(f"Không tìm thấy mã vé '{code}'.")

    already = bool(target.get("checked_in"))
    if not already:
        target["checked_in"] = True
        target["checked_in_at"] = datetime.now().isoformat(timespec="seconds")
        _save_bookings(bookings)
        # Increment live occupancy at Main Hall
        GALLERIES[0]["current_occupancy"] = min(
            GALLERIES[0]["capacity"],
            GALLERIES[0]["current_occupancy"] + int(target.get("quantity", 1)),
        )

    return {
        "status": "already_checked_in" if already else "checked_in_success",
        "message": (
            f"Vé {code} đã check-in trước đó."
            if already
            else f"Check-in thành công cho {target['visitor_name']} ({target['quantity']} khách)! Cổng QR đã mở."
        ),
        "booking": target,
        "live_main_hall_occupancy": GALLERIES[0]["current_occupancy"],
    }
