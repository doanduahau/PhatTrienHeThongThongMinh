# BẢNG PHÂN CÔNG VIẾT BÁO CÁO GIỮA KỲ

- **Đề tài:** Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (*Gear Shop — Nền tảng thương mại điện tử thông minh chuyên phụ kiện máy tính & góc setup*)
- **Môn học / GVHD:** Hệ thống thông minh — Ths. Nguyễn Ngọc Duy
- **Tài liệu chuẩn dùng chung:** `report_workspace/outline.md`, `report_workspace/project_scope_note.md`, `report_workspace/course_rubric_and_c3.md`
- **Lưu ý phạm vi hiện tại:** Phần đầu báo cáo (Trang bìa, Mục lục tự động, Danh mục hình/bảng/từ viết tắt) và công đoạn ghép/định dạng `.docx` sẽ thực hiện sau khi hoàn tất nội dung chính.

---

## 1. Bảng phân công tổng quan

| Thành viên | MSSV | Phần phụ trách | Số sơ đồ Mermaid |
| :--- | :---: | :--- | :---: |
| **Trần Hoàng Đạt** | `N23DCCN009` | **Chương 1** (Tổng quan & Cơ sở lý thuyết)<br>**Chương 3** (Thiết kế cho sự thông minh & Vận hành)<br>**Chương 4** (Kiểm thử PoC, Tradeoffs & Đạo đức)<br>**Phần cuối** (Kết luận, TLTK) | **6 sơ đồ**<br>(`Hình 1.1–1.2`, `3.1–3.3`, `4.1`) |
| **Phạm Văn Đoàn** | `N23DCCN010` | **Toàn bộ Chương 2** (Phân tích & Thiết kế hệ thống: Mục tiêu, Yêu cầu & 7 ràng buộc, Use Case + Activity/Sequence, ERD 19 bảng, Kiến trúc 3 service & triển khai tri thức, UI/UX) | **9 sơ đồ**<br>(`Hình 2.1–2.9`) |

---

## 2. Checklist chi tiết từng thành viên

### A. Trần Hoàng Đạt (`N23DCCN009`)
- **Chương 1:** `report_workspace/01_chuong_1.md` *(đang thực hiện)*
  - `1.1.` Đặt vấn đề và lý do chọn đề tài
  - `1.2.` Đánh giá mức độ phù hợp với Hệ thống thông minh (kèm `Bảng 1.1`)
  - `1.3.` Cơ sở lý thuyết nền tảng (kèm `Bảng 1.2`)
  - Sơ đồ Mermaid:
    - `report_workspace/diagrams/fig1_1_c3_process_mapping.mmd` (`Hình 1.1`)
    - `report_workspace/diagrams/fig1_2_learning_agent_peas.mmd` (`Hình 1.2`)
- **Chương 3:** `report_workspace/03_chuong_3.md`
  - `3.1.` Thiết kế trải nghiệm thông minh (kèm `Bảng 3.1`)
  - `3.2.` Chiến lược thu thập và chuẩn hóa dữ liệu
  - `3.3.` Thiết kế mô hình trí tuệ (kèm `Bảng 3.2`)
  - `3.4.` Xác định độ đo và giám sát tiêu chí thành công (kèm `Bảng 3.3`)
  - `3.5.` Tổ chức hệ thống, bảo trì và khắc phục lỗi (kèm `Bảng 3.4`)
  - Sơ đồ Mermaid:
    - `report_workspace/diagrams/fig3_1_smart_experience_loop.mmd` (`Hình 3.1`)
    - `report_workspace/diagrams/fig3_2_data_pipeline.mmd` (`Hình 3.2`)
    - `report_workspace/diagrams/fig3_3_ml_orchestration_lifecycle.mmd` (`Hình 3.3`)
- **Chương 4:** `report_workspace/04_chuong_4.md`
  - `4.1.` Kế hoạch kiểm thử và đánh giá hệ thống (kèm `Bảng 4.1` kết quả PoC thực tế)
  - `4.2.` Phân tích các vấn đề đánh đổi — Tradeoffs (kèm `Bảng 4.2` 6 câu hỏi Tradeoffs)
  - `4.3.` Vấn đề đạo đức, an toàn và chống lạm dụng hệ thống
  - Sơ đồ Mermaid:
    - `report_workspace/diagrams/fig4_1_eval_ab_pipeline.mmd` (`Hình 4.1`)
- **Phần cuối:** `report_workspace/05_phan_cuoi.md`
  - Kết luận và hướng phát triển
  - Tài liệu tham khảo

### B. Phạm Văn Đoàn (`N23DCCN010`)
- **Chương 2:** `report_workspace/02_chuong_2.md`
  - `2.1.` Xác định mục tiêu hệ thống (kèm `Bảng 2.1`)
  - `2.2.` Đặc tả yêu cầu hệ thống (FR/NFR) & Quản lý 7 ràng buộc vận hành (kèm `Bảng 2.2`)
  - `2.3.` Phân tích chức năng và luồng nghiệp vụ (kèm 4 bảng đặc tả Use Case `Bảng 2.3a–2.3d`)
  - `2.4.` Thiết kế dữ liệu & 19 bảng PostgreSQL (kèm `Bảng 2.4`)
  - `2.5.` Thiết kế kiến trúc hệ thống, triển khai tri thức & 5 yếu tố kiểm soát an toàn (kèm `Bảng 2.5`)
  - `2.6.` Thiết kế giao diện người dùng (UI/UX) Storefront & Admin ML
- **Sơ đồ Mermaid (9 sơ đồ trong `report_workspace/diagrams/`):**
  - `fig2_1_usecase_overview.mmd` (`Hình 2.1` — `flowchart LR`)
  - `fig2_2_activity_smart_search.mmd` (`Hình 2.2` — `flowchart TD`)
  - `fig2_3_activity_checkout_order.mmd` (`Hình 2.3` — `flowchart TD`)
  - `fig2_4_sequence_recommendation.mmd` (`Hình 2.4` — `sequenceDiagram`)
  - `fig2_5_sequence_autolearn.mmd` (`Hình 2.5` — `sequenceDiagram`)
  - `fig2_6_erd_core.mmd` (`Hình 2.6` — `erDiagram`)
  - `fig2_7_system_architecture.mmd` (`Hình 2.7` — `flowchart TB`)
  - `fig2_8_knowledge_deployment.mmd` (`Hình 2.8` — `flowchart LR`)
  - `fig2_9_ui_wireframe_map.mmd` (`Hình 2.9` — `flowchart TD`)

---

## 3. Phạm vi khi biên tập song song

Bảng phân công này là kế hoạch nội bộ của nhóm. Khi biên tập, ưu tiên [khung báo cáo hiện tại](outline.md) và các tiêu chí đọc được từ [ảnh bảng điểm](course_rubric_and_c3.md). Mô tả các chức năng thuộc thiết kế của sản phẩm hoàn chỉnh ngay trong đặc tả. Dùng bản nguyên mẫu để kiểm tra tiến độ và số liệu thực nghiệm.

## 4. Quy chuẩn văn phong báo cáo (áp dụng chung cho cả nhóm)

1. **Giọng văn kỹ thuật mạch lạc, khách quan:** Viết bằng lời văn báo cáo kỹ thuật rõ ràng; tránh câu quá dài, tránh cách nói khẩu ngữ (*cực nhẹ*, *siêu nhẹ*, *vô hình*, *hoàn toàn không gián đoạn*), tránh từ ngữ hoa mỹ (*cầu nối chuyển hóa*, *vòng khép kín*, *tách bạch rạch ròi*) và tránh khẳng định vượt quá số liệu thực nghiệm (*độ chính xác cao hơn* khi chưa có benchmark đối chứng, *yêu cầu cấp thiết*, *hoàn toàn phù hợp*).
2. **Không chèn định danh mã nguồn vào phần thuyết minh:** Tên hàm, biến API, đường dẫn URL, tên tệp `.py`/`.csv`/`.joblib` hay cú pháp khởi tạo code chỉ đặt ở phần đặc tả kỹ thuật/bảng tra cứu hoặc phụ lục khi cần; trong phần giải thích thiết kế, dùng tên tính năng và thuật ngữ tiếng Việt nhất quán (*dịch vụ nghiệp vụ*, *dịch vụ học máy*, *phương án dự phòng*, *quản trị viên*, *trang khai báo sở thích*). Giữ lại tên thuật toán, thông số thiết kế và độ đo có ý nghĩa kiểm chứng (như `K = 4`, `1.200 ms`, `Macro-F1`, `Precision@5`).
3. **Diễn đạt tiến độ bằng câu ngắn:** Mô tả hành vi trong phần thiết kế. Nêu phần đã hoàn thành hoặc cần tích hợp ở đoạn tiến độ chung.
4. **Trích dẫn tài liệu môn học bằng số `[1]`:** Không viết *"theo Chương 3"* hay *"theo Khung C3 / Slide X"* trong nội dung để tránh nhầm với Chương 3 của báo cáo; sử dụng trích dẫn `[1]` tương ứng với mục 1 trong Tài liệu tham khảo.
5. **Tiết chế in đậm, in nghiêng:** Chỉ dùng in đậm cho tiêu đề, tên bảng/hình và tên thuật ngữ quan trọng ở lần xuất hiện đầu tiên; không in đậm hoặc in nghiêng dàn trải giữa câu.
