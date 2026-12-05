# Smart Museum AI — Hệ thống Quản lý & Vận hành Bảo tàng Thông minh (Bản Cao Cấp)

Nâng cấp từ đề tài *"Nghiên cứu giải pháp tích hợp hệ thống thông minh nhằm nâng cao hiệu quả quản lý và vận hành bảo tàng"* thành nền tảng web đa phương thức tích hợp 5 module AI cốt lõi:

1. **Thị giác Máy tính & Phát hiện Vật thể (`YOLOv8x + CLIP`)**: Nhận diện bảo vật qua Camera bảo tàng, Webcam trực tiếp hoặc ảnh tải lên; giám sát vùng an toàn (hàng rào ảo chống chạm) và liên kết 1 chạm tới Trợ lý GraphRAG.
2. **Đặt vé Thông minh (`Dynamic Pricing & QR`)**: Định giá động (±15% theo mật độ khung giờ), dự báo thời gian chờ, gợi ý lộ trình chống ùn tắc cá nhân hóa và cổng Check-in QR thời gian thực.
3. **Phân tích Hành vi & Lưu lượng (`Heatmap & Forecast`)**: Bản đồ nhiệt 2D từng phòng trưng bày, luồng di chuyển giữa các khu vực, thời gian dừng chân trung bình và biểu đồ dự báo lưu lượng theo giờ.
4. **Trợ lý Tham quan `LLMGraph` (`GraphRAG 2-hop`)**: Truy xuất Đồ thị Tri thức Lịch sử (28 thực thể, 38 liên kết) để trả lời chính xác, chống ảo giác và trực quan hóa đường đi suy luận.
5. **Tương tác Giọng nói (`Voice-to-Text` & `Text-to-Speech`)**: Hỏi đáp bằng giọng nói tiếng Việt / tiếng Anh qua Web Speech API và tự động đọc thuyết minh.

## Cấu trúc Thư mục

- `backend/`: FastAPI server (`main.py`, `data.py`, `graph_rag.py`, `ticketing.py`, `analytics.py`, `vision.py`)
- `frontend/`: React + TypeScript + Vite + Tailwind CSS + Recharts + QRCode
- `docs/BAO_CAO_DE_TAI_NANG_CAP.md`: Báo cáo đề tài, gợi ý tên đề tài, đặc tả module và đề cương chi tiết 4 chương.
- `start.ps1`: Script khởi chạy đồng thời Backend (port `8000`) và Frontend (port `5173`).

## Hướng dẫn Chạy Nhanh (Windows PowerShell)

```powershell
# Cách 1: Chạy tự động cả Backend + Frontend
.\start.ps1

# Cách 2: Chạy thủ công từng terminal
# Terminal 1 (Backend):
cd backend
python -m uvicorn main:app --reload --port 8000

# Terminal 2 (Frontend):
cd frontend
npm.cmd run dev
```

Truy cập giao diện web tại `http://localhost:5173` và tài liệu Swagger API tại `http://127.0.0.1:8000/docs`.
