"""Cầu nối camera IP (RTSP) sang trình duyệt.

Trình duyệt không mở được rtsp://, nên ffmpeg đọc luồng RTSP rồi phát lại thành MP4 phân mảnh
để thẻ <video> hiển thị và YOLOv8n-pose phân tích như một video thông thường.

Mã kết nối thường chứa mật khẩu camera: chỉ giữ trong bộ nhớ tiến trình, không ghi ra đĩa hay log,
và chỉ trả về giao diện ở dạng đã che.
"""

import asyncio
import re
import shutil
import subprocess
import sys
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

CONNECT_TIMEOUT_S = 8
MAX_WIDTH = 960
OUTPUT_FPS = 12

ALLOWED_ORIGIN = re.compile(
    r"^(http://(localhost|127\.0\.0\.1)(:\d+)?|https://smartmuseum\.pages\.dev)$"
)
CAMERA_ID = re.compile(r"^[A-Z0-9][A-Z0-9-]{1,31}$")
NO_WINDOW = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0

_streams: dict[str, str] = {}


def require_known_origin(request: Request) -> None:
    """main.py mở CORS cho mọi trang; riêng camera chỉ nhận yêu cầu từ giao diện SmartMuseum."""
    origin = request.headers.get("origin")
    if origin and not ALLOWED_ORIGIN.match(origin):
        raise HTTPException(403, "Trang web này không được phép truy cập camera.")


router = APIRouter(prefix="/api/camera/streams", dependencies=[Depends(require_known_origin)])


class StreamRequest(BaseModel):
    camera_id: str = Field(..., max_length=32)
    url: str = Field(..., max_length=500)


def validate_url(raw: str) -> str:
    url = raw.strip()
    if re.search(r"[\s\x00-\x1f]", url):
        raise HTTPException(400, "Mã RTSP không được chứa khoảng trắng.")
    try:
        parts = urlsplit(url)
        valid = parts.scheme in ("rtsp", "rtsps") and bool(parts.hostname)
        _ = parts.port
    except ValueError:
        valid = False
    if not valid:
        raise HTTPException(
            400,
            "Mã RTSP không hợp lệ. Dạng đúng: rtsp://tên:mật_khẩu@địa_chỉ_IP:554/đường_dẫn "
            "(ký tự @ hoặc # trong mật khẩu viết thành %40, %23).",
        )
    return url


def mask_url(url: str) -> str:
    masked = re.sub(r"^(rtsps?://[^:/@]*):[^/]*@", r"\1:***@", url)
    return re.sub(r"(?i)((?:password|passwd|pwd|pass)=)[^&]*", r"\1***", masked)


def _explain(stderr: str) -> str:
    """Không trả nguyên văn lỗi ffmpeg vì trong đó có thể có URL kèm mật khẩu."""
    text = stderr.lower()
    if "401" in text or "unauthorized" in text:
        return "Camera từ chối đăng nhập: sai hoặc thiếu tên, mật khẩu trong mã RTSP."
    if "404" in text or "not found" in text:
        return "Kết nối được camera nhưng sai đường dẫn luồng trong mã RTSP."
    if "refused" in text or "error number -138" in text or "error number -10061" in text:
        return "Camera không nhận kết nối: kiểm tra địa chỉ IP, cổng và việc bật RTSP."
    return "Không kết nối được camera: kiểm tra địa chỉ IP, cổng và máy có chung mạng với camera."


def _input_args(url: str) -> list[str]:
    return ["-rtsp_transport", "tcp", "-timeout", str(CONNECT_TIMEOUT_S * 1_000_000), "-i", url]


def _probe(url: str) -> dict:
    if not shutil.which("ffprobe") or not shutil.which("ffmpeg"):
        raise HTTPException(503, "Máy chạy backend chưa cài ffmpeg.")
    try:
        result = subprocess.run(
            ["ffprobe", "-v", "error", *_input_args(url), "-select_streams", "v:0",
             "-show_entries", "stream=codec_name,width,height", "-of", "csv=p=0"],
            stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace",
            timeout=CONNECT_TIMEOUT_S + 4, creationflags=NO_WINDOW,
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Camera không trả lời. " + _explain("")) from None
    fields = result.stdout.strip().splitlines()[0].split(",") if result.stdout.strip() else []
    if len(fields) < 3 or not (fields[1].isdigit() and fields[2].isdigit()):
        raise HTTPException(502, _explain(result.stderr))
    return {"codec": fields[0], "width": int(fields[1]), "height": int(fields[2])}


def _check_camera_id(camera_id: str) -> str:
    if not CAMERA_ID.match(camera_id):
        raise HTTPException(400, "Mã camera không hợp lệ.")
    return camera_id


@router.get("")
def list_streams():
    return {"streams": [{"camera_id": k, "masked_url": mask_url(v)} for k, v in _streams.items()]}


@router.post("")
def connect_stream(body: StreamRequest):
    camera_id = _check_camera_id(body.camera_id)
    url = validate_url(body.url)
    info = _probe(url)
    _streams[camera_id] = url
    return {"camera_id": camera_id, "masked_url": mask_url(url), **info}


@router.delete("/{camera_id}")
def disconnect_stream(camera_id: str):
    _streams.pop(_check_camera_id(camera_id), None)
    return {"camera_id": camera_id, "connected": False}


@router.get("/{camera_id}/live.mp4")
def live_stream(camera_id: str):
    url = _streams.get(_check_camera_id(camera_id))
    if not url:
        raise HTTPException(404, "Camera này chưa được gán mã RTSP.")

    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "quiet",
        "-fflags", "nobuffer", "-flags", "low_delay", *_input_args(url),
        "-an", "-vf", f"fps={OUTPUT_FPS},scale='min({MAX_WIDTH},iw)':-2",
        "-c:v", "libx264", "-preset", "ultrafast", "-tune", "zerolatency",
        "-pix_fmt", "yuv420p", "-g", str(OUTPUT_FPS),
        "-movflags", "empty_moov+default_base_moof+frag_every_frame", "-f", "mp4", "pipe:1",
    ]

    async def chunks():
        # Popen thay cho asyncio subprocess: uvicorn --reload trên Windows không hỗ trợ loại sau.
        process = subprocess.Popen(
            command, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, creationflags=NO_WINDOW,
        )
        try:
            while _streams.get(camera_id) == url:
                data = await asyncio.to_thread(process.stdout.read1, 65536)
                if not data:
                    break
                yield data
        finally:
            process.kill()
            process.wait()

    return StreamingResponse(chunks(), media_type="video/mp4", headers={"Cache-Control": "no-store"})
