#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build a complete ICTU-formatted LaTeX graduation report project for SmartMuseum
covering ALL 5 modules and every AI model actually used in the repository.
"""

from pathlib import Path
import sys

# CẢNH BÁO: các tệp chuong/*.tex, tu_viet_tat.tex và tai_lieu.bib đã được viết lại thủ công
# (bản đầy đủ). Chạy script này sẽ GHI ĐÈ về bản cũ. Bản cũ được lưu ở _backup_truoc_viet_lai/.
if "--force" not in sys.argv:
    sys.exit("generate_report.py: đã tắt để tránh ghi đè báo cáo mới. Thêm --force nếu thật sự muốn tạo lại bản cũ.")

PROJECT_DIR = Path(r"f:\SmartMuseum\report_ictu")
for sub in ("bia", "chuong", "Tai_lieu_tham_khao", "Figures"):
    (PROJECT_DIR / sub).mkdir(parents=True, exist_ok=True)

MAIN_TEX = r"""\documentclass[12pt,a4paper,oneside]{report}
\usepackage[utf8]{vietnam}
\usepackage{mathptmx}
\usepackage{amsmath,amssymb,amsfonts}
\usepackage{graphicx}
\usepackage{float}
\usepackage{booktabs}
\usepackage{array}
\usepackage{longtable}
\usepackage{multirow}
\usepackage{xcolor}
\usepackage{tikz}
\usepackage{fancyhdr}
\usepackage{geometry}
\usepackage{setspace}
\usepackage{caption}
\usepackage{hyperref}

\geometry{
  a4paper,
  left=3.0cm,
  right=2.0cm,
  top=2.0cm,
  bottom=2.0cm
}

\hypersetup{
  colorlinks=true,
  linkcolor=black,
  citecolor=black,
  urlcolor=blue
}

\setstretch{1.3}
\captionsetup[table]{position=top, labelfont=bf}
\captionsetup[figure]{position=bottom, labelfont=bf}

\pagestyle{fancy}
\fancyhf{}
\chead{\thepage}
\renewcommand{\headrulewidth}{0pt}

\fancypagestyle{plain}{
  \fancyhf{}
  \chead{\thepage}
  \renewcommand{\headrulewidth}{0pt}
}

\begin{document}

% --- TRANG BÌA (KHÔNG ĐÁNH SỐ) ---
\pagenumbering{gobble}
\input{bia/bia_chinh}
\clearpage
\input{bia/bia_phu}
\clearpage

% --- PHẦN ĐẦU (SỐ LA MÃ) ---
\pagenumbering{roman}
\setcounter{page}{1}
\input{chuong/loi_cam_doan}
\clearpage
\input{chuong/loi_cam_on}
\clearpage
\input{chuong/tu_viet_tat}
\clearpage

\tableofcontents
\clearpage
\listoftables
\clearpage
\listoffigures
\clearpage

% --- NỘI DUNG CHÍNH (SỐ Ả RẬP) ---
\pagenumbering{arabic}
\setcounter{page}{1}

\input{chuong/chuong_1}
\clearpage
\input{chuong/chuong_2}
\clearpage
\input{chuong/chuong_3}
\clearpage
\input{chuong/chuong_4}
\clearpage
\input{chuong/chuong_5}
\clearpage

% --- TÀI LIỆU THAM KHẢO ---
\renewcommand{\bibname}{TÀI LIỆU THAM KHẢO}
\addcontentsline{toc}{chapter}{TÀI LIỆU THAM KHẢO}
\bibliographystyle{abbrv}
\bibliography{Tai_lieu_tham_khao/tai_lieu}
\clearpage

% --- NHẬN XÉT CỦA GIÁO VIÊN HƯỚNG DẪN ---
\input{chuong/nhan_xet_gvhd}

\end{document}
"""

BIA_CHINH = r"""\begin{titlepage}
\begin{tikzpicture}[remember picture,overlay]
  \draw[line width=2pt]
    ([xshift=2.6cm,yshift=-1.6cm]current page.north west)
    rectangle
    ([xshift=-1.6cm,yshift=1.6cm]current page.south east);
  \draw[line width=0.6pt]
    ([xshift=2.75cm,yshift=-1.75cm]current page.north west)
    rectangle
    ([xshift=-1.75cm,yshift=1.75cm]current page.south east);
\end{tikzpicture}

\centering
\vspace*{0.6cm}
{\large \textbf{ĐẠI HỌC THÁI NGUYÊN}\par}
{\large \textbf{TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG}\par}
\vspace{0.3cm}
\rule{5cm}{0.6pt}\par
\vspace{0.8cm}
{\large \textbf{[CẦN ĐIỀN: KHOA CÔNG NGHỆ THÔNG TIN]}\par}

\vspace{2.2cm}
{\LARGE \textbf{BÁO CÁO ĐỒ ÁN / KHÓA LUẬN TỐT NGHIỆP}\par}

\vspace{1.5cm}
{\Large \textbf{XÂY DỰNG HỆ THỐNG WEB TÍCH HỢP THÔNG MINH HỖ TRỢ QUẢN LÝ, ĐẶT VÉ, GIÁM SÁT HIỆN VẬT VÀ THUYẾT MINH TỰ ĐỘNG CHO BẢO TÀNG}\par}

\vspace{2.8cm}
\begin{tabular}{@{}p{5.5cm}p{8.0cm}@{}}
\textbf{Giảng viên hướng dẫn:} & [CẦN ĐIỀN: Học hàm/học vị, Họ và tên GVHD] \\[0.35cm]
\textbf{Sinh viên thực hiện:} & [CẦN ĐIỀN: Họ và tên sinh viên] \\[0.35cm]
\textbf{Lớp:} & [CẦN ĐIỀN: Tên lớp] \\[0.35cm]
\textbf{Mã sinh viên:} & [CẦN ĐIỀN: Mã sinh viên] \\[0.35cm]
\textbf{Chuyên ngành:} & [CẦN ĐIỀN: Tên chuyên ngành] \\
\end{tabular}

\vfill
{\large \textbf{Thái Nguyên, năm 2026}\par}
\vspace{0.5cm}
\end{titlepage}
"""

BIA_PHU = BIA_CHINH

LOI_CAM_DOAN = r"""\chapter*{LỜI CAM ĐOAN}
\addcontentsline{toc}{chapter}{LỜI CAM ĐOAN}

Em xin cam đoan rằng báo cáo Đồ án / Khóa luận tốt nghiệp với đề tài \textbf{``Xây dựng hệ thống web tích hợp thông minh hỗ trợ quản lý, đặt vé, giám sát hiện vật và thuyết minh tự động cho bảo tàng''} là công trình nghiên cứu và thực hiện của riêng em dưới sự hướng dẫn của [CẦN ĐIỀN: Họ và tên GVHD].

Các số liệu thực nghiệm, kết quả kiểm thử và nội dung phân tích trong báo cáo được thu thập và đối chiếu trung thực từ mã nguồn, hệ thống triển khai thực tế của đề tài. Các tài liệu tham khảo, mô hình và thư viện mã nguồn mở được sử dụng đều được trích dẫn rõ ràng theo đúng quy định học thuật.

Tỷ lệ trùng lặp qua phần mềm kiểm tra Turnitin: [CẦN ĐIỀN: X\%] (theo kết quả quét chính thức của nhà trường).

\vspace{1.2cm}
\hfill
\begin{minipage}{6cm}
\centering
\textit{Thái Nguyên, ngày ... tháng ... năm 2026}\\[0.2cm]
\textbf{Sinh viên thực hiện}\\[1.6cm]
[CẦN ĐIỀN: Họ và tên sinh viên]
\end{minipage}
"""

LOI_CAM_ON = r"""\chapter*{LỜI CẢM ƠN}
\addcontentsline{toc}{chapter}{LỜI CẢM ƠN}

Để hoàn thành báo cáo Đồ án / Khóa luận tốt nghiệp này, em xin bày tỏ lòng biết ơn chân thành tới Ban Giám hiệu, quý thầy cô Trường Đại học Công nghệ Thông tin và Truyền thông (ICTU) --- Đại học Thái Nguyên đã tận tình giảng dạy và trang bị cho em những kiến thức nền tảng quý báu trong suốt quá trình học tập.

Đặc biệt, em xin gửi lời cảm ơn sâu sắc tới [CẦN ĐIỀN: Học hàm/học vị, Họ và tên GVHD], người đã định hướng đề tài, tận tình chỉ bảo và góp ý chi tiết giúp em hoàn thiện cả phần xây dựng hệ thống phần mềm lẫn nội dung báo cáo khoa học.

Em cũng xin cảm ơn gia đình và bạn bè đã luôn động viên, hỗ trợ em trong quá trình nghiên cứu, thực nghiệm và hoàn thành khóa luận.

Mặc dù đã cố gắng hoàn thiện đề tài một cách nghiêm túc, báo cáo khó tránh khỏi những thiếu sót nhất định. Em rất mong nhận được ý kiến đóng góp quý báu từ quý thầy cô trong Hội đồng để đề tài được hoàn thiện hơn.

\vspace{1.0cm}
\hfill
\begin{minipage}{6cm}
\centering
\textbf{Sinh viên thực hiện}\\[1.6cm]
[CẦN ĐIỀN: Họ và tên sinh viên]
\end{minipage}
"""

TU_VIET_TAT = r"""\chapter*{DANH MỤC TỪ VIẾT TẮT}
\addcontentsline{toc}{chapter}{DANH MỤC TỪ VIẾT TẮT}

\begin{table}[H]
\centering
\begin{tabular}{|p{3.0cm}|p{11.5cm}|}
\hline
\textbf{Từ viết tắt} & \textbf{Giải nghĩa tiếng Anh / tiếng Việt} \\
\hline
AI & Artificial Intelligence -- Trí tuệ nhân tạo \\ \hline
API & Application Programming Interface -- Giao diện lập trình ứng dụng \\ \hline
ASR / STT & Automatic Speech Recognition / Speech-to-Text -- Nhận diện giọng nói thành văn bản \\ \hline
CCTV & Closed-Circuit Television -- Hệ thống camera giám sát \\ \hline
COCO & Common Objects in Context -- Bộ dữ liệu chuẩn 17 điểm khớp xương người \\ \hline
D1 & Cloudflare D1 -- Cơ sở dữ liệu quan hệ SQLite serverless trên biên \\ \hline
GraphRAG & Graph Retrieval-Augmented Generation -- Tạo sinh tăng cường truy xuất dựa trên Đồ thị Tri thức \\ \hline
HTTP & Hypertext Transfer Protocol -- Giao thức truyền tải siêu văn bản \\ \hline
ICTU & Trường Đại học Công nghệ Thông tin và Truyền thông (Đại học Thái Nguyên) \\ \hline
KDE & Kernel Density Estimation -- Ước lượng mật độ hạt nhân (bản đồ nhiệt 2D) \\ \hline
LLM & Large Language Model -- Mô hình ngôn ngữ lớn \\ \hline
NLP & Natural Language Processing -- Xử lý ngôn ngữ tự nhiên \\ \hline
ONNX & Open Neural Network Exchange -- Định dạng mô hình học sâu đa nền tảng \\ \hline
QR & Quick Response -- Mã phản hồi nhanh dùng cho soát vé cổng \\ \hline
RAG & Retrieval-Augmented Generation -- Tạo sinh tăng cường truy xuất \\ \hline
ROI & Region of Interest -- Vùng quan tâm / vùng bảo vệ hiện vật \\ \hline
TTS & Text-to-Speech -- Tổng hợp / sinh giọng nói từ văn bản \\ \hline
VAD & Voice Activity Detection -- Bộ lọc phát hiện khoảng lặng giọng nói \\ \hline
VLM & Vision-Language Model -- Mô hình thị giác -- ngôn ngữ đa phương thức \\ \hline
VME & Vietnam Museum of Ethnology -- Bảo tàng Dân tộc học Việt Nam \\ \hline
WASM & WebAssembly -- Môi trường thực thi hiệu năng cao trực tiếp trên trình duyệt \\ \hline
YOLO & You Only Look Once -- Họ mô hình học sâu phát hiện đối tượng và ước lượng tư thế \\ \hline
\end{tabular}
\end{table}
"""

CHUONG_1 = r"""\chapter{TỔNG QUAN VỀ ĐỀ TÀI}

\section{Bối cảnh và tính cấp thiết của đề tài}
Trong bối cảnh chuyển đổi số ngành văn hóa và di sản, các bảo tàng truyền thống tại Việt Nam nói chung và Bảo tàng Dân tộc học Việt Nam (VME) nói riêng đang đối mặt với ba nhóm thách thức chính: (1) quy trình bán vé, kiểm soát cổng và theo dõi lưu lượng khách tại từng khu vực còn rời rạc, khó phát hiện sớm tình trạng đông đúc cục bộ; (2) công tác giám sát an ninh hiện vật bằng camera CCTV phụ thuộc hoàn toàn vào quan sát thủ công của nhân viên bảo vệ; và (3) trải nghiệm thuyết minh chủ yếu là bảng chữ tĩnh hoặc âm thanh một chiều, thiếu khả năng hỏi đáp đa phương thức (văn bản, giọng nói, hình ảnh) và suy luận theo mối liên hệ lịch sử.

Sự phát triển của nền tảng điện toán biên (Cloudflare Pages, Workers, Workers AI, D1) cùng khả năng chạy mô hình học sâu trực tiếp trên trình duyệt (WebAssembly SIMD) cho phép tích hợp đồng bộ các mô hình AI hiện đại vào một hệ thống web duy nhất với chi phí vận hành tối ưu và độ trễ phản hồi thấp.

\section{Lý do chọn đề tài}
Đề tài \textbf{``Xây dựng hệ thống web tích hợp thông minh hỗ trợ quản lý, đặt vé, giám sát hiện vật và thuyết minh tự động cho bảo tàng''} được thực hiện nhằm xây dựng và tích hợp đầy đủ \textbf{5 module chức năng cốt lõi} trên một nền tảng thống nhất (SmartMuseum):
\begin{enumerate}
  \item \textbf{Module 1 -- Thị giác máy tính \& Giám sát an ninh hiện vật:} Ứng dụng \texttt{YOLOv8n-pose} (17 khớp xương COCO) kết hợp thuật toán va chạm khung xương -- ROI và mô hình thị giác -- ngôn ngữ \texttt{Llama-4-Scout-17B-16E-Instruct} để phân loại/nhận diện hiện vật qua ảnh.
  \item \textbf{Module 2 -- Đặt vé trực tuyến \& Kiểm soát cổng QR:} Quản lý đặt vé theo ngày, khung giờ, hạng vé trên cơ sở dữ liệu Cloudflare D1, đồng bộ thông báo thời gian thực tới cổng quản trị kèm soát vé QR.
  \item \textbf{Module 3 -- Phân tích lưu lượng khách, Bản đồ nhiệt KDE \& Trợ lý LLM giám sát:} Đếm người, vẽ bản đồ nhiệt 2D Gaussian KDE, bản đồ mặt bằng 2D và tích hợp LLM (\texttt{Llama-3.3-70B-Instruct}) tự động đọc chỉ số 5 camera.
  \item \textbf{Module 4 -- Trợ lý Đồ thị Tri thức (\texttt{GraphRAG}) \& Cổng số hóa di sản:} Trực quan hóa Đồ thị Tri thức tương tác, hỏi đáp suy luận theo quan hệ văn hóa và số hóa 4 không gian trưng bày lớn (Tòa Trống Đồng, Tòa Cánh Diều, Vườn kiến trúc, Cổ vật Việt Nam).
  \item \textbf{Module 5 -- Chatbot Đa phương thức \& Giao tiếp Giọng nói (STT/TTS):} Hỗ trợ đồng thời văn bản, ảnh và giọng nói tiếng Việt/Anh/Pháp thông qua \textbf{Whisper (\texttt{@cf/openai/whisper-large-v3-turbo})}, \textbf{Deepgram Aura-1 (\texttt{@cf/deepgram/aura-1})} và \textbf{Web Speech API}.
\end{enumerate}

\section{Mục tiêu nghiên cứu}
Mục tiêu tổng quát của đề tài là thiết kế, cài đặt và triển khai trực tuyến hệ thống SmartMuseum phục vụ đồng thời \textbf{khách tham quan} và \textbf{ban quản lý bảo tàng}. Các mục tiêu cụ thể gồm:
\begin{itemize}
  \item Xây dựng hoàn chỉnh 5 module liên thông dữ liệu xuyên suốt từ trang khách tham quan tới cổng quản trị vận hành.
  \item Tích hợp các mô hình AI đa phương thức trên Cloudflare Workers AI gồm \texttt{Llama-3.3-70B-Instruct}, \texttt{Llama-4-Scout-17B-16E-Instruct}, \texttt{Whisper Large v3 Turbo} (STT) và \texttt{Deepgram Aura-1} (TTS).
  \item Triển khai mô hình \texttt{YOLOv8n-pose} ($416 \times 416$) chạy off-thread trong Web Worker (ONNX Runtime WebAssembly SIMD) cho cả Webcam/Video tải lên lẫn 5 luồng camera khu vực.
  \item Kiểm tra va chạm hình học chặt chẽ giữa khung xương 17 khớp và vùng bảo vệ ROI kéo thả, loại bỏ báo động giả do góc trống bounding box.
  \item Gom toàn bộ cảnh báo lưu lượng của LLM vào mục thông báo riêng \textbf{``Lưu lượng LLM''} cạnh chuông đặt vé với cơ chế tạm ẩn 5 phút mỗi khu vực sau khi xác nhận \emph{``Đã tiếp nhận''}.
\end{itemize}

\section{Đối tượng và phạm vi nghiên cứu}
\textbf{Đối tượng nghiên cứu:} Quy trình vận hành bảo tàng, dữ liệu trưng bày và cổ vật Việt Nam, các mô hình thị giác máy tính (\texttt{YOLOv8n-pose}), thị giác -- ngôn ngữ (\texttt{Llama-4-Scout}), mô hình ngôn ngữ lớn (\texttt{Llama-3.3-70B}), mô hình nhận diện giọng nói (\texttt{Whisper}), tổng hợp giọng nói (\texttt{Aura-1}, \texttt{Web Speech API}) và kiến trúc GraphRAG.

\textbf{Phạm vi nghiên cứu:} Dữ liệu mô phỏng và trưng bày tham khảo của Bảo tàng Dân tộc học Việt Nam (5 khu vực camera: Tòa Trống Đồng tầng 1, tầng 2, Tòa Cánh Diều, Vườn kiến trúc và Sân Thủy đình Rối nước). Hệ thống được triển khai trực tuyến tại \url{https://smartmuseum.pages.dev}.

\section{Phương pháp tiếp cận}
Đề tài kết hợp: (1) nghiên cứu lý thuyết các kiến trúc học sâu (YOLO Pose, Transformer/LLM, Whisper ASR, Aura-1 TTS, GraphRAG); (2) thiết kế kiến trúc web serverless tách gói giữa cổng khách và cổng quản trị; và (3) triển khai thực nghiệm, kiểm thử tự động API/chatbot và kiểm thử trực tiếp trên trình duyệt cho cả 5 module.

\section{Cấu trúc của báo cáo}
Báo cáo gồm 5 chương chính:
\begin{itemize}
  \item \textbf{Chương 1 -- Tổng quan về đề tài:} Bối cảnh, lý do chọn đề tài, tổng quan 5 module, mục tiêu, phạm vi và phương pháp tiếp cận.
  \item \textbf{Chương 2 -- Cơ sở lý thuyết và công nghệ:} Cơ sở mạng học sâu, mô hình ngôn ngữ, \texttt{Whisper} (STT), \texttt{Aura-1}/\texttt{Web Speech API} (TTS), hàm mất mát, tối ưu suy luận và bảng công nghệ.
  \item \textbf{Chương 3 -- Phân tích và thiết kế ứng dụng AI:} Đặc tả yêu cầu, kiến trúc tổng thể, thiết kế chi tiết \textbf{5 module chức năng} và giao diện người dùng.
  \item \textbf{Chương 4 -- Triển khai và thực nghiệm:} Môi trường, dung lượng tài nguyên, kết quả kiểm thử thực tế cho các module và đóng gói triển khai trên Cloudflare Pages.
  \item \textbf{Chương 5 -- Đánh giá và kết luận:} Kết quả đạt được, ưu điểm, hạn chế, hướng phát triển và lời kết.
\end{itemize}
"""

CHUONG_2 = r"""\chapter{CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ}

\section{Tổng quan về bài toán và kiến trúc mạng học sâu}

\subsection{Mô hình ước lượng tư thế người \texttt{YOLOv8n-pose}}
\texttt{YOLOv8n-pose}~\cite{ultralytics_yolov8} là mạng học sâu một giai đoạn mở rộng thêm nhánh hồi quy điểm khớp xương (\emph{keypoint head}). Với ảnh đầu vào kích thước $416 \times 416$ (căn tỷ lệ \emph{letterbox}), mô hình xuất ra tensor kích thước $[1, 56, 3549]$, trong đó mỗi dự đoán gồm:
\begin{itemize}
  \item $4$ tọa độ hộp bao $(c_x, c_y, w, h)$ và $1$ điểm tin cậy phát hiện người.
  \item $17 \times 3 = 51$ giá trị mô tả $17$ điểm khớp xương chuẩn COCO $(x_k, y_k, \text{conf}_k)$ (mũi, mắt, tai, vai, khuỷu tay, cổ tay/bàn tay, hông, đầu gối, mắt cá/bàn chân).
\end{itemize}

\subsection{Mô hình thị giác -- ngôn ngữ (\texttt{Llama-4-Scout}) và \texttt{LLM} (\texttt{Llama-3.3-70B})}
Hệ thống kết hợp hai mô hình nền tảng kiến trúc Transformer trên Cloudflare Workers AI:
\begin{itemize}
  \item \textbf{\texttt{@cf/meta/llama-4-scout-17b-16e-instruct} (VLM):} Mô hình đa phương thức đọc hiểu trực tiếp ảnh hiện vật tải lên (qua endpoint \texttt{/api/vision/classify} và \texttt{/api/chat/multimodal}) để mô tả đặc trưng, thời kỳ, chất liệu và liên kết tới cơ sở tri thức bảo tàng.
  \item \textbf{\texttt{@cf/meta/llama-3.3-70b-instruct-fp8-fast} (LLM):} Đảm nhiệm suy luận trả lời câu hỏi tiếng Việt/Anh/Pháp dựa trên ngữ cảnh Đồ thị Tri thức (\texttt{GraphRAG}) và đọc chỉ số lưu lượng từ 5 camera để đưa ra khuyến nghị điều phối.
\end{itemize}

\subsection{Mô hình nhận diện giọng nói \texttt{Whisper} (STT) và tổng hợp giọng nói \texttt{TTS}}
Cần phân biệt rõ hai chiều xử lý âm thanh trong Module 5:
\begin{itemize}
  \item \textbf{Chiều vào -- Speech-to-Text (\texttt{@cf/openai/whisper-large-v3-turbo}):} \texttt{Whisper}~\cite{radford2023whisper} là mô hình nhận diện giọng nói kiến trúc Encoder--Decoder Transformer do OpenAI phát triển (không phải mô hình sinh giọng nói). Trong hệ thống, endpoint \texttt{POST /api/chat/stt} chuyển tệp âm thanh sang base64 và gọi \texttt{whisper-large-v3-turbo} với tham số \texttt{task: "transcribe"} và bộ lọc khoảng lặng \texttt{vad\_filter: true} để nhận diện tiếng Việt (\texttt{vi}), tiếng Anh (\texttt{en}) và tiếng Pháp (\texttt{fr}). Song song đó, trình duyệt hỗ trợ \texttt{Web Speech API} (\texttt{SpeechRecognition}) để nhập giọng nói trực tiếp có độ trễ thấp.
  \item \textbf{Chiều ra -- Text-to-Speech (\texttt{@cf/deepgram/aura-1} và \texttt{Web Speech API}):} Để \emph{sinh giọng nói thuyết minh đầu ra}, endpoint \texttt{POST /api/chat/tts} sử dụng mô hình \textbf{\texttt{@cf/deepgram/aura-1}} (xuất âm thanh MP3 tự nhiên cho tiếng Anh). Với tiếng Việt và tiếng Pháp (khi Aura-1 chưa hỗ trợ bản địa), backend trả mã HTTP \texttt{204} để trình duyệt tự động chuyển sang \texttt{window.speechSynthesis} của \texttt{Web Speech API}.
\end{itemize}

\section{Hàm mất mát và phương pháp tối ưu}

\subsection{Hàm mất mát của \texttt{YOLOv8n-pose}}
Trong quá trình huấn luyện mô hình ước lượng tư thế, hàm mất mát tổng hợp gồm ba thành phần:
\begin{equation}
  \mathcal{L}_{\text{pose}} = \lambda_{\text{box}}\mathcal{L}_{\text{CIoU}} + \lambda_{\text{cls}}\mathcal{L}_{\text{BCE}} + \lambda_{\text{kpt}}\mathcal{L}_{\text{OKS}}
\end{equation}
trong đó $\mathcal{L}_{\text{CIoU}}$ tối ưu độ trùng khớp hộp bao, $\mathcal{L}_{\text{BCE}}$ đo sai số phân lớp người, và $\mathcal{L}_{\text{OKS}}$ (\emph{Object Keypoint Similarity}) tối ưu vị trí 17 khớp xương theo tỷ lệ kích thước cơ thể.

\subsection{Tối ưu suy luận tại biên và thuật toán hình học}
Quá trình suy luận ONNX được tách khỏi luồng giao diện chính sang \textbf{Web Worker} (\texttt{yoloWorker.ts}) chạy \texttt{ONNX Runtime Web} với tập lệnh SIMD (\texttt{Transferable ArrayBuffer}). Để xác định đoạn xương nối hai khớp $P_1 P_2$ có cắt vùng bảo vệ ROI $[x_1, x_2] \times [y_1, y_2]$ hay không, hệ thống áp dụng thuật toán cắt đoạn thẳng \textbf{Liang--Barsky}~\cite{liangbarsky1984} có độ phức tạp $O(1)$ cho mỗi đoạn xương.

\section{Các công nghệ và thư viện phát triển}
Bảng~\ref{tab:tech-stack} tổng hợp toàn bộ hệ sinh thái công nghệ và mô hình AI đang vận hành trong dự án SmartMuseum.

\begin{table}[H]
\caption{Các công nghệ, thư viện và mô hình AI thực tế của hệ thống}
\label{tab:tech-stack}
\centering
\begin{tabular}{|p{3.2cm}|p{5.4cm}|p{5.6cm}|}
\hline
\textbf{Thành phần} & \textbf{Công nghệ / Mô hình} & \textbf{Vai trò trong hệ thống} \\
\hline
Frontend SPA & React, TypeScript, Vite 8, Tailwind CSS & Cổng khách tham quan \& Cổng quản trị (lazy-loaded) \\ \hline
Edge API / Backend & Cloudflare Pages Functions \& Workers & Điều phối toàn bộ API \texttt{/api/*} serverless \\ \hline
Cơ sở dữ liệu & Cloudflare D1 (SQLite) & Lưu trữ đơn đặt vé, trạng thái đọc \& soát QR \\ \hline
Pose / Detection & \texttt{YOLOv8n-pose} ONNX ($416 \times 416$), WASM & Phát hiện người, 17 khớp xương, bản đồ nhiệt KDE \\ \hline
Vision-Language & \texttt{@cf/meta/llama-4-scout-17b-16e-instruct} & Nhận diện \& mô tả ảnh hiện vật tải lên \\ \hline
LLM / GraphRAG & \texttt{@cf/meta/llama-3.3-70b-instruct-fp8-fast} & Hỏi đáp GraphRAG \& giám sát lưu lượng 5 camera \\ \hline
STT (Voice-to-Text) & \texttt{@cf/openai/whisper-large-v3-turbo} + Web Speech API & Nhận diện giọng nói đầu vào (VI/EN/FR, VAD) \\ \hline
TTS (Text-to-Speech) & \texttt{@cf/deepgram/aura-1} + \texttt{speechSynthesis} & Sinh giọng nói thuyết minh đầu ra (MP3 / local voice) \\ \hline
\end{tabular}
\end{table}
"""

CHUONG_3 = r"""\chapter{PHÂN TÍCH VÀ THIẾT KẾ ỨNG DỤNG AI}

\section{Phân tích yêu cầu bài toán}
Hệ thống phục vụ hai nhóm tác nhân chính:
\begin{itemize}
  \item \textbf{Khách tham quan:} Khám phá các trang trưng bày số hóa (Tòa Trống Đồng, Hiện vật Tòa Cánh Diều, Vườn kiến trúc, Cổ vật Việt Nam), xem Đồ thị Tri thức tương tác, tra cứu hiện vật bằng ảnh, đặt vé trực tuyến theo khung giờ và trò chuyện với chatbot đa phương thức (văn bản, giọng nói, hình ảnh).
  \item \textbf{Quản trị viên bảo tàng:} Đăng nhập cổng quản trị, nhận thông báo đơn đặt vé thời gian thực, soát cổng QR, giám sát 5 luồng camera AI (\texttt{YOLOv8n-pose}), chỉnh sửa trực tiếp vùng bảo vệ ROI bằng thao tác kéo thả/phóng to thu nhỏ, và tiếp nhận cảnh báo tại mục thông báo \textbf{``Lưu lượng LLM''} riêng bên cạnh chuông đặt vé.
\end{itemize}

\section{Kiến trúc tổng thể hệ thống}
Hệ thống được tổ chức theo kiến trúc 4 tầng gọn nhẹ:
\begin{itemize}
  \item \textbf{Tầng trình diễn (Presentation Layer):} Ứng dụng React/TypeScript tách gói (\emph{code-splitting}) giữa cổng khách tham quan và cổng quản trị (\texttt{AdminPortal}) để giữ thời gian tải trang đầu nhanh.
  \item \textbf{Tầng suy luận AI phía máy khách (Client-side Edge AI):} Chạy \texttt{YOLOv8n-pose} trong Web Worker dùng chung (\texttt{yoloWorker.ts}) cho Webcam/Video/Ảnh và cả 5 camera phân khu.
  \item \textbf{Tầng API điện toán biên (Cloudflare Workers API):} Gồm các endpoint: \texttt{/api/health}, \texttt{/api/tickets}, \texttt{/api/tickets/mark-read}, \texttt{/api/tickets/:code}, \texttt{/api/graph}, \texttt{/api/graphrag/query}, \texttt{/api/vision/status}, \texttt{/api/vision/classify}, \texttt{/api/chat/multimodal}, \texttt{/api/chat/stt}, \texttt{/api/chat/tts} và \texttt{/api/admin/camera-monitor}.
  \item \textbf{Tầng dữ liệu (Data Layer):} Cơ sở dữ liệu quan hệ Cloudflare D1 lưu đơn vé cùng dữ liệu tri thức trưng bày tĩnh (\texttt{vmeData.ts}, \texttt{canhDieuData.ts}, \texttt{covatData.ts}, \texttt{notesArchitectureData.ts}, \texttt{knowledgeGraphData.ts}).
\end{itemize}

\section{Thiết kế chi tiết 5 module AI và pipeline xử lý}
Bảng~\ref{tab:five-modules} tóm tắt cấu trúc liên thông của 5 module trong dự án SmartMuseum.

\begin{table}[H]
\caption{Tổng quan 5 module chức năng cốt lõi của hệ thống SmartMuseum}
\label{tab:five-modules}
\centering
\begin{tabular}{|p{0.8cm}|p{3.6cm}|p{4.8cm}|p{5.0cm}|}
\hline
\textbf{STT} & \textbf{Tên module} & \textbf{Mã nguồn / Endpoint chính} & \textbf{Công nghệ / Mô hình AI} \\
\hline
1 & Thị giác máy tính \& An ninh hiện vật & \texttt{yoloWorker.ts}, \texttt{InteractiveRoiEditor.tsx}, \texttt{/api/vision/classify} & \texttt{YOLOv8n-pose} (17 khớp), Liang--Barsky, \texttt{Llama-4-Scout} \\ \hline
2 & Đặt vé trực tuyến \& Kiểm soát QR & \texttt{BookingPage.tsx}, \texttt{ticketApi.ts}, \texttt{/api/tickets*} & Cloudflare D1 (SQLite), đồng bộ thông báo thời gian thực \\ \hline
3 & Phân tích lưu lượng, KDE \& Giám sát LLM & \texttt{WebcamCrowdAnalyzer.tsx}, \texttt{ZoneYoloCameraFeed.tsx}, \texttt{/api/admin/camera-monitor} & Gaussian KDE 2D, \texttt{FloorplanFlowMap}, \texttt{Llama-3.3-70B} \\ \hline
4 & Đồ thị Tri thức (\texttt{GraphRAG}) \& Số hóa & \texttt{KnowledgeGraphPage.tsx}, \texttt{knowledgeGraphData.ts}, \texttt{/api/graphrag/query} & Knowledge Graph, \texttt{Llama-3.3-70B}, 4 trang di sản \\ \hline
5 & Chatbot Đa phương thức \& Giọng nói & \texttt{GlobalChatbotWidget.tsx}, \texttt{/api/chat/multimodal}, \texttt{/stt}, \texttt{/tts} & \texttt{Whisper v3 Turbo} (STT), \texttt{Aura-1} (TTS), \texttt{Web Speech API} \\ \hline
\end{tabular}
\end{table}

\subsection{Module 1: Thị giác máy tính \& Giám sát an ninh hiện vật}
Module 1 thực hiện hai nhiệm vụ song song:
\begin{itemize}
  \item \textbf{Giám sát xâm phạm ROI bằng khung xương (\texttt{YOLOv8n-pose}):} Ảnh từ Webcam, Video tải lên hoặc 5 camera khu vực được căn tỷ lệ \emph{letterbox} $416 \times 416$, suy luận trong \texttt{yoloWorker.ts} để giải mã 17 khớp xương COCO. Hàm \texttt{evaluateSkeletonRoiTouch} chỉ phát cảnh báo khi có ít nhất một khớp nằm trong hình chữ nhật ROI hoặc một đoạn xương cắt ngang cạnh ROI (thuật toán Liang--Barsky), tô đỏ phát sáng bộ phận chạm kèm nhãn tiếng Việt (\emph{Bàn tay trái, Bàn chân phải,\dots}).
  \item \textbf{Tra cứu \& nhận diện hiện vật qua ảnh (\texttt{ArtifactLookupPage.tsx}):} Ảnh người dùng tải lên được gửi tới \texttt{POST /api/vision/classify} sử dụng mô hình \texttt{@cf/meta/llama-4-scout-17b-16e-instruct} để phân loại và đối chiếu thông tin hiện vật bảo tàng.
\end{itemize}

\subsection{Module 2: Đặt vé trực tuyến \& Kiểm soát cổng QR}
Du khách đặt vé trực tuyến qua \texttt{BookingPage.tsx} (chọn ngày tham quan, khung giờ, hạng vé, số lượng, thuyết minh viên). Đơn vé được lưu vào bảng trên Cloudflare D1 qua \texttt{POST /api/tickets}. Cổng quản trị tự động đồng bộ định kỳ 5 giây (\texttt{GET /api/tickets}), hiển thị chấm đỏ trên chuông thông báo đặt vé kèm tên khách, số lượng, khung giờ và \emph{thời gian đặt vé}; nhân viên có thể đánh dấu đã đọc (\texttt{/api/tickets/mark-read}) hoặc cập nhật soát cổng QR (\texttt{PATCH /api/tickets/:code}).

\subsection{Module 3: Phân tích lưu lượng khách, Bản đồ nhiệt KDE \& Trợ lý LLM giám sát}
Dữ liệu phát hiện người từ \texttt{YOLOv8n-pose} được đưa vào \texttt{VisitorCentroidTracker} để đếm lượt, tính thời gian lưu chân trung bình (\emph{Dwell Time}) và vẽ bản đồ nhiệt 2D Gaussian KDE neo tại hai mắt cá chân ($k=15,16$). Ngoài ra, hệ thống cung cấp bản đồ mặt bằng 2D (\texttt{FloorplanFlowMap.tsx}) và \textbf{Trợ lý LLM giám sát camera} (\texttt{POST /api/admin/camera-monitor}, mô hình \texttt{Llama-3.3-70B-Instruct}). Toàn bộ cảnh báo đông đúc hoặc chạm ROI được gom vào mục \textbf{``Lưu lượng LLM''} ngay bên cạnh chuông đặt vé (không bật popup nổi che màn hình) với cơ chế \textbf{tạm ẩn 5 phút mỗi khu vực} sau khi nhấn \emph{``Đã tiếp nhận''}.

\subsection{Module 4: Trợ lý Đồ thị Tri thức (\texttt{GraphRAG}) \& Cổng số hóa di sản}
Hệ thống số hóa 4 không gian nội dung chuyên đề: \textbf{Tòa Trống Đồng} (\texttt{BronzeDrumBuildingPage.tsx}), \textbf{Hiện vật Tòa Cánh Diều} (\texttt{KiteBuildingArtifactsPage.tsx}), \textbf{Vườn kiến trúc} (\texttt{ArchitectureGardenPage.tsx}) và \textbf{Cổ vật Việt Nam} (\texttt{AntiquesPage.tsx}). Tri thức liên kết được biểu diễn dưới dạng Đồ thị Tri thức tương tác (\texttt{KnowledgeGraphPage.tsx}, \texttt{GET /api/graph}). Khi người dùng đặt câu hỏi, endpoint \texttt{POST /api/graphrag/query} truy xuất ngữ cảnh đồ thị liên quan và chuyển cho \texttt{Llama-3.3-70B-Instruct} sinh câu trả lời chính xác, hạn chế ảo giác ngôn ngữ.

\subsection{Module 5: Chatbot Đa phương thức \& Giao tiếp Giọng nói (Whisper STT / Aura-1 TTS)}
Widget trợ lý nổi (\texttt{GlobalChatbotWidget.tsx}) tích hợp cả ba kênh tương tác trên một giao diện:
\begin{itemize}
  \item \textbf{Văn bản \& Hình ảnh (\texttt{POST /api/chat/multimodal}):} Kết hợp \texttt{Llama-4-Scout} (phân tích ảnh hiện vật đính kèm) và \texttt{Llama-3.3-70B} (tổng hợp câu trả lời tự nhiên bằng tiếng Việt, Anh hoặc Pháp).
  \item \textbf{Giọng nói đầu vào -- STT (\texttt{POST /api/chat/stt}):} Gửi tệp âm thanh thu từ micro tới mô hình \textbf{\texttt{@cf/openai/whisper-large-v3-turbo}} (kích hoạt \texttt{vad\_filter: true} lọc khoảng lặng); hỗ trợ song song \texttt{Web Speech API} trực tiếp trên trình duyệt.
  \item \textbf{Giọng nói đầu ra -- TTS (\texttt{POST /api/chat/tts}):} Sinh âm thanh MP3 bằng \textbf{\texttt{@cf/deepgram/aura-1}} đối với tiếng Anh và tự động fallback sang \texttt{window.speechSynthesis} của \texttt{Web Speech API} cho tiếng Việt và tiếng Pháp.
\end{itemize}

\section{Thiết kế giao diện người dùng}
Cổng khách tham quan áp dụng phong cách bảo tàng sáng, rõ ràng, ưu tiên hình ảnh hiện vật và thao tác đặt vé/mở chatbot. Cổng quản trị (\texttt{AdminDashboard.tsx}) sử dụng giao diện tối chuyên biệt cho trung tâm điều hành với thanh tiêu đề cố định chứa cả hai mục thông báo cạnh nhau: \textbf{``Lưu lượng LLM''} và chuông \textbf{``Thông báo đặt vé''}.
"""

CHUONG_4 = r"""\chapter{TRIỂN KHAI VÀ THỰC NGHIỆM}

\section{Môi trường thực nghiệm và dữ liệu}
Hệ thống được phát triển bằng React, TypeScript, Vite 8, Tailwind CSS, Python 3 (xuất ONNX từ \texttt{ultralytics}) và triển khai tự động qua GitHub lên \textbf{Cloudflare Pages}. Do giới hạn dung lượng mỗi tệp tĩnh của Cloudflare Pages là $25\text{ MiB}$, các tệp mô hình và runtime tự lưu trữ được tối ưu như Bảng~\ref{tab:model-assets}.

\begin{table}[H]
\caption{Dung lượng các tệp mô hình và runtime tự lưu trữ trên Cloudflare Pages}
\label{tab:model-assets}
\centering
\begin{tabular}{|p{6.5cm}|p{3.0cm}|p{4.5cm}|}
\hline
\textbf{Tên tệp tài nguyên} & \textbf{Dung lượng} & \textbf{Mục đích sử dụng} \\
\hline
\texttt{yolov8n-pose.onnx} ($416 \times 416$) & $13.3\text{ MB}$ & Phát hiện người + 17 khớp xương COCO \\ \hline
\texttt{ort-wasm-simd-threaded.wasm} & $14.8\text{ MB}$ & Runtime ONNX WebAssembly SIMD \\ \hline
\texttt{ort-wasm-simd-threaded.mjs} & $24.7\text{ KB}$ & Bộ nạp module WASM cho Web Worker \\ \hline
\end{tabular}
\end{table}

\section{Xây dựng và tích hợp mô hình}
Thay vì huấn luyện lại từ đầu tốn tài nguyên GPU, hệ thống sử dụng các trọng số tiền huấn luyện chất lượng cao: \texttt{yolov8n-pose.pt} (xuất ONNX $416 \times 416$ để giảm khoảng $2.4\times$ số phép toán so với $640 \times 640$) ở phía trình duyệt; kết hợp các mô hình biên \texttt{Llama-3.3-70B-Instruct}, \texttt{Llama-4-Scout-17B-16E-Instruct}, \texttt{Whisper Large v3 Turbo} và \texttt{Deepgram Aura-1} trên Cloudflare Workers AI.

\section{Kết quả thực nghiệm và phân tích}

\subsection{Kết quả nhận diện \texttt{YOLOv8n-pose} trên 5 luồng camera (Module 1 \& 3)}
Kiểm thử trực tiếp trên \url{https://smartmuseum.pages.dev/#/admin} (màn hình $1440 \times 900$) ghi nhận toàn bộ 5 camera hoàn tất suy luận trong Web Worker mà không phát sinh lỗi Console hay HTTP 4xx/5xx (Bảng~\ref{tab:pose-results}).

\begin{table}[H]
\caption{Kết quả kiểm thử nhận diện trực tiếp bằng YOLOv8n-pose trên 5 camera}
\label{tab:pose-results}
\centering
\begin{tabular}{|p{2.6cm}|p{5.4cm}|p{2.8cm}|p{3.2cm}|}
\hline
\textbf{Mã camera} & \textbf{Khu vực giám sát} & \textbf{Số người phát hiện} & \textbf{Thời gian suy luận} \\
\hline
CAM-TD-01 & Tòa Trống Đồng -- Tầng 1 & 3 người & 518.8 ms \\ \hline
CAM-TD-02 & Tòa Trống Đồng -- Tầng 2 & 2 người & 723.4 ms \\ \hline
CAM-CD-01 & Tòa Cánh Diều & 2 người & 295.3 ms \\ \hline
CAM-VK-01 & Vườn kiến trúc & 2 người & 864.9 ms \\ \hline
CAM-RN-01 & Sân Thủy đình Rối nước & 6 người & 1067.0 ms \\ \hline
\end{tabular}
\end{table}

\subsection{Kiểm chứng va chạm Khung xương -- ROI và ảnh CCTV thực tế}
\begin{itemize}
  \item Trên \texttt{CAM-TD-01}, khi kéo vùng ROI sang khoảng tường trống (\texttt{0.01, 0.075, 0.221, 0.292}), số xâm phạm giảm về \textbf{0} (viền xanh an toàn).
  \item Khi kéo ROI chạm vào khung xương khách (\texttt{0.328, 0.611, 0.539, 0.828}), khung ROI chuyển đỏ \textbf{``KHUNG XƯƠNG CHẠM ROI (1 khách)''} và tô đỏ đúng đoạn xương/khớp chạm.
  \item Trên ảnh CCTV hành lang kiểm thử (\emph{store-aisle}), \texttt{YOLOv8n-pose} nhận diện \textbf{4 người} kèm 17 khớp xương và báo chính xác bộ phận chạm ROI: \emph{Bàn tay trái, Bàn tay phải, Khuỷu tay trái, Bàn chân trái}.
\end{itemize}

\subsection{Kiểm chứng trung tâm thông báo \textbf{``Lưu lượng LLM''} (Module 3)}
Trên giao diện quản trị trực tiếp ghi nhận \textbf{0} popup nổi che màn hình. Nút \textbf{``Lưu lượng LLM''} hiển thị sát cạnh chuông đặt vé. Sau khi nhấn \textbf{``Đã tiếp nhận (ẩn 5p)''} cho \texttt{CAM-RN-01}, badge giảm từ \textbf{2} xuống \textbf{1}, khu vực chuyển sang mục tạm ẩn kèm đồng hồ đếm ngược từ \textbf{5p 00s} và không bị thông báo lại dù nhấn \textbf{``Quét LLM ngay''}.

\subsection{Kiểm chứng đặt vé (Module 2), GraphRAG (Module 4) và Chatbot giọng nói (Module 5)}
Hệ thống đặt vé đồng bộ đơn mới qua \texttt{/api/tickets} lên D1 và hiển thị thời gian đặt vé trực tiếp trên chuông thông báo. Các endpoint \texttt{/api/graphrag/query}, \texttt{/api/vision/classify}, \texttt{/api/chat/multimodal}, \texttt{/api/chat/stt} (\texttt{whisper-large-v3-turbo}) và \texttt{/api/chat/tts} (\texttt{aura-1} / fallback \texttt{204} cho VI/FR) hoạt động đúng hợp đồng API trên Cloudflare Workers.

\section{Đóng gói và triển khai ứng dụng}
Lệnh \texttt{npm run build} hoàn tất trong khoảng $2.0\text{ giây}$ với $0$ lỗi TypeScript; gói cổng khách tham quan duy trì ở mức $354.52\text{ kB}$ nhờ tách gói lười (\emph{lazy loading}) phần quản trị. Mã nguồn được quản lý trên GitHub nhánh \texttt{main} và tự động triển khai tại \url{https://smartmuseum.pages.dev}.
"""

CHUONG_5 = r"""\chapter{ĐÁNH GIÁ VÀ KẾT LUẬN}

\section{Các kết quả đạt được}
Đề tài đã hoàn thành thiết kế, xây dựng và triển khai trực tuyến hệ thống web SmartMuseum với \textbf{đầy đủ 5 module cốt lõi}:
\begin{itemize}
  \item \textbf{Module 1 (Thị giác máy tính \& An ninh hiện vật):} Tích hợp \texttt{YOLOv8n-pose} (17 khớp xương COCO) + thuật toán va chạm Liang--Barsky + \texttt{Llama-4-Scout} nhận diện ảnh hiện vật.
  \item \textbf{Module 2 (Đặt vé trực tuyến \& Kiểm soát QR):} Lưu trữ Cloudflare D1, đồng bộ thông báo thời gian thực kèm giờ đặt vé và trạng thái soát cổng QR.
  \item \textbf{Module 3 (Phân tích lưu lượng, KDE \& Giám sát LLM):} Bản đồ nhiệt Gaussian KDE 2D, mặt bằng 2D và Trợ lý LLM (\texttt{Llama-3.3-70B}) gom cảnh báo vào mục \textbf{``Lưu lượng LLM''} cạnh chuông đặt vé kèm tạm ẩn 5 phút mỗi khu vực.
  \item \textbf{Module 4 (Đồ thị Tri thức \texttt{GraphRAG} \& Số hóa di sản):} Số hóa 4 trang chuyên đề bảo tàng và trực quan hóa Đồ thị Tri thức tương tác hỗ trợ hỏi đáp có căn cứ.
  \item \textbf{Module 5 (Chatbot Đa phương thức \& Giọng nói):} Hỗ trợ văn bản, hình ảnh, nhận diện giọng nói bằng \textbf{\texttt{Whisper Large v3 Turbo}} (STT) kết hợp \texttt{Web Speech API}, và sinh giọng nói bằng \textbf{\texttt{Deepgram Aura-1}} (TTS) / \texttt{speechSynthesis}.
\end{itemize}
Trong các phiên kiểm thử trình duyệt trực tiếp trên \url{https://smartmuseum.pages.dev}, hệ thống đạt \textbf{0 lỗi Console} và \textbf{0 lỗi HTTP 4xx/5xx}.

\section{Đánh giá ưu điểm và hạn chế}
\subsection{Ưu điểm}
\begin{itemize}
  \item Kiến trúc tích hợp khép kín cả 5 module trên nền tảng serverless chi phí thấp (Cloudflare Pages, Workers, Workers AI, D1).
  \item Suy luận \texttt{YOLOv8n-pose} hoàn toàn trên trình duyệt (Web Worker + WASM SIMD) giúp không tốn GPU máy chủ và bảo đảm riêng tư hình ảnh.
  \item Kiểm tra va chạm theo khớp/xương giảm báo động giả đáng kể so với hộp bao chữ nhật; mục thông báo LLM riêng có tạm ẩn 5 phút giúp giảm nhiễu cho người vận hành.
  \item Phân tách rõ luồng STT (\texttt{Whisper} / \texttt{Web Speech API}) và TTS (\texttt{Aura-1} / \texttt{speechSynthesis}) đảm bảo hỗ trợ đa ngôn ngữ VI/EN/FR.
\end{itemize}

\subsection{Hạn chế còn tồn tại}
\begin{itemize}
  \item Tốc độ suy luận \texttt{YOLOv8n-pose} trên CPU/WASM trình duyệt phụ thuộc phần cứng máy khách (khoảng $0.3\text{--}1.0\text{ giây}$/khung hình khi quét nhiều camera).
  \item Các luồng camera khu vực hiện mới dùng ảnh tĩnh đại diện hoặc tệp video/webcam do người dùng chọn, chưa kết nối RTSP trực tiếp từ đầu ghi CCTV vật lý.
  \item Mô hình \texttt{Aura-1} hiện chỉ hỗ trợ tiếng Anh bản địa, vì vậy tiếng Việt và tiếng Pháp còn phụ thuộc giọng đọc tích hợp sẵn của trình duyệt (\texttt{speechSynthesis}).
  \item Biểu đồ dự báo lưu lượng theo khung giờ đã được lược bỏ để tránh công thức ước lượng đơn giản; cần tích lũy dữ liệu thực tế trước khi huấn luyện mô hình dự báo chuỗi thời gian.
\end{itemize}

\section{Hướng phát triển trong tương lai}
\begin{itemize}
  \item Tích hợp WebRTC / RTSP Gateway kết nối trực tiếp camera IP vật lý và bật backend WebGPU cho ONNX Runtime Web để tăng tốc suy luận.
  \item Bổ sung mô hình TTS tiếng Việt chất lượng cao (như VITS/XTTS tự lưu trữ hoặc dịch vụ chuyên biệt) thay thế giọng đọc mặc định của trình duyệt.
  \item Thu thập dữ liệu check-in QR thực tế dài hạn để xây dựng mô hình dự báo lưu lượng chuỗi thời gian có dải tin cậy.
\end{itemize}

\section{Lời kết}
Đề tài đã minh chứng tính khả thi và hiệu quả của việc kết hợp đồng bộ 5 module AI đa phương thức (\texttt{YOLOv8n-pose}, \texttt{Llama-4-Scout}, \texttt{Llama-3.3-70B}, \texttt{Whisper Large v3 Turbo}, \texttt{Deepgram Aura-1}) trên nền tảng web hiện đại cho bài toán chuyển đổi số bảo tàng.
"""

NHAN_XET_GVHD = r"""\chapter*{NHẬN XÉT CỦA GIÁO VIÊN HƯỚNG DẪN}
\addcontentsline{toc}{chapter}{NHẬN XÉT CỦA GIÁO VIÊN HƯỚNG DẪN}

\vspace{0.5cm}
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]
\noindent\dotfill\\[0.5cm]

\vspace{1.2cm}
\hfill
\begin{minipage}{6.5cm}
\centering
\textit{Thái Nguyên, ngày ... tháng ... năm 2026}\\[0.2cm]
\textbf{Giáo viên hướng dẫn}\\[0.15cm]
\textit{(Ký và ghi rõ họ tên)}\\[1.8cm]
\end{minipage}
"""

BIB_CONTENT = r"""@misc{ultralytics_yolov8,
  author       = {Jocher, Glenn and Chaurasia, Ayush and Qiu, Jing},
  title        = {Ultralytics YOLOv8},
  year         = {2023},
  howpublished = {\url{https://github.com/ultralytics/ultralytics}}
}

@inproceedings{radford2023whisper,
  author    = {Radford, Alec and Kim, Jong Wook and Xu, Tao and Brockman, Greg and McLeavey, Christine and Sutskever, Ilya},
  title     = {Robust Speech Recognition via Large-Scale Weak Supervision},
  booktitle = {Proceedings of the International Conference on Machine Learning (ICML)},
  year      = {2023}
}

@article{liangbarsky1984,
  author  = {Liang, You-Dong and Barsky, Brian A.},
  title   = {A New Concept and Method for Line Clipping},
  journal = {ACM Transactions on Graphics},
  volume  = {3},
  number  = {1},
  pages   = {1--22},
  year    = {1984}
}
"""

files = {
    PROJECT_DIR / "Main_DA_KLTN_ICTU.tex": MAIN_TEX,
    PROJECT_DIR / "bia" / "bia_chinh.tex": BIA_CHINH,
    PROJECT_DIR / "bia" / "bia_phu.tex": BIA_PHU,
    PROJECT_DIR / "chuong" / "loi_cam_doan.tex": LOI_CAM_DOAN,
    PROJECT_DIR / "chuong" / "loi_cam_on.tex": LOI_CAM_ON,
    PROJECT_DIR / "chuong" / "tu_viet_tat.tex": TU_VIET_TAT,
    PROJECT_DIR / "chuong" / "chuong_1.tex": CHUONG_1,
    PROJECT_DIR / "chuong" / "chuong_2.tex": CHUONG_2,
    PROJECT_DIR / "chuong" / "chuong_3.tex": CHUONG_3,
    PROJECT_DIR / "chuong" / "chuong_4.tex": CHUONG_4,
    PROJECT_DIR / "chuong" / "chuong_5.tex": CHUONG_5,
    PROJECT_DIR / "chuong" / "nhan_xet_gvhd.tex": NHAN_XET_GVHD,
    PROJECT_DIR / "Tai_lieu_tham_khao" / "tai_lieu.bib": BIB_CONTENT,
}

for path, content in files.items():
    path.write_text(content.strip() + "\n", encoding="utf-8")

print(f"Updated {len(files)} files in {PROJECT_DIR}")
