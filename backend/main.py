"""Backend API cho Hệ thống Quản lý & Vận hành Bảo tàng Thông minh (Bản Cao Cấp)."""

from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from analytics import get_realtime_analytics
from camera_rtsp import router as camera_rtsp_router
from data import ARTIFACTS, GALLERIES, KG_EDGES, KG_NODES
from graph_rag import query_graph_rag
from ticketing import checkin_ticket, create_booking, get_smart_slots, list_bookings
from vision import analyze_frame

app = FastAPI(
    title="Smart Museum AI Platform",
    description="Hệ thống tích hợp AI nâng cao quản lý & vận hành bảo tàng thông minh",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(camera_rtsp_router)


class GraphRagRequest(BaseModel):
    question: str = Field(..., min_length=1)
    artifact_id: Optional[str] = None
    api_key: Optional[str] = None


class BookingRequest(BaseModel):
    visitor_name: str = Field(..., min_length=1)
    email: str = "visitor@smartmuseum.vn"
    visit_date: str = "2026-12-05"
    slot_id: str
    visitor_type: str = "adult"
    quantity: int = Field(1, ge=1, le=20)
    interest: str = "Tất cả"


class CheckinRequest(BaseModel):
    ticket_code: str = Field(..., min_length=3)


class VisionRequest(BaseModel):
    mode: str = "preset"
    scene_id: Optional[str] = "cam_dongson"
    image_name: Optional[str] = None
    image_base64: Optional[str] = None


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "smart-museum-ai", "version": "2.0.0"}


@app.get("/api/overview")
def overview():
    analytics = get_realtime_analytics()
    bookings = list_bookings()
    return {
        "title": "Nghiên cứu giải pháp tích hợp hệ thống thông minh nhằm nâng cao hiệu quả quản lý và vận hành bảo tàng (Bản Cao Cấp)",
        "kpis": {
            "live_visitors": analytics["summary"]["total_visitors"],
            "total_capacity": analytics["summary"]["total_capacity"],
            "occupancy_pct": analytics["summary"]["occupancy_pct"],
            "active_cameras": 12,
            "artifacts_digitized": len(ARTIFACTS),
            "kg_nodes": len(KG_NODES),
            "kg_edges": len(KG_EDGES),
            "tickets_issued": len(bookings),
            "avg_dwell_minutes": analytics["summary"]["avg_dwell_minutes"],
        },
        "upgrade_comparison": [
            {
                "dimension": "Giám sát & Bảo vệ hiện vật",
                "basic": "Camera CCTV ghi hình thụ động, phát hiện chuyển động cơ bản",
                "upgraded": "AI Vision (YOLOv8x + CLIP) nhận diện chính xác từng bảo vật, hàng rào ảo chống chạm và liên kết hỏi đáp tức thì",
            },
            {
                "dimension": "Đặt vé & Điều tiết khách",
                "basic": "Bán vé tĩnh theo ngày, dễ ùn tắc cục bộ vào cuối tuần/giờ cao điểm",
                "upgraded": "Đặt vé thông minh theo khung giờ + Định giá động (±15%) + Gợi ý lộ trình chống ùn tắc + Check-in QR thời gian thực",
            },
            {
                "dimension": "Phân tích vận hành",
                "basic": "Đếm tổng lượt vé bán ra cuối ngày, thiếu dữ liệu hành vi bên trong",
                "upgraded": "Heatmap mật độ từng phòng, biểu đồ luồng di chuyển, thời gian dừng chân & dự báo lưu lượng AI theo giờ",
            },
            {
                "dimension": "Thuyết minh & Trải nghiệm khách",
                "basic": "Bảng chữ tĩnh hoặc máy Audio Guide bấm số một chiều",
                "upgraded": "Trợ lý GraphRAG (LLM + Knowledge Graph) hỏi đáp đa chiều bằng giọng nói Voice-to-Text & đọc TTS tự nhiên",
            },
        ],
        "architecture_layers": [
            {
                "layer": "Lớp 1 • Cảm biến & Thu thập Biên (Edge IoT / Camera)",
                "tech": "Camera CCTV IP, Webcam, LiDAR vùng cấm, Cổng quét QR, Micro thu âm",
                "role": "Thu nhận khung hình, lượt check-in và giọng nói khách tham quan theo thời gian thực.",
            },
            {
                "layer": "Lớp 2 • Lõi Thị giác & Dự báo (AI Vision & Time-Series)",
                "tech": "YOLOv8x-Museum, CLIP ViT-L/14, Thuật toán Heatmap & Dự báo lưu lượng",
                "role": "Phát hiện vật thể, cảnh báo xâm phạm vùng bảo vệ, tính toán thời gian dừng chân.",
            },
            {
                "layer": "Lớp 3 • Đồ thị Tri thức & GraphRAG (Knowledge Engine)",
                "tech": "Đồ thị 28 thực thể - 38 liên kết lịch sử, Duyệt 2-hop BFS + LLM Grounding",
                "role": "Truy xuất quan hệ đa chiều (Hiện vật ↔ Triều đại ↔ Nhân vật ↔ Sự kiện) chống ảo giác.",
            },
            {
                "layer": "Lớp 4 • Nghiệp vụ Vận hành Thông minh (FastAPI Core)",
                "tech": "Dynamic Pricing Engine, Route Optimizer, Alert Dispatcher",
                "role": "Tối ưu khung giờ vé, sinh mã QR, điều phối nhân sự khi phòng vượt ngưỡng 80%.",
            },
            {
                "layer": "Lớp 5 • Cổng Tương tác Đa phương thức (Web Platform)",
                "tech": "React + TypeScript + Recharts + Web Speech API (STT/TTS)",
                "role": "Dashboard quản lý cho ban vận hành và Trợ lý tham quan giọng nói cho du khách.",
            },
        ],
    }


@app.get("/api/artifacts")
def get_artifacts():
    gal_map = {g["id"]: g for g in GALLERIES}
    return [
        {
            **a,
            "gallery_name": gal_map[a["gallery_id"]]["name"] if a["gallery_id"] in gal_map else a["gallery_id"],
        }
        for a in ARTIFACTS
    ]


@app.get("/api/graph")
def get_knowledge_graph():
    return {
        "nodes": KG_NODES,
        "edges": KG_EDGES,
    }


@app.post("/api/graphrag/query")
def api_query_graphrag(req: GraphRagRequest):
    return query_graph_rag(
        question=req.question,
        artifact_id=req.artifact_id,
        api_key=req.api_key,
    )


@app.get("/api/ticketing/slots")
def api_ticketing_slots(visitor_type: str = "adult", interest: str = "Tất cả"):
    return get_smart_slots(visitor_type=visitor_type, interest=interest)


@app.get("/api/ticketing/bookings")
def api_list_bookings():
    return list_bookings()


@app.post("/api/ticketing/book")
def api_create_booking(req: BookingRequest):
    try:
        return create_booking(
            visitor_name=req.visitor_name,
            email=req.email,
            visit_date=req.visit_date,
            slot_id=req.slot_id,
            visitor_type=req.visitor_type,
            quantity=req.quantity,
            interest=req.interest,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/ticketing/checkin")
def api_checkin(req: CheckinRequest):
    try:
        return checkin_ticket(req.ticket_code)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/analytics/realtime")
def api_realtime_analytics():
    return get_realtime_analytics()


@app.post("/api/vision/analyze")
def api_vision_analyze(req: VisionRequest):
    return analyze_frame(
        mode=req.mode,
        scene_id=req.scene_id,
        image_name=req.image_name,
        image_base64=req.image_base64,
    )


from fastapi import HTTPException, Request
from vision_onnx import classify_image_bytes, decode_base64_image, get_vision_status


@app.get("/api/vision/status")
def api_vision_status():
    return get_vision_status()


@app.post("/api/vision/classify")
async def api_vision_classify(request: Request):
    raw_bytes: bytes | None = None
    top_k = 5
    content_type = (request.headers.get("content-type") or "").lower()

    if "application/json" in content_type:
        try:
            payload = await request.json()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid JSON payload: {exc}") from exc
        b64 = payload.get("image_base64")
        if b64:
            raw_bytes = decode_base64_image(str(b64))
        top_k = int(payload.get("top_k", 5))
    else:
        form = await request.form()
        uploaded = form.get("file")
        if uploaded is not None and hasattr(uploaded, "read"):
            raw_bytes = await uploaded.read()
        elif form.get("image_base64"):
            raw_bytes = decode_base64_image(str(form.get("image_base64")))
        if form.get("top_k") is not None:
            top_k = int(str(form.get("top_k")))

    if not raw_bytes:
        raise HTTPException(
            status_code=400,
            detail="Missing image input. Provide multipart 'file' or JSON 'image_base64'.",
        )

    try:
        return classify_image_bytes(raw_bytes, top_k=top_k)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Failed to classify image: {exc}") from exc


import json as json_lib
from fastapi.responses import Response
from multimodal_chat import (
    handle_multimodal_chat,
    synthesize_speech_mp3,
    transcribe_audio_bytes,
)


class ChatTtsRequest(BaseModel):
    text: str = Field(..., min_length=1)
    language: str = "VI"


@app.post("/api/chat/multimodal")
async def api_chat_multimodal(request: Request):
    message = ""
    language = "VI"
    attached_artifact_id: Optional[str] = None
    current_page: Optional[str] = None
    history: list = []
    image_bytes: bytes | None = None

    content_type = (request.headers.get("content-type") or "").lower()
    if "application/json" in content_type:
        try:
            payload = await request.json()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid JSON payload: {exc}") from exc
        message = str(payload.get("message") or "")
        language = str(payload.get("language") or "VI")
        attached_artifact_id = payload.get("attached_artifact_id") or None
        current_page = payload.get("current_page") or None
        raw_hist = payload.get("history")
        if isinstance(raw_hist, list):
            history = raw_hist
        b64 = payload.get("image_base64")
        if b64:
            image_bytes = decode_base64_image(str(b64))
    else:
        form = await request.form()
        message = str(form.get("message") or "")
        language = str(form.get("language") or "VI")
        attached_artifact_id = str(form.get("attached_artifact_id") or "") or None
        current_page = str(form.get("current_page") or "") or None
        raw_hist = form.get("history")
        if raw_hist:
            try:
                parsed = json_lib.loads(str(raw_hist))
                if isinstance(parsed, list):
                    history = parsed
            except json_lib.JSONDecodeError:
                history = []
        uploaded = form.get("image") or form.get("file")
        if uploaded is not None and hasattr(uploaded, "read"):
            raw = await uploaded.read()
            if raw:
                image_bytes = raw
        elif form.get("image_base64"):
            image_bytes = decode_base64_image(str(form.get("image_base64")))

    if not message.strip() and not image_bytes and not attached_artifact_id:
        raise HTTPException(
            status_code=400,
            detail="Provide 'message', 'image', or 'attached_artifact_id'.",
        )

    try:
        return handle_multimodal_chat(
            message=message,
            language=language,
            attached_artifact_id=attached_artifact_id,
            current_page=current_page,
            history=history,
            image_bytes=image_bytes,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {exc}") from exc


@app.post("/api/chat/tts")
async def api_chat_tts(req: ChatTtsRequest):
    try:
        mp3_bytes = await synthesize_speech_mp3(req.text, language=req.language)
        return Response(content=mp3_bytes, media_type="audio/mpeg")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Speech synthesis failed: {exc}") from exc


@app.post("/api/chat/stt")
async def api_chat_stt(request: Request):
    form = await request.form()
    uploaded = form.get("audio") or form.get("file")
    language = str(form.get("language") or "VI")
    if uploaded is None or not hasattr(uploaded, "read"):
        raise HTTPException(status_code=400, detail="Missing 'audio' file upload.")

    raw_audio = await uploaded.read()
    filename = getattr(uploaded, "filename", "audio.webm") or "audio.webm"
    try:
        transcript = transcribe_audio_bytes(raw_audio, language=language, filename=filename)
        return {"text": transcript, "language": language}
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Speech transcription failed: {exc}") from exc
