"""Phân tích hành vi, mật độ lưu lượng khách tham quan & dự báo ùn tắc thời gian thực."""

from typing import Any, Dict, List

from data import ARTIFACTS, GALLERIES


def get_realtime_analytics() -> Dict[str, Any]:
    total_visitors = sum(g["current_occupancy"] for g in GALLERIES)
    total_capacity = sum(g["capacity"] for g in GALLERIES)
    avg_dwell = round(
        sum(g["avg_dwell_minutes"] for g in GALLERIES) / len(GALLERIES), 1
    )

    galleries_enriched: List[Dict[str, Any]] = []
    alerts: List[Dict[str, Any]] = []

    for g in GALLERIES:
        ratio = g["current_occupancy"] / g["capacity"]
        pct = round(ratio * 100)
        if pct >= 80:
            status = "CONGESTED"
            status_label = "Quá tải nhẹ"
            alerts.append(
                {
                    "id": f"alert_{g['id']}",
                    "severity": "high",
                    "gallery_id": g["id"],
                    "gallery_name": g["name"],
                    "occupancy_pct": pct,
                    "message": f"{g['name']} đạt {pct}% sức chứa ({g['current_occupancy']}/{g['capacity']} khách).",
                    "recommendation": "Điều phối 1 hướng dẫn viên hỗ trợ phân luồng và đẩy gợi ý sang Phòng Gốm Sứ (44%) trên app đặt vé.",
                }
            )
        elif pct >= 65:
            status = "BUSY"
            status_label = "Đông khách"
        else:
            status = "OPTIMAL"
            status_label = "Thông thoáng"

        galleries_enriched.append(
            {
                **g,
                "occupancy_pct": pct,
                "status": status,
                "status_label": status_label,
                # Center coordinates on 860x440 floorplan SVG
                "cx": g["x"] + g["w"] // 2,
                "cy": g["y"] + g["h"] // 2,
            }
        )

    # Heatmap hotspots inside floorplan (860x440)
    heat_points = [
        {"x": 150, "y": 110, "intensity": 0.55, "label": "Cổng QR Check-in"},
        {"x": 415, "y": 122, "intensity": 0.92, "label": "Tâm điểm Trống đồng Ngọc Lũ"},
        {"x": 695, "y": 122, "intensity": 0.62, "label": "Khu Bia Tiến sĩ"},
        {"x": 415, "y": 322, "intensity": 0.88, "label": "Khu Ấn vàng & Cửu Đỉnh"},
        {"x": 695, "y": 322, "intensity": 0.44, "label": "Gốm Chu Đậu"},
        {"x": 150, "y": 312, "intensity": 0.74, "label": "Trải nghiệm VR/AR"},
    ]

    # Transition flows between galleries
    flows = [
        {"from": "gal_main", "to": "gal_dongson", "visitors_per_hour": 148, "label": "148 lượt/h"},
        {"from": "gal_dongson", "to": "gal_lytran", "visitors_per_hour": 112, "label": "112 lượt/h"},
        {"from": "gal_lytran", "to": "gal_trieunguyen", "visitors_per_hour": 96, "label": "96 lượt/h"},
        {"from": "gal_trieunguyen", "to": "gal_gomsu", "visitors_per_hour": 68, "label": "68 lượt/h"},
        {"from": "gal_trieunguyen", "to": "gal_vrar", "visitors_per_hour": 74, "label": "74 lượt/h"},
    ]

    hourly_series = [
        {"hour": "08:00", "actual": 42, "predicted": 40, "dwell_avg": 13.5},
        {"hour": "09:00", "actual": 95, "predicted": 90, "dwell_avg": 15.2},
        {"hour": "10:00", "actual": 186, "predicted": 178, "dwell_avg": 17.8},
        {"hour": "11:00", "actual": 217, "predicted": 210, "dwell_avg": 18.4},
        {"hour": "12:00", "actual": 118, "predicted": 125, "dwell_avg": 14.1},
        {"hour": "14:00", "actual": 164, "predicted": 168, "dwell_avg": 16.9},
        {"hour": "15:00", "actual": 142, "predicted": 148, "dwell_avg": 16.0},
        {"hour": "16:00", "actual": None, "predicted": 115, "dwell_avg": 15.3},
        {"hour": "18:00", "actual": None, "predicted": 158, "dwell_avg": 19.2},
        {"hour": "19:00", "actual": None, "predicted": 172, "dwell_avg": 20.1},
    ]

    artifact_engagement = sorted(
        [
            {
                "id": a["id"],
                "name": a["name"],
                "avg_dwell_minutes": a["avg_dwell_minutes"],
                "interactions": int(round(a["avg_dwell_minutes"] * 38)),
            }
            for a in ARTIFACTS
        ],
        key=lambda x: x["avg_dwell_minutes"],
        reverse=True,
    )

    behavior_insights = [
        {
            "title": "Hành vi dừng chân tại Bảo vật Đỉnh cao",
            "metric": "7.8 phút / khách",
            "detail": "Khách nán lại lâu nhất trước Ấn vàng Hoàng đế chi bảo và Trống đồng Ngọc Lũ (+34% khi dùng Trợ lý Voice GraphRAG).",
        },
        {
            "title": "Hiệu quả điều hướng chống ùn tắc",
            "metric": "-28% thời gian chờ",
            "detail": "Tuyến gợi ý ưu tiên sang Phòng Gốm Sứ (C2) giúp giảm tải giờ cao điểm tại Phòng Đông Sơn (B1).",
        },
        {
            "title": "Độ chính xác dự báo lưu lượng AI",
            "metric": "94.6% (MAPE 5.4%)",
            "detail": "Mô hình chuỗi thời gian kết hợp dữ liệu đặt vé sớm dự báo chính xác đỉnh lưu lượng 10:00–11:30 và 18:30–19:30.",
        },
    ]

    return {
        "summary": {
            "total_visitors": total_visitors,
            "total_capacity": total_capacity,
            "occupancy_pct": round((total_visitors / total_capacity) * 100),
            "avg_dwell_minutes": avg_dwell,
            "peak_hour": "10:30 – 11:30",
            "active_alerts": len(alerts),
        },
        "galleries": galleries_enriched,
        "heat_points": heat_points,
        "flows": flows,
        "hourly_series": hourly_series,
        "artifact_engagement": artifact_engagement,
        "alerts": alerts,
        "behavior_insights": behavior_insights,
    }
