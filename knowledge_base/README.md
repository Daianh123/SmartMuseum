# SmartMuseum Knowledge Base (Bảo tàng Dân tộc học Việt Nam)

Bộ tri thức hợp nhất phục vụ **Chatbot đa phương thức**, **Vector RAG** (ChromaDB / Cloudflare Vectorize), **GraphRAG** (NetworkX) và **Nhận diện ảnh 246 lớp**.

## Cấu trúc thư mục

| Tệp | Mục đích |
| :--- | :--- |
| [custom_faqs.json](file:///f:/SmartMuseum/knowledge_base/custom_faqs.json) | Tệp FAQ đời thường & mở rộng — bạn có thể tự thêm/sửa câu hỏi–đáp tại đây rồi chạy lại script build |
| [build_knowledge_base.py](file:///f:/SmartMuseum/knowledge_base/build_knowledge_base.py) | Script tái tạo toàn bộ tri thức, gộp FAQ tùy chỉnh, chuẩn hóa độ dài chunk (`<= 780` ký tự) và sinh chunk đa ngữ `VI / EN / FR` |
| [knowledge_base.json](file:///f:/SmartMuseum/knowledge_base/knowledge_base.json) | Kho tri thức hợp nhất (`museum_profile`, `ticketing_and_rules`, `fallback_policy`, `stt_alias_index`, `exhibition_spaces`, `language_families`, `artifacts`, `ceramic_metal_superclasses`, `faqs`, `itineraries`) |
| [knowledge_graph.json](file:///f:/SmartMuseum/knowledge_base/knowledge_graph.json) | Đồ thị thực thể (`nodes` + `edges`) liên kết Hiện vật ↔ Dân tộc ↔ Ngữ hệ ↔ Phân khu ↔ Kỹ thuật tương đồng |
| [rag_chunks.jsonl](file:///f:/SmartMuseum/knowledge_base/rag_chunks.jsonl) | Các đoạn văn bản chuẩn hóa sẵn cho cả 3 ngôn ngữ (`VI`, `EN`, `FR`) kèm `metadata` cho Vector RAG |

## Cách tự bổ sung FAQ mới sau này

Mở [custom_faqs.json](file:///f:/SmartMuseum/knowledge_base/custom_faqs.json), thêm phần tử mới vào mảng JSON theo mẫu sau rồi chạy lại `python build_knowledge_base.py`:

```json
{
  "id": "faq-ten-ngan-gon",
  "category": "Thông tin tham quan",
  "question_vi": "Câu hỏi tiếng Việt...",
  "question_en": "Optional English question...",
  "question_fr": "Optional French question...",
  "answer_vi": "Câu trả lời tiếng Việt...",
  "answer_en": "Optional English answer...",
  "answer_fr": "Optional French answer...",
  "related_entity_ids": ["vme-museum"],
  "tags": ["từ khóa 1", "từ khóa 2"]
}
```

## Lệnh tạo lại bộ tri thức

```bash
python f:\SmartMuseum\knowledge_base\build_knowledge_base.py
```

## Nguồn dữ liệu đầu vào

1. [vme_knowledge.json](file:///f:/SmartMuseum/backend/vme_knowledge.json) — Dữ liệu thực tế từ `vme.org.vn` (17 hiện vật cùng toàn văn 86 đoạn bài viết, 3 phân khu, 5 ngữ hệ, giá vé & nội quy).
2. [custom_faqs.json](file:///f:/SmartMuseum/knowledge_base/custom_faqs.json) — Bộ câu hỏi đời thường của khách tham quan.
3. [vme_artifacts_metadata.json](file:///f:/SmartMuseum/ml/vme_artifacts_metadata.json) & [class_mapping_246.json](file:///f:/SmartMuseum/ml/outputs_246/class_mapping_246.json) — Ánh xạ 246 lớp thị giác.
