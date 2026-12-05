# BÁO CÁO KHÓA LUẬN TỐT NGHIỆP (BẢN ĐỀ XUẤT HOÀN CHỈNH)

> **Tên đề tài (Tiếng Việt):** Xây dựng hệ thống web tích hợp thông minh hỗ trợ quản lý, đặt vé thích ứng, giám sát hiện vật và thuyết minh tự động bằng Đồ thị Tri thức cho bảo tàng
>
> **Tên đề tài (Tiếng Anh):** *Building an Integrated Smart Web System for Adaptive Ticketing, Artifact Monitoring, and Knowledge Graph-Driven Tour Guidance in Museums*

---

## TÓM TẮT ĐỀ TÀI (ABSTRACT)

Trong bối cảnh chuyển đổi số ngành văn hóa – di sản, các bảo tàng truyền thống đang đối mặt với ba thách thức lớn: (1) ùn tắc cục bộ tại các phòng trưng bày trọng điểm vào giờ cao điểm, (2) giám sát an ninh hiện vật bằng camera CCTV còn thụ động, và (3) trải nghiệm thuyết minh một chiều, thiếu tương tác cá nhân hóa. 

Khóa luận này nghiên cứu và đề xuất thiết kế một **nền tảng web tích hợp thông minh theo kiến trúc 5 lớp** nhằm giải quyết đồng bộ bài toán quản lý vận hành và nâng cao trải nghiệm du khách. Hệ thống kết hợp năm trụ cột công nghệ: **(1) Thị giác máy tính (`YOLOv8` kết hợp `CLIP`)** để phát hiện, nhận diện hiện vật và cảnh báo xâm phạm vùng an toàn theo thời gian thực; **(2) Hệ thống đặt vé thích ứng (*Adaptive Ticketing*)** ứng dụng mô hình định giá động dựa trên mật độ và gợi ý lộ trình chống ùn tắc kèm mã QR; **(3) Phân tích hành vi và lưu lượng** thông qua bản đồ nhiệt 2D (*Heatmap*), thời gian dừng chân (*Dwell Time*) và dự báo chuỗi thời gian; **(4) Trợ lý tri thức `LLMGraph` (`GraphRAG`)** suy luận 2-hop trên Đồ thị Tri thức lịch sử để thuyết minh chính xác, giảm thiểu ảo giác ngôn ngữ; và **(5) Giao tiếp giọng nói rảnh tay (`Voice-to-Text` và `Text-to-Speech`)** trực tiếp trên trình duyệt web.

---

## PHẦN MỞ ĐẦU

### 1. Tính cấp thiết của đề tài

Các hệ thống quản lý bảo tàng hiện nay thường vận hành rời rạc: phần mềm bán vé tách biệt với hệ thống camera an ninh, dữ liệu lượt khách không được liên kết với mật độ thực tế trong từng phòng trưng bày, và công cụ thuyết minh chủ yếu là bảng chữ tĩnh hoặc thiết bị *Audio Guide* phát lặp lại. Cách tiếp cận này dẫn đến lãng phí nguồn lực vận hành và làm suy giảm chất lượng trải nghiệm của khách tham quan.

Việc nâng cấp từ bài toán quản lý bảo tàng cơ bản lên hệ thống web tích hợp AI đa phương thức giúp chuyển dịch mô hình vận hành từ **phản ứng thụ động** sang **dự báo và điều phối chủ động**. Bảng dưới đây tổng hợp sự khác biệt cốt lõi của bản nâng cấp:

| Trụ cột vận hành | Hệ thống truyền thống (Cơ bản) | Hệ thống đề xuất (Nâng cấp cao cấp) |
| :--- | :--- | :--- |
| **Giám sát hiện vật** | Camera CCTV ghi hình, bảo vệ quan sát thủ công | **AI Vision (`YOLOv8` + `CLIP`)** nhận diện từng bảo vật, hàng rào ảo chống chạm và truy xuất thông tin tức thì |
| **Đặt vé & Điều tiết** | Bán vé đồng giá theo ngày, dồn ứ giờ cao điểm | **Đặt vé thích ứng**: định giá động ($\pm 15\%$), dự báo thời gian chờ, gợi ý lộ trình tối ưu & Check-in QR |
| **Phân tích hành vi** | Đếm tổng số vé bán ra cuối ngày | **Heatmap 2D thời gian thực**, đo *Dwell Time*, luồng chuyển phòng và dự báo quá tải theo giờ |
| **Thuyết minh di sản** | Biển chỉ dẫn tĩnh hoặc Audio Guide bấm số | **Trợ lý `GraphRAG` (`LLM` + Knowledge Graph)** suy luận đa bước, trả lời có dẫn nguồn lịch sử |
| **Tương tác du khách** | Đọc văn bản hoặc nhập từ khóa thủ công | **Hỏi đáp giọng nói `Voice-to-Text` & `TTS`** rảnh tay ngay trên trình duyệt web |

### 2. Mục tiêu và nhiệm vụ nghiên cứu

**Mục tiêu tổng quát:** Thiết kế và xây dựng kiến trúc hệ thống web tích hợp thông minh cho bảo tàng, kết nối xuyên suốt dữ liệu từ cổng đặt vé, thị giác máy tính, phân tích đám đông đến trợ lý hỏi đáp tri thức bằng giọng nói.

**Các nhiệm vụ nghiên cứu cụ thể:**
1. Khảo sát hiện trạng bài toán bảo tàng thông minh (*Smart Museum*) và cơ sở lý thuyết của các mô hình AI liên quan (`YOLOv8`, `CLIP`, `Dynamic Pricing`, `Heatmap/Forecasting`, `GraphRAG`, `STT/TTS`).
2. Thiết kế kiến trúc tổng thể 5 lớp, cơ sở dữ liệu quan hệ, lược đồ Đồ thị Tri thức (*Ontology*) và giao thức API liên thông giữa các module.
3. Xây dựng 5 module chức năng cốt lõi và tích hợp thành một nền tảng Website thống nhất phục vụ đồng thời **Du khách** và **Ban quản lý**.
4. Thiết lập kịch bản thực nghiệm và bộ chỉ số định lượng (`mAP`, `MAPE`, `Faithfulness`, `WER`, độ trễ phản hồi) để đánh giá hiệu quả hệ thống.

### 3. Đối tượng và phạm vi nghiên cứu

- **Đối tượng nghiên cứu:** Quy trình quản lý vận hành bảo tàng (bán vé, điều phối luồng khách, bảo vệ hiện vật), tri thức lịch sử – hiện vật bảo tàng Việt Nam và các giải pháp tích hợp AI đa phương thức trên nền tảng web.
- **Phạm vi nghiên cứu:**
  - *Về dữ liệu:* Tập trung vào danh mục các bảo vật tiêu biểu qua các thời kỳ lịch sử Việt Nam (Đông Sơn, Lý – Trần, Lê Sơ, Triều Nguyễn) và không gian 6 phòng trưng bày mô phỏng.
  - *Về kỹ thuật:* Xây dựng hệ thống web Full-stack (Frontend React/TypeScript, Backend FastAPI/Python) tích hợp API thị giác máy tính, đặt vé thích ứng, phân tích lưu lượng, `GraphRAG` 2-hop và giao tiếp giọng nói `Web Speech API`.

### 4. Phương pháp nghiên cứu và Đóng góp của khóa luận

- **Phương pháp nghiên cứu:** Kết hợp giữa *nghiên cứu tài liệu lý thuyết*, *mô hình hóa toán học và thiết kế kiến trúc phần mềm*, *cài đặt nguyên mẫu hệ thống web* và *kiểm thử đánh giá theo kịch bản vận hành thực tế*.
- **Đóng góp chính:**
  1. Đề xuất kiến trúc tích hợp khép kín giữa **Thị giác AI → Tri thức GraphRAG** (nhìn thấy hiện vật là hỏi được ngay) và **Đặt vé QR → Phân tích lưu lượng thời gian thực**.
  2. Xây dựng mô hình đặt vé thích ứng kết hợp định giá động và tối ưu lộ trình tham quan ít ùn tắc.
  3. Chuẩn hóa quy trình `GraphRAG` 2-hop trên Đồ thị Tri thức lịch sử bảo tàng nhằm hạn chế hiện tượng ảo giác của mô hình ngôn ngữ lớn.

### 5. Bố cục báo cáo

Ngoài Phần Mở đầu, Kết luận và Tài liệu tham khảo, nội dung chính của báo cáo được tổ chức thành 4 chương:
- **Chương 1:** Tổng quan bài toán và Cơ sở lý thuyết.
- **Chương 2:** Phân tích và Thiết kế hệ thống web tích hợp thông minh.
- **Chương 3:** Triển khai và Tích hợp nền tảng Website.
- **Chương 4:** Kịch bản thực nghiệm, Đánh giá và Thảo luận.

---

## CHƯƠNG 1: TỔNG QUAN BÀI TOÁN VÀ CƠ SỞ LÝ THUYẾT

### 1.1. Tổng quan về Bảo tàng thông minh (*Smart Museum*)

Bảo tàng thông minh (*Smart Museum*) là mô hình ứng dụng công nghệ số (IoT, Trí tuệ nhân tạo, Dữ liệu lớn và Nền tảng Web/Mobile) để số hóa đồng bộ cả **công tác bảo tồn – quản trị hậu trường** lẫn **trải nghiệm tương tác tiền trường**. Các nghiên cứu quốc tế chỉ ra rằng việc cá nhân hóa lộ trình và thuyết minh tương tác giúp tăng thời gian gắn kết (*engagement*) của khách tham quan thêm 30%–45%, trong khi điều tiết vé theo khung giờ giúp giảm đáng kể áp lực lên hạ tầng vật lý của phòng trưng bày.

### 1.2. Thị giác máy tính trong phát hiện vật thể và giám sát hiện vật

- **Phát hiện vật thể thời gian thực (`YOLO` / `RT-DETR`):** Các bộ dò một giai đoạn (*one-stage detector*) như `YOLOv8` cho phép xác định đồng thời tọa độ khung bao (*bounding box*) và nhãn lớp của nhiều đối tượng (khách tham quan, bệ trưng bày, hiện vật) với tốc độ cao ($\ge 30\text{ FPS}$), phù hợp cho luồng camera giám sát liên tục.
- **Nhận diện ngữ nghĩa đa phương thức (`CLIP`):** Mô hình *Contrastive Language-Image Pre-training* ánh xạ ảnh và văn bản vào cùng không gian vector, cho phép nhận diện hoặc đối sánh đặc trưng hiện vật mà không cần huấn luyện lại toàn bộ mạng khi bổ sung hiện vật mới.
- **Bài toán vùng bảo vệ (*Virtual Fence / ROI Intrusion*):** Bằng cách xác định vùng đa giác an toàn quanh hiện vật (ví dụ bán kính $80\text{ cm}$), hệ thống tính khoảng cách giữa điểm chân/tay của khách và ranh giới hiện vật để phát cảnh báo sớm trước khi xảy ra tiếp xúc vật lý.

### 1.3. Đặt vé thích ứng (*Adaptive Ticketing*) và điều tiết luồng khách

Đặt vé thích ứng là sự kết hợp giữa **quản lý khung giờ (*Time-Slot Management*)** và **định giá động (*Dynamic Pricing*)**:
- Khi nhu cầu tập trung vào khung giờ cao điểm (ví dụ 10:00–12:00), hệ số giá tăng nhẹ để dịch chuyển nhóm khách linh hoạt về khung giờ thấp điểm (08:00–10:00 hoặc 15:30–17:30) có mức giá ưu đãi.
- Đồng thời, hệ thống kết hợp dữ liệu mật độ hiện tại của từng phòng để sinh lộ trình tham quan cá nhân hóa, tránh hiện tượng "nút cổ chai" tại một phòng duy nhất.

### 1.4. Phân tích hành vi khách tham quan và dự báo lưu lượng

- **Bản đồ nhiệt (*Heatmap*):** Biểu diễn phân bố mật độ không gian của khách trên mặt bằng 2D bằng hàm mật độ hạt nhân (*Kernel Density Estimation*) hoặc tổng hợp vùng lưới.
- **Chỉ số hành vi (*Dwell Time* & *Transition Flow*):** *Dwell Time* phản ánh mức độ hấp dẫn của từng hiện vật; *Transition Flow* biểu diễn xác suất khách di chuyển từ phòng $i$ sang phòng $j$, làm cơ sở bố trí lại không gian trưng bày.
- **Dự báo chuỗi thời gian:** Các mô hình như `Prophet` hoặc mạng hồi tiếp `LSTM` sử dụng dữ liệu lịch sử theo giờ, ngày trong tuần và lượng vé đặt trước để dự báo đỉnh lưu lượng nhằm chủ động phân công hướng dẫn viên.

### 1.5. Mô hình Ngôn ngữ Lớn (`LLM`), Đồ thị Tri thức và `GraphRAG`

Các hệ thống `RAG` (*Retrieval-Augmented Generation*) truyền thống chỉ tìm kiếm các đoạn văn bản rời rạc dựa trên độ tương đồng vector, nên thường bỏ sót mối liên hệ bắc cầu giữa các sự kiện lịch sử. **GraphRAG** khắc phục hạn chế này bằng cách lưu trữ tri thức dưới dạng **Đồ thị Tri thức** $G = (V, E)$, nơi $V$ là tập thực thể và $E$ là tập quan hệ có ngữ nghĩa:
1. Trích xuất thực thể hạt giống (*Seed Entities*) từ câu hỏi của du khách.
2. Duyệt đồ thị con lân cận $k$-hop (thường $k = 2$) để thu thập toàn bộ các bộ ba tri thức (*triples*) liên quan.
3. Đưa đồ thị con vào ngữ cảnh nhắc (*prompt*) của `LLM` để tổng hợp câu trả lời tự nhiên nhưng bị ràng buộc chặt vào sự thật lịch sử (*Grounded Generation*).

### 1.6. Công nghệ hỏi đáp giọng nói (`Voice-to-Text` và `TTS`)

Để tạo trải nghiệm rảnh tay khi du khách đang đứng trước hiện vật, hệ thống tích hợp **Nhận diện giọng nói tự động (`ASR / STT`)** qua `Web Speech API` (độ trễ thấp ngay trên trình duyệt) hoặc `Whisper / PhoWhisper` (tối ưu tiếng Việt trong môi trường có tạp âm). Kết quả văn bản sau khi đi qua `GraphRAG` được phát lại bằng công nghệ **Tổng hợp tiếng nói (`Text-to-Speech`)**, đóng vai trò như một hướng dẫn viên ảo cá nhân hóa.

---

## CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG WEB TÍCH HỢP THÔNG MINH

### 2.1. Phân tích yêu cầu hệ thống

#### Yêu cầu chức năng
- **Nhóm chức năng cho Du khách (Front-of-House):**
  - Xem khung giờ trống theo thời gian thực, giá vé thích ứng, thời gian chờ dự kiến và đặt vé nhận mã QR điện tử.
  - Nhận lộ trình tham quan gợi ý theo sở thích cá nhân (Đông Sơn, Triều đại Phong kiến, Gốm sứ – Mỹ thuật).
  - Tải ảnh hoặc dùng camera/webcam nhận diện hiện vật và chuyển thẳng sang hỏi đáp chi tiết.
  - Hỏi đáp lịch sử – hiện vật bằng văn bản hoặc giọng nói tiếng Việt/tiếng Anh kèm chế độ đọc thuyết minh tự động.
- **Nhóm chức năng cho Ban Quản lý Bảo tàng (Back-of-House):**
  - Theo dõi các luồng Camera AI phát hiện vật thể và nhận cảnh báo xâm phạm vùng bảo vệ hiện vật.
  - Quản lý cổng Check-in QR tự động, cập nhật tức thì sĩ số khách trong bảo tàng.
  - Quan sát bản đồ nhiệt 2D, biểu đồ lưu lượng thực tế vs. dự báo AI, bảng xếp hạng thời gian dừng chân và nhận khuyến nghị điều phối nhân sự khi phòng vượt ngưỡng 80% sức chứa.
  - Tra cứu, kiểm tra trực quan Đồ thị Tri thức và các bộ ba suy luận của trợ lý AI.

#### Yêu cầu phi chức năng
- **Hiệu năng & Độ trễ:** API phản hồi nghiệp vụ dưới $200\text{ ms}$; truy vấn `GraphRAG` cục bộ dưới $500\text{ ms}$; suy luận thị giác đạt tốc độ thời gian thực.
- **Độ tin cậy tri thức:** Câu trả lời của trợ lý phải dẫn xuất từ Đồ thị Tri thức đã kiểm chứng, không tự suy diễn sai lệch niên đại hoặc sự kiện lịch sử.
- **Tính khả dụng & Mở rộng:** Kiến trúc tách biệt Frontend – Backend RESTful API, dễ dàng thay thế hoặc nâng cấp từng mô hình AI mà không ảnh hưởng toàn hệ thống.

### 2.2. Kiến trúc tổng thể 5 lớp

Hệ thống được thiết kế theo kiến trúc phân lớp lỏng lẻo (*Layered Modular Architecture*), bảo đảm luồng dữ liệu khép kín từ thiết bị đầu cuối đến giao diện người dùng:

```mermaid
flowchart TD
    L1["Lớp 1: Thu thập Biên (Camera CCTV, Webcam, Cổng QR, Micro STT)"]
    L2["Lớp 2: Lõi AI (Vision YOLOv8+CLIP, Crowd Heatmap, GraphRAG 2-hop, Speech)"]
    L3["Lớp 3: Dữ liệu & Tri thức (Knowledge Graph, Bookings Store, Metrics)"]
    L4["Lớp 4: Nghiệp vụ & API Gateway (FastAPI REST, Dynamic Pricing, Alert Dispatcher)"]
    L5["Lớp 5: Website Tích hợp (Cổng Du khách & Dashboard Quản trị React/TS)"]

    L1 --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
    L5 -->|"Tương tác & Phản hồi"| L4
```

### 2.3. Thiết kế chi tiết 5 Module cốt lõi

#### Module 1: Giám sát hiện vật & Phát hiện vật thể (*Museum Vision AI*)
- **Đầu vào:** Khung hình từ Camera bảo tàng (CCTV), Webcam trực tiếp hoặc ảnh tải lên từ thiết bị của khách.
- **Xử lý:**
  1. Phát hiện đồng thời các lớp đối tượng: `artifact` (hiện vật), `visitor` (khách tham quan), `restricted_zone` (vùng bảo vệ).
  2. Khớp đặc trưng `CLIP` để ánh xạ khung bao hiện vật về mã định danh chuẩn `artifact_id` trong cơ sở dữ liệu.
  3. Kiểm tra khoảng cách an toàn $d$ giữa khách và hiện vật so với bán kính bảo vệ $R_{\text{zone}}$ (mặc định $70\text{–}100\text{ cm}$):
     - $d \ge R_{\text{zone}}$: Trạng thái `SAFE` (An toàn).
     - $0.5 R_{\text{zone}} \le d < R_{\text{zone}}$: Trạng thái `WARNING` (Tiến sát vạch an toàn).
     - $d < 0.5 R_{\text{zone}}$: Trạng thái `ALERT` (Cảnh báo chạm hiện vật, kích hoạt loa nhắc & thông báo bảo vệ).
- **Liên thông:** Mỗi đối tượng `artifact` phát hiện được gắn nút **"Hỏi GraphRAG"**, truyền `artifact_id` trực tiếp sang Module 4.

#### Module 2: Đặt vé thích ứng & Check-in QR (*Smart Adaptive Ticketing*)
Hệ thống chia ngày tham quan thành các khung giờ (*Time Slots*) có sức chứa giới hạn $C_{\text{slot}}$. Giá vé thực tế $P_{\text{final}}$ và chỉ số thoải mái $S_{\text{comfort}}$ được tính động theo tỷ lệ lấp đầy $r = N_{\text{booked}} / C_{\text{slot}}$:

$$P_{\text{final}} = \text{round}_{1000}\!\left(P_{\text{base}} \times \alpha_{\text{visitor}} \times \beta_{\text{crowd}}(r)\right)$$

Trong đó hệ số loại khách $\alpha_{\text{visitor}} \in \{1.0\text{ (Người lớn)},\ 0.65\text{ (Sinh viên)},\ 0.45\text{ (Trẻ em)},\ 1.45\text{ (VIP)}\}$, và hệ số điều tiết mật độ $\beta_{\text{crowd}}(r)$ được xác định theo hàm phân đoạn:

$$\beta_{\text{crowd}}(r) = \begin{cases} 0.85 & \text{nếu } r < 0.45 \text{ (Ưu đãi giảm 15\% giờ thấp điểm)} \\ 1.00 & \text{nếu } 0.45 \le r \le 0.80 \text{ (Giá tiêu chuẩn)} \\ 1.15 & \text{nếu } r > 0.80 \text{ (Phụ thu +15\% giờ cao điểm)} \end{cases}$$

Thời gian chờ dự kiến tại cổng $W$ (phút) và điểm thoải mái $S_{\text{comfort}} \in [12, 98]$ phục vụ việc chọn khung giờ **"AI Khuyên dùng"**:

$$W = \max\!\left(1, \operatorname{round}(26 \cdot r^2)\right), \qquad S_{\text{comfort}} = \operatorname{clamp}_{[12,98]}\!\left(\operatorname{round}((1 - 0.85r)\cdot 100)\right)$$

Sau khi xác nhận đặt vé, hệ thống sinh mã vé duy nhất (`MUS-2026-XXXX`), mã hóa vào chuỗi `QR Payload` và tự động sắp xếp lộ trình tham quan ưu tiên các phòng đúng chủ đề và có tỷ lệ lấp đầy thấp nhất tại thời điểm hiện tại.

#### Module 3: Phân tích hành vi & Lưu lượng khách (*Visitor & Crowd Analytics*)
- **Mật độ phòng trưng bày:** Với mỗi phòng $g$, tỷ lệ chiếm dụng $O_g = \frac{n_g}{C_g} \times 100\%$ phân loại trạng thái: `OPTIMAL` ($< 65\%$), `BUSY` ($65\%\text{–}79\%$) và `CONGESTED` ($\ge 80\%$).
- **Cảnh báo điều phối tự động:** Khi $O_g \ge 80\%$, bộ phát cảnh báo (*Alert Dispatcher*) sinh thông báo kèm khuyến nghị hành động cụ thể (ví dụ: điều nhân sự phân luồng và đẩy gợi ý sang phòng đang thông thoáng trên cổng đặt vé).
- **Trực quan hóa:** Kết hợp mặt bằng 2D phủ lớp Heatmap cường độ cao/trung bình, mũi tên lưu lượng chuyển phòng (`lượt/giờ`), biểu đồ đường so sánh *Lưu lượng thực tế vs. Dự báo AI* và biểu đồ cột *Thời gian dừng chân trung bình theo bảo vật*.

#### Module 4: Đồ thị Tri thức & Trợ lý `LLMGraph` (*GraphRAG 2-hop*)

Lược đồ Đồ thị Tri thức (*Ontology*) gồm 6 loại thực thể và 7 loại quan hệ cốt lõi:

| Thành phần | Ký hiệu / Loại | Ví dụ trong hệ thống |
| :--- | :--- | :--- |
| **Thực thể (Nodes)** | `artifact`, `dynasty`, `person`, `event`, `material`, `gallery` | *Trống đồng Ngọc Lũ*, *Triều Nguyễn*, *Vua Minh Mạng*, *Cách mạng Tháng Tám 1945*, *Vàng ròng 10 tuổi*, *Phòng Đông Sơn (B1)* |
| **Quan hệ (Edges)** | `THUỘC_TRIỀU_ĐẠI`, `TRƯNG_BÀY_TẠI`, `LIÊN_QUAN_NHÂN_VẬT`, `GẮN_VỚI_SỰ_KIỆN`, `CHẾ_TÁC_TỪ`, `SÁNG_LẬP`, `KẾ_THỪA_BỞI` | *(Ấn vàng Hoàng đế chi bảo)* —`[LIÊN_QUAN_NHÂN_VẬT]`→ *(Vua Bảo Đại)* —`[GẮN_VỚI_SỰ_KIỆN]`→ *(Cách mạng Tháng Tám 1945)* |

Minh họa một nhánh đồ thị con (*Subgraph*) phục vụ suy luận 2-hop:

```mermaid
flowchart LR
    A["Ấn vàng Hoàng đế chi bảo (Hiện vật)"] -->|"THUỘC_TRIỀU_ĐẠI"| D["Triều Nguyễn"]
    A -->|"LIÊN_QUAN_NHÂN_VẬT"| P1["Vua Minh Mạng"]
    A -->|"LIÊN_QUAN_NHÂN_VẬT"| P2["Vua Bảo Đại"]
    P2 -->|"GẮN_VỚI_SỰ_KIỆN"| E1["Cách mạng Tháng Tám 1945"]
    A -->|"TRƯNG_BÀY_TẠI"| G1["Phòng Di Sản Triều Nguyễn (C1)"]
    C["Cửu Đỉnh Huế (Hiện vật)"] -->|"THUỘC_TRIỀU_ĐẠI"| D
    C -->|"GẮN_VỚI_SỰ_KIỆN"| E2["Di sản Tư liệu UNESCO"]
```

**Thuật toán truy xuất `GraphRAG`:**
1. Chuẩn hóa tiếng Việt (hỗ trợ cả có dấu và không dấu) và khớp từ khóa/bí danh để xác định tập nút hạt giống $V_{\text{seed}}$.
2. Thực hiện duyệt tìm kiếm theo chiều rộng 2 bước (**2-hop BFS**) trên danh sách cạnh $E$ để thu được tập nút $V_{\text{sub}}$ và tập bộ ba tri thức có giải thích (*Triples + Facts*).
3. Tổng hợp câu trả lời bám sát đồ thị con (hoạt động độc lập bằng bộ tổng hợp ngữ nghĩa cục bộ hoặc tùy chọn kết hợp `LLM API` với ngữ cảnh đồ thị), trả về kèm danh sách *Triples* và câu hỏi gợi ý tiếp theo.

#### Module 5: Giao tiếp Giọng nói `Voice-to-Text` & `TTS`

Luồng tương tác giọng nói rảnh tay giữa Du khách, Trình duyệt và Máy chủ `GraphRAG` được mô tả qua biểu đồ tuần tự sau:

```mermaid
sequenceDiagram
    actor Visitor as Du khách
    participant UI as Trình duyệt (Web Speech STT/TTS)
    participant API as Backend FastAPI
    participant KG as GraphRAG 2-hop Engine

    Visitor->>UI: Nhấn Micro và nói câu hỏi (vi-VN / en-US)
    UI-->>Visitor: Hiển thị phụ đề tức thì (Interim Transcript)
    UI->>API: POST /api/graphrag/query (question, artifact_id)
    API->>KG: Trích xuất thực thể & Duyệt BFS 2-hop
    KG-->>API: Câu trả lời dẫn nguồn + Tập Triples + Nút sáng
    API-->>UI: Trả kết quả JSON
    UI-->>Visitor: Hiển thị câu trả lời, làm sáng Đồ thị & Đọc giọng nói (TTS)
```

### 2.4. Thiết kế Cơ sở dữ liệu & Danh mục API chính

Sơ đồ thực thể – liên kết (*ER Diagram*) cho lớp dữ liệu nghiệp vụ và giám sát của bảo tàng:

```mermaid
erDiagram
    GALLERY ||--o{ ARTIFACT : "chứa"
    ARTIFACT ||--o{ VISION_ALERT : "phát_sinh"
    TIME_SLOT ||--o{ BOOKING : "nhận_đặt"
    GALLERY {
        string id PK
        string code
        string name
        int floor
        int capacity
        int current_occupancy
        float avg_dwell_minutes
    }
    ARTIFACT {
        string id PK
        string name
        string era
        string dynasty
        string material
        string gallery_id FK
        int zone_radius_cm
    }
    TIME_SLOT {
        string id PK
        string label
        int capacity
        int booked
        int base_price
    }
    BOOKING {
        string ticket_code PK
        string visitor_name
        string visit_date
        string slot_id FK
        string visitor_type
        int quantity
        int total_price
        boolean checked_in
    }
    VISION_ALERT {
        string id PK
        string artifact_id FK
        string camera_name
        string safety_status
        int distance_cm
        datetime created_at
    }
```

**Các nhóm API RESTful cốt lõi:**
- `GET /api/overview` — Trả về chỉ số KPI toàn hệ thống, bảng đối chiếu nâng cấp và kiến trúc 5 lớp.
- `POST /api/vision/analyze` — Phân tích khung hình (Camera demo, Webcam hoặc ảnh tải lên), trả về khung bao và trạng thái an toàn.
- `GET /api/ticketing/slots`, `POST /api/ticketing/book`, `POST /api/ticketing/checkin` — Định giá động, phát hành vé QR và check-in cập nhật sĩ số.
- `GET /api/analytics/realtime` — Dữ liệu Heatmap mặt bằng, luồng chuyển phòng, chuỗi thời gian dự báo và cảnh báo quá tải.
- `GET /api/graph`, `POST /api/graphrag/query` — Trả về toàn bộ Đồ thị Tri thức và thực thi truy vấn `GraphRAG` 2-hop.

---

## CHƯƠNG 3: TRIỂN KHAI VÀ TÍCH HỢP NỀN TẢNG WEBSITE

### 3.1. Công nghệ và môi trường triển khai

- **Backend & AI Service:** Python 3.13, `FastAPI`, `Uvicorn`, `Pydantic`. Lõi xử lý đồ thị sử dụng cấu trúc dữ liệu đồ thị trong bộ nhớ kết hợp chuẩn hóa văn bản tiếng Việt `unicodedata`, sẵn sàng mở rộng sang `Neo4j` hoặc kết hợp `LLM` ngoài qua REST API.
- **Frontend Website:** `React`, `TypeScript`, `Vite`, `Tailwind CSS` với giao diện chuyên biệt cho bảo tàng (tông nền tối *Obsidian* kết hợp điểm nhấn vàng cổ điển).
- **Trực quan hóa & Đa phương thức:** `Recharts` (biểu đồ lưu lượng và thời gian dừng chân), `SVG` tương tác (bản đồ nhiệt 2D và Đồ thị Tri thức), `qrcode.react` (sinh mã QR vé điện tử), `Web Speech API` (`SpeechRecognition` & `speechSynthesis`) cho Voice-to-Text và Text-to-Speech.

### 3.2. Xây dựng bộ dữ liệu hiện vật và Đồ thị Tri thức lịch sử

Hệ thống chuẩn hóa dữ liệu của **6 phòng trưng bày** (từ Tầng 1 đến Tầng 2) và **8 bảo vật quốc gia / hiện vật tiêu biểu** trải dài các thời kỳ: *Trống đồng Ngọc Lũ* (Đông Sơn), *Chuông Vân Bản* (Thời Trần), *Bia Tiến sĩ Văn Miếu* & *Bình Gốm Hoa Lam Chu Đậu* (Lê Sơ), *Tượng Phật Quan Âm Nghìn Mắt Nghìn Tay* (Lê Trung Hưng), *Ấn vàng Hoàng đế chi bảo*, *Cửu Đỉnh Huế* và *Mộc Bản Triều Nguyễn* (Triều Nguyễn). Toàn bộ tri thức được ánh xạ thành **28 nút thực thể** và **38 cạnh quan hệ** có mô tả sự thật lịch sử đi kèm.

### 3.3. Tích hợp liên thông dữ liệu giữa các Module

Điểm khác biệt của kiến trúc tích hợp là các module không hoạt động cô lập mà chia sẻ ngữ cảnh trực tiếp:
1. **Luồng Vision → GraphRAG:** Khi người dùng hoặc camera phát hiện một hiện vật (ví dụ *Ấn vàng Hoàng đế chi bảo*), thao tác chọn **"Hỏi GraphRAG"** tự động điều hướng sang màn hình Trợ lý, kích hoạt truy vấn `artifact_id` tương ứng và làm sáng toàn bộ các nút liên quan (*Vua Minh Mạng*, *Vua Bảo Đại*, *Cách mạng Tháng Tám 1945*) trên đồ thị.
2. **Luồng Ticketing → Analytics:** Mỗi vé được tạo mới làm cập nhật mật độ lấp đầy khung giờ và thay đổi mức giá động; khi thực hiện Check-in QR tại cổng, sĩ số thực tế tại *Sảnh Chính (A0)* và bảng KPI tổng quan được cộng dồn ngay lập tức.

### 3.4. Tổ chức giao diện Website (5 Phân khu chức năng)

Website được tổ chức theo cấu trúc thanh điều hướng bên trái kết hợp thanh trạng thái trực tiếp phía trên, gồm 5 phân khu:
1. **Tổng quan & Kiến trúc:** Hiển thị KPI vận hành tức thời, bảng so sánh bản nâng cấp và sơ đồ 5 lớp.
2. **Thị giác AI & Phát hiện Vật thể:** Chuyển đổi linh hoạt giữa *Camera Bảo tàng*, *Webcam Trực tiếp* và *Tải ảnh Hiện vật*; hiển thị khung bao theo màu sắc phân loại và thanh kiểm tra đối tượng.
3. **Đặt vé Thông minh:** Chọn đối tượng vé, chủ đề quan tâm, khung giờ có nhãn *AI Khuyên dùng*, xem lộ trình tối ưu, sinh thẻ vé QR và mô phỏng cổng quét Check-in.
4. **Phân tích Hành vi & Lưu lượng:** Sơ đồ mặt bằng bảo tàng 2D tương tác kèm Heatmap, luồng di chuyển, cảnh báo quá tải và 2 biểu đồ `Recharts`.
5. **Trợ lý `LLMGraph` & Voice-to-Text:** Chia đôi màn hình giữa *Đồ thị Tri thức tương tác* (nhấn nút để hỏi) và *Khung hội thoại giọng nói STT/TTS* (hỗ trợ VI/EN, xem chi tiết các bộ ba tri thức đã suy luận).

---

## CHƯƠNG 4: KỊCH BẢN THỰC NGHIỆM, ĐÁNH GIÁ VÀ THẢO LUẬN

### 4.1. Kịch bản kiểm thử và bộ tiêu chí đánh giá (KPIs)

Để kiểm chứng tính khả thi và hiệu quả của hệ thống trước hội đồng, khóa luận xây dựng 4 kịch bản thực nghiệm tương ứng với từng module và bộ tiêu chí đánh giá mục tiêu:

| Kịch bản | Mục tiêu kiểm thử | Chỉ số đo lường (Metrics) | Ngưỡng mục tiêu |
| :--- | :--- | :--- | :--- |
| **KB1: Giám sát AI Vision** | Phát hiện đúng hiện vật, khách và vi phạm vùng bảo vệ ($< 80\text{ cm}$) | `mAP@0.5`, Độ trễ suy luận, `FPS` | `mAP ≥ 88%`, `≥ 25 FPS` |
| **KB2: Đặt vé thích ứng** | Kiểm tra công thức định giá động & khả năng giảm tải giờ cao điểm | Thời gian chờ trung bình, Tỷ lệ cân bằng tải | Giảm `20%–30%` thời gian chờ |
| **KB3: Dự báo & Heatmap** | Đánh giá độ khớp dự báo lưu lượng theo giờ và phát hiện phòng $\ge 80\%$ | `MAE`, `MAPE`, Thời gian phát cảnh báo | `MAPE < 10%`, Cảnh báo `< 1 giây` |
| **KB4: GraphRAG & Voice** | So sánh câu hỏi đa bước (2-hop) và tốc độ nhận diện giọng nói tiếng Việt | `Faithfulness`, `Answer Relevance`, `WER` | `Faithfulness ≥ 92%`, `WER < 12%` |

### 4.2. Phân tích so sánh phương pháp hỏi đáp (`GraphRAG` vs. `RAG thuần` vs. `LLM thuần`)

Một trong những đóng góp học thuật trọng tâm của đề tài là chứng minh ưu thế của kiến trúc `GraphRAG` trong miền tri thức lịch sử – bảo tàng:

| Tiêu chí so sánh | `LLM thuần` (Không truy xuất) | `RAG thuần` (Vector Chunking) | `GraphRAG` (Đề xuất trong khóa luận) |
| :--- | :--- | :--- | :--- |
| **Độ chính xác niên đại & số liệu** | Dễ bị ảo giác (*hallucination*) khi hỏi chi tiết hẹp | Tốt với câu hỏi tra cứu 1 đoạn văn đơn lẻ | **Rất cao** — ràng buộc trực tiếp vào thực thể & cạnh đã kiểm chứng |
| **Câu hỏi suy luận đa bước (Multi-hop)** | Kém nếu thiếu ngữ cảnh liên kết | Hạn chế do thông tin bị chia cắt qua nhiều đoạn tài liệu | **Vượt trội** — duyệt 2-hop nối trực tiếp Hiện vật ↔ Nhân vật ↔ Sự kiện |
| **Khả năng giải thích (*Explainability*)** | Không rõ căn cứ trả lời | Chỉ trả về đoạn văn bản thô | **Minh bạch** — hiển thị rõ từng *Knowledge Triple* và nhánh đồ thị |

### 4.3. Thảo luận ưu điểm, hạn chế và giải pháp khắc phục

- **Ưu điểm nổi bật:**
  - Giải quyết trọn vẹn chu trình vận hành bảo tàng trên một nền tảng web thống nhất thay vì các phần mềm rời rạc.
  - Kiến trúc `GraphRAG` kết hợp giao diện đồ thị trực quan giúp du khách không chỉ "nghe đáp án" mà còn khám phá được bức tranh liên kết giữa các triều đại lịch sử.
  - Tích hợp `Voice-to-Text` và `TTS` ngay trên trình duyệt giúp giảm chi phí đầu tư phần cứng Audio Guide chuyên dụng cho bảo tàng.
- **Hạn chế còn tồn tại & Hướng khắc phục:**
  - *Độ chính xác `Web Speech API` trong môi trường đông người:* Khi bảo tàng ồn, nhận diện giọng nói trên trình duyệt có thể tăng tỷ lệ lỗi từ (`WER`). *Giải pháp:* Tích hợp mô hình `PhoWhisper` kết hợp bộ lọc nhiễu âm thanh phía server hoặc micro định hướng.
  - *Ước lượng khoảng cách từ 1 camera đơn (2D):* Dễ bị che khuất khi khách đứng thành đám đông. *Giải pháp:* Kết hợp hiệu chuẩn ma trận phối cảnh (*Homography*) hoặc tích hợp cảm biến chiều sâu LiDAR/Camera kép tại các bảo vật cấp độ 1.
  - *Quy mô dữ liệu thực nghiệm:* Bộ tri thức hiện tại phù hợp mức nguyên mẫu nghiên cứu; khi triển khai ở bảo tàng cấp quốc gia cần chuyển kho lưu trữ đồ thị sang `Neo4j` để tối ưu truy vấn hàng chục nghìn thực thể.

---

## KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### Kết luận
Khóa luận đã trình bày có hệ thống từ cơ sở lý thuyết, phân tích thiết kế kiến trúc 5 lớp đến đặc tả chi tiết 5 module cho đề tài *"Xây dựng hệ thống web tích hợp thông minh hỗ trợ quản lý, đặt vé thích ứng, giám sát hiện vật và thuyết minh tự động bằng Đồ thị Tri thức cho bảo tàng"*. Kết quả cho thấy việc kết hợp Thị giác máy tính, Định giá động, Phân tích Heatmap và `GraphRAG` đa phương thức mang lại bước nhảy vọt về cả hiệu quả quản trị vận hành lẫn trải nghiệm văn hóa cho khách tham quan.

### Hướng phát triển tương lai
1. **Định vị trong nhà (*Indoor Positioning*):** Tích hợp Bluetooth Low Energy (`BLE Beacon`) hoặc `UWB` để tự động kích hoạt thuyết minh khi du khách bước tới trước từng tủ trưng bày.
2. **Trải nghiệm Thực tế tăng cường (`WebAR`):** Phục dựng mô hình 3D các hiện vật bị hư hại hoặc hoa văn chìm (như mặt Trống đồng Ngọc Lũ) ngay trên camera điện thoại của khách.
3. **Đa ngôn ngữ tự động:** Mở rộng lõi `GraphRAG` và `STT/TTS` sang nhiều ngôn ngữ quốc tế (Anh, Nhật, Hàn, Pháp) phục vụ du khách nước ngoài.

---

## TÀI LIỆU THAM KHẢO

1. Redmon, J., Divvala, S., Girshick, R., & Farhadi, A. (2016). *You Only Look Once: Unified, Real-Time Object Detection*. Proceedings of the IEEE Conference on Computer Vision and Pattern Recognition (CVPR).
2. Jocher, G., Chaurasia, A., & Qiu, J. (2023). *Ultralytics YOLOv8*. GitHub Repository.
3. Radford, A., et al. (2021). *Learning Transferable Visual Models From Natural Language Supervision (CLIP)*. International Conference on Machine Learning (ICML).
4. Edge, D., Trinh, H., Cheng, N., Bradley, J., Chao, A., Mody, A., Truitt, S., & Larson, J. (2024). *From Local to Global: A Graph RAG Approach to Query-Focused Summarization*. Microsoft Research.
5. Lewis, P., et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*. Advances in Neural Information Processing Systems (NeurIPS).
6. Radford, A., Kim, J. W., Xu, T., Brockman, G., McLeavey, C., & Sutskever, I. (2023). *Robust Speech Recognition via Large-Scale Weak Supervision (Whisper)*. ICML.
7. Taylor, S. J., & Letham, B. (2018). *Forecasting at Scale (Prophet)*. The American Statistician, 72(1), 37–45.
8. Chianese, A., & Piccialli, F. (2014). *Designing a Smart Museum: When Cultural Heritage Joins IoT*. Eighth International Conference on Next Generation Mobile Apps, Services and Technologies.
9. Tallon, A. V., & Walker, L. (2008). *Digital Technologies and the Museum Experience: Handheld Guides and Other Media*. AltaMira Press.
10. UNESCO (2009, 2011, 2024). *Memory of the World Register — Woodblocks of Nguyen Dynasty, Stone Stele Records of Royal Examinations, Castings on the Nine Dynastic Urns*.
