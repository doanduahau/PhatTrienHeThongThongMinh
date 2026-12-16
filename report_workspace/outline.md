# KHUNG BÁO CÁO GIỮA KỲ MÔN HỆ THỐNG THÔNG MINH

**Đề tài:** Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (*Gear Shop — Nền tảng thương mại điện tử thông minh chuyên phụ kiện máy tính & góc setup*)  
**Giảng viên hướng dẫn:** Ths. Nguyễn Ngọc Duy  
**Tài liệu sự thật đối chiếu:** `report_workspace/project_scope_note.md` (tài liệu sự thật mã nguồn, thay cho tên gọi `system_facts.md` trong khung mẫu ban đầu) và `report_workspace/course_rubric_and_c3.md` (Barem chấm điểm & khung Chương 3).

---

## Quy tắc bắt buộc khi viết và xuất bản báo cáo

- **Định dạng nộp & văn phong:** Xuất bản thành file `.docx` hoàn chỉnh (nộp trực tiếp, không thuyết trình). Văn phong kỹ thuật mạch lạc, cô đọng; ưu tiên bảng biểu, sơ đồ minh họa và gạch đầu dòng có cấu trúc thay cho đoạn văn dài quá 6–7 dòng. Mục lục, Danh mục hình vẽ và Danh mục bảng biểu phải đánh số nhất quán và cập nhật tự động trong Word.
- **Giới hạn dung lượng:** Tối đa **60 trang**, mục tiêu tối ưu **48–52 trang** (tổng định mức từng phần bên dưới: min `48`, mục tiêu `52`, max `59` trang).
- **Quy tắc đánh số đề mục (BẮT BUỘC):** Chỉ đánh số tối đa **2 cấp** (`1.1.`, `2.3.`, `3.5.`). **Tuyệt đối không dùng đánh số 3 cấp (`x.x.x`)** ở bất kỳ đề mục nào. Các ý con bên trong dùng tiêu đề in đậm không đánh số hoặc gạch đầu dòng.
- **Chống bịa đặt & tách bạch hiện trạng:** Mọi tên bảng CSDL, API route, thuật toán, siêu tham số, tệp mô hình `.joblib`/`.manifest.json` và số liệu PoC phải trích xuất chính xác từ `report_workspace/project_scope_note.md` (đã xác minh trực tiếp trên mã nguồn). Mọi cơ chế chưa có trong code phải gắn nhãn rõ ràng là **`[Phương án thiết kế đề xuất]`** tách biệt với **`[Đã cài đặt trong mã nguồn]`**.
- **Lưu ý 3 điểm lệch giữa tài liệu cũ trong repo và mã nguồn thực tế (tránh trích sai):**
  1. **Tìm kiếm thông minh (`intent_model`):** `README.md` và `docs/Agents.md` ghi `LinearSVC`, nhưng mã nguồn thực tế (`backend/ml-service/src/algorithms/nb_regex/intent_classifier.py` và `models/intent_model.joblib`) dùng **`TfidfVectorizer(ngram_range=(1,2)) + MultinomialNB(alpha=1.0)` (Naive Bayes)**. Báo cáo chính thức phải mô tả đúng **`MultinomialNB` + Regex**.
  2. **Huấn luyện mô hình (`trainer`):** `docs/Agents.md` còn nhắc `scripts/train_*.py`, nhưng mã nguồn đã chuyển sang huấn luyện in-process trong **`src/services/training.py`** và **`src/services/trainer.py`** (cùng cấu hình tại `src/core/config.py`, không tồn tại thư mục `scripts/`).
  3. **MSSV thành viên:** `project_scope_note.md` đang ghi trùng `N23DCCN009` cho cả Trần Hoàng Đạt và Phạm Văn Đoàn; cần xác nhận lại MSSV của Phạm Văn Đoàn trước khi xuất bản Trang bìa `.docx`.
- **Quy chuẩn sơ đồ:** Toàn bộ sơ đồ viết bằng Mermaid (`.mmd`) lưu tại `report_workspace/diagrams/` (chỉ dùng `flowchart`, `sequenceDiagram`, `erDiagram`, `classDiagram`, `stateDiagram-v2`) rồi xuất ảnh độ phân giải cao (PNG/SVG >= 300 DPI) để nhúng vào `.docx`.
- **Khi xuất bản cuối:** Xóa toàn bộ ghi chú hướng dẫn cho AI Agent (các thẻ `[Đã cài đặt]`/`[Phương án thiết kế đề xuất]` chuyển thành diễn đạt học thuật tự nhiên nhưng vẫn giữ ranh giới minh bạch giữa phần đã triển khai và phần đề xuất mở rộng).

---

## Bảng phân bổ dung lượng & ánh xạ Barem chấm điểm

| Phần / Chương | Mục tiêu (biên độ) | Trọng số Barem | Điểm nhấn cốt lõi |
| :--- | :---: | :---: | :--- |
| **Phần đầu báo cáo** | **4 trang** (4–5) | Trình bày (1.0 đ) | Trang bìa, Phân công, Mục lục, Danh mục hình/bảng/từ viết tắt |
| **Chương 1:** Tổng quan & Cơ sở lý thuyết | **7 trang** (6–8) | Lý thuyết (1.0 đ) | 4 dạng bài toán C3, 6 bước C3, PEAS/Learning Agent, 5 thuật toán gắn trực tiếp vào đề tài |
| **Chương 2:** Phân tích & Thiết kế hệ thống | **21 trang** (20–23) | Phân tích thiết kế (6.0 đ) | Trọng tâm 60% điểm: Mục tiêu, Yêu cầu & 7 ràng buộc, Use Case + Activity/Sequence, 19 bảng CSDL, Kiến trúc 3 service + triển khai tri thức + 5 kiểm soát an toàn, UI/UX wireframe |
| **Chương 3:** Thiết kế cho sự thông minh & Vận hành | **13 trang** (12–14) | Thiết kế thông minh (2.0 đ) | Phủ đủ khung C3: 4 vai trò trải nghiệm thông minh (+UI đúng/sai), Bootstrap/Usage/Bias, 5 mô hình & ngưỡng "đủ thông minh", Telemetry/độ đo, Tổ chức/tích hợp/4 lỗi/4 cách khắc phục |
| **Chương 4:** Kiểm thử, Đánh đổi & Đạo đức | **5 trang** (4–6) | PoC (+0.5 đ) + C3 | PoC thật từ repo (`53/53` pytest, `37/39` Node test, `5` manifest), Offline/Online & 3 đặc tính, 6 câu hỏi Tradeoffs, Đạo đức & 3 nguy cơ C3 |
| **Phần cuối báo cáo** | **2 trang** (2–3) | Trình bày + Phụ lục (+0.5 đ) | Kết luận & hướng phát triển, TLTK chuẩn, Bảng ánh xạ Chương 3 |
| **Tổng cộng** | **52 trang** (48–59) | **10.0 + 0.5 đ** | Đạt mục tiêu 48–52 trang, không vượt trần 60 trang |

---

## Cấu trúc chi tiết từng phần

### PHẦN ĐẦU BÁO CÁO (Mục tiêu: 4 trang | Biên độ: 4–5 trang)

- **Trang bìa (1 trang):** Tên trường/khoa, môn học *Hệ thống thông minh*, giảng viên hướng dẫn *Ths. Nguyễn Ngọc Duy*, tên đề tài *Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (Gear Shop)*, danh sách sinh viên (*Trần Hoàng Đạt - N23DCCN009*, *Phạm Văn Đoàn - [xác nhận lại MSSV]*).
- **Bảng phân công công việc (0.5–1 trang):** Bảng chia vai trò 2 thành viên theo các mảng thực tế của đề tài (Backend Business + Prisma DB, ML Service + 5 thuật toán + Data Sync/AutoLearn, Frontend Storefront + Admin ML phi kỹ thuật, Kiểm thử & Soạn thảo báo cáo).
- **Mục lục tự động (1 trang):** Hiển thị tối đa 2 cấp đề mục (`1.1.`, `2.1.`,...).
- **Danh mục hình vẽ, Danh mục bảng biểu & Danh mục từ viết tắt (1.5 trang):** Liệt kê tự động toàn bộ Hình (`Hình 1.1`–`Hình 4.1`), Bảng (`Bảng 1.1`–`Bảng PL.1`) và các từ viết tắt trọng yếu (`AI`, `API`, `ORM`, `ML`, `TF-IDF`, `FP-Growth`, `K-Means`, `k-NN`, `NB`, `PEAS`, `JWT`, `HTTP`, `FP/FN`, `CTR`, `NDCG@K`, `PoC`).

---

### CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI VÀ CƠ SỞ LÝ THUYẾT (Mục tiêu: 7 trang | Biên độ: 6–8 trang)
*(Mục tiêu Barem: 1.0 điểm Tìm hiểu lý thuyết — cô đọng, đúng trọng tâm; kết mỗi phần lý thuyết phải chỉ rõ áp dụng vào phần nào của đề tài.)*

- **1.1. Đặt vấn đề và lý do chọn đề tài (~2 trang)**
  - **Bối cảnh & bài toán thực tế:** Người mua phụ kiện máy tính & góc setup (*Gear Shop*) phải đối mặt với hàng trăm sản phẩm (`405` sản phẩm thuộc `9` danh mục chuyên biệt: chuột, bàn phím, tai nghe, soundcard, ghế, bàn, arm màn hình, lót chuột, phụ kiện công thái học) có thông số kỹ thuật đa dạng (`DPI/polling rate`, `switch`, `layout`, `rapid trigger`, `hotswap`, `tải trọng`, `kết nối`). Tìm kiếm từ khóa truyền thống không hiểu truy vấn tự nhiên tiếng Việt (ví dụ: *"chuột không dây nhẹ dưới 1 triệu"*), còn danh sách tĩnh không đáp ứng nhu cầu cá nhân hóa hay gợi ý mua kèm theo giỏ hàng.
  - **Mục tiêu, phạm vi và đối tượng đề tài:** Xây dựng hệ thống thương mại điện tử thông minh 3 service (**Next.js 16 + Express/Prisma + FastAPI/scikit-learn** dùng chung PostgreSQL) phục vụ 2 nhóm người dùng: Khách hàng mua sắm/tìm kiếm/nhận gợi ý và Quản trị viên phi kỹ thuật vận hành cửa hàng và "Dạy gợi ý" (`/admin/ml`, `/admin/ml/day-goi-y`). Tách bạch ranh giới giữa phần đã cài đặt trong mã nguồn và phần kiến trúc giám sát/đánh giá đề xuất mở rộng.

- **1.2. Đánh giá mức độ phù hợp với Hệ thống thông minh (~1.5 trang)**
  - **Trả lời câu hỏi cốt lõi C3 (*Thông minh có phải là cách tiếp cận phù hợp không?*):** Phân tích theo **4 dạng bài toán tổng quát** (Slide C3 Part 1, Slides 3–5):
    - *Vấn đề lớn:* Nhiều biến số và điều kiện kết hợp (thông số riêng từng danh mục từ `mice`, `keyboards`, `headphones`, `setups`, `mousepads` + hành vi `product_views`, `orders`, `ratings`), người dùng hỗ trợ cải thiện qua đánh giá và tương tác.
    - *Vấn đề mở:* Không có một công thức cố định; danh mục sản phẩm mới (`CategorySpec` động), xu hướng gear (ví dụ `Rapid Trigger`) và bộ câu tìm kiếm `SearchSample` liên tục mở rộng.
    - *Bài toán thay đổi theo thời gian:* Sở thích người dùng dịch chuyển theo phiên xem (`product_views` trong 30 ngày), giỏ hàng thay đổi tức thời và xu hướng mua kèm biến động theo mùa/đợt hàng $\Rightarrow$ cần cơ chế tự động đồng bộ và học lại (`AutoLearnScheduler`).
    - *Vấn đề khó nội tại:* Hiểu ý định và trích xuất ràng buộc kỹ thuật từ câu tiếng Việt tự nhiên, cân bằng xếp hạng nổi bật đa tiêu chí và phát hiện luật kết hợp không hiển nhiên.
  - **Bảng 1.1:** Bảng ánh xạ 4 dạng bài toán C3 $\rightarrow$ biểu hiện thực tế trên website Gear Shop $\rightarrow$ lý do cần cách tiếp cận thông minh thay cho rule tĩnh thuần túy.

- **1.3. Cơ sở lý thuyết nền tảng (~3.5 trang)**
  - **Quy trình xây dựng và triển khai Hệ thống thông minh (C3 Part 1 & 2):** Tóm tắt ngắn gọn quy trình **6 bước** (Tìm hiểu bài toán $\rightarrow$ Xác định mục tiêu $\rightarrow$ Thu thập dữ liệu $\rightarrow$ Xác định độ đo $\rightarrow$ Áp dụng Học máy $\rightarrow$ Bảo trì và cải thiện) cùng vòng đời Tổ chức – Tradeoffs – Đạo đức. *Áp dụng vào đề tài:* mỗi bước tương ứng trực tiếp với các Chương 2, 3, 4 của hệ thống Gear Shop.
  - **Sơ đồ `Hình 1.1` (`report_workspace/diagrams/fig1_1_c3_process_mapping.mmd`, `flowchart LR`):** Quy trình 6 bước C3 ánh xạ vào luồng dữ liệu & 5 khối thông minh của Gear Shop.
  - **Khái niệm AI (*Acting Rationally*) và Tác tử thông minh (`PEAS`, `Learning Agent` — Russell & Norvig 2010, Ch. 1.1, 2.3–2.4):**
    - Định nghĩa hành động hợp lý và phân tích **PEAS** cho tác tử gợi ý & tìm kiếm Gear Shop (*Performance measure, Environment, Actuators, Sensors*).
    - Mô hình **4 thành phần của Learning Agent** (*Performance element, Learning element, Critic, Problem generator*) ánh xạ vào `ModelStore` + `training.py` + cơ chế ghi nhận `product_views`/`orders`/`ratings` + khuyến khích khám phá/fallback.
    - **Bảng 1.2:** Bảng đặc tả PEAS & 4 thành phần Learning Agent của Gear Shop.
    - **Sơ đồ `Hình 1.2` (`report_workspace/diagrams/fig1_2_learning_agent_peas.mmd`, `flowchart TB`):** Kiến trúc Learning Agent gắn với vòng phản hồi cửa hàng phụ kiện máy tính.
  - **Các thuật toán học máy áp dụng (chỉ giới thiệu bản chất ngắn gọn, KHÔNG so sánh ở đây; kết mỗi mục nêu rõ áp dụng vào đâu):**
    - *Decision Tree (ID3/CART — Entropy)* (R&N Ch. 18.3) $\rightarrow$ xếp hạng **Sản phẩm nổi bật** (`decision_tree/`).
    - *TF-IDF + Cosine Similarity + k-NN (`NearestNeighbors`)* (R&N Ch. 18.8.1, Ch. 22.2–22.3; `scikit-learn`) $\rightarrow$ tìm **Sản phẩm tương tự** (`knn/`).
    - *Khai phá luật kết hợp FP-Growth* (Han et al., `mlxtend`) $\rightarrow$ gợi ý **Thường mua kèm** (`fp_growth/`).
    - *K-Means Clustering + Cosine Similarity* (R&N Ch. 20; `scikit-learn`) $\rightarrow$ **Gợi ý cá nhân hóa ("Gợi ý cho bạn")** (`cosine_kmeans/`).
    - *TF-IDF + Multinomial Naive Bayes + Regex* (R&N Ch. 13.5, Ch. 20.2, Ch. 22) $\rightarrow$ **Tìm kiếm thông minh tiếng Việt** (`nb_regex/`).
  - **Công nghệ và nền tảng phát triển:** Bảng tóm tắt 3 tầng công nghệ thực tế (**Next.js 16.4.6 / React 19.3.0 / Tailwind CSS 4.3.3**, **Node.js ESM / Express 4.21.2 / Prisma ORM 6.0.0**, **Python 3.11+ / FastAPI >=0.115 / scikit-learn >=1.3 / mlxtend >=0.23**, **PostgreSQL 16**).

---

### CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG (Mục tiêu: 21 trang | Biên độ: 20–23 trang — Trọng tâm 6.0/10 điểm)
*(Mở đầu chương tự nhiên bằng 2–3 câu: Chương 2 tập trung phân tích và thiết kế phần hệ thống phần mềm nền tảng; lớp trí thông minh và cơ chế vận hành đặt lên trên sẽ được trình bày ở Chương 3. Tách bạch rõ phần **[Đã cài đặt]** và **[Phương án thiết kế đề xuất]**.)*

- **2.1. Xác định mục tiêu hệ thống (~1.5 trang)**
  - **Mục tiêu nghiệp vụ & 3 tiêu chí mục tiêu hiệu quả (C3 Part 1, Slides 6–7):**
    - Trình bày mục tiêu ở cả hai mức *trừu tượng* (nâng cao trải nghiệm chọn đúng gear, tăng tỷ lệ chuyển đổi và giá trị đơn hàng) và *cụ thể đo lường được* (giảm thời gian tìm sản phẩm phù hợp qua tìm kiếm thông minh, tăng tỷ lệ thêm vào giỏ từ các khối gợi ý, đảm bảo API storefront không gián đoạn nhờ fallback < `1200ms`).
  - **Mục tiêu người dùng:** Chia theo 2 vai trò thực tế: *Khách hàng* (tìm nhanh đúng thông số kỹ thuật, so sánh sản phẩm tương tự, chọn combo phụ kiện tương thích) và *Quản trị viên phi kỹ thuật* (quản lý cửa hàng, cấu hình thông số động, điều chỉnh luật dạy gợi ý và bật/tắt tự động học mà không cần biết kỹ thuật ML).
  - **Bảng 2.1:** Ma trận mục tiêu nghiệp vụ – mục tiêu người dùng kiểm chứng theo 3 tiêu chí C3 (*Truyền đạt rõ kết quả mong muốn – Có thể đạt được – Đo lường được*).

- **2.2. Đặc tả yêu cầu hệ thống (~3 trang)**
  - **Yêu cầu chức năng (FR) [Đã cài đặt]:** Phân nhóm rõ ràng theo mã `FR-01`..`FR-xx`:
    - Nhóm 1: Xác thực & Tài khoản (`JWT httpOnly`, đăng ký/đăng nhập/quên mật khẩu/xác thực email, `isLocked`, khai báo sở thích `/so-thich`).
    - Nhóm 2: Danh mục, Sản phẩm & Thông số động (`9` danh mục, `CategorySpec`, 5 bảng thông số chi tiết + `specs` JSONB).
    - Nhóm 3: Giỏ hàng, Thanh toán & Đơn hàng (`Cart`, `COD`/`bank_transfer` optimistic claim, vòng đời `pending → confirmed → shipping → delivered / cancelled`).
    - Nhóm 4: Đánh giá, Nhận xét & Ghi nhận tương tác (`Rating` `DG-XXXX` với `FOR UPDATE`, `Review` `NX-XXXX` chỉ người đã mua, `ProductView` tối đa `100` sản phẩm/`30` ngày).
    - Nhóm 5: 5 tính năng thông minh trên Storefront (Tìm kiếm thông minh, Sản phẩm tương tự, Thường mua kèm theo sản phẩm & giỏ hàng, Sản phẩm nổi bật, Gợi ý cho bạn) kèm fallback Prisma bắt buộc.
    - Nhóm 6: Quản trị cửa hàng & Quản trị ML phi kỹ thuật (`/admin/ml`, `/admin/ml/day-goi-y` với 3 tab *Mua kèm*, *Nổi bật*, *Tìm kiếm*).
  - **Yêu cầu phi chức năng (NFR):**
    - *[Đã cài đặt]:* Hiệu năng & độ sẵn sàng (`ML_TIMEOUT_MS=1200ms`, fallback tức thì), bảo mật (`bcryptjs` 10 rounds, JWT trong cookie `httpOnly` qua `/api/proxy/[...path]`, header `X-Internal-Token` cho `/admin/*` ML, tài khoản PostgreSQL `ml_reader` chỉ đọc `commit=False`), tính khả dụng phi kỹ thuật trên `/admin/ml`.
    - *[Phương án thiết kế đề xuất]:* Rate limiting trên `POST /api/products/:id/view`, giám sát SLA p95/p99 tập trung và cảnh báo drift.
  - **Quản lý 7 ràng buộc vận hành (C3 Part 1, Slides 21–22):**
    - **Bảng 2.2:** Đối chiếu đủ **7 ràng buộc** của Slide Chương 3 với thiết kế Gear Shop: (1) Giới hạn CPU/RAM trên cấu hình không GPU (`5` `.joblib` ~`11.1 MB`); (2) Đủ nhỏ để phân phối qua atomic save + `ModelStore`; (3) Đầu vào sẵn có lúc chạy (`product_id`, `user_id`, `query` khớp 100% lúc inference); (4) Chi phí vòng đời hợp lý (`Single CSV Source of Truth`, không dùng dịch vụ GPU đắt đỏ); (5) Bền vững trước thay đổi nhân sự/lỗi con người (`ml_curation.json` + validation Zod/Pydantic + fallback Prisma); (6) Tốc độ tạo tri thức đủ nhanh (in-process `training.py` + hash fingerprint tránh train thừa); (7) Độ chính xác ở mức *"đủ thông minh"* linh hoạt theo vị trí hiển thị.

- **2.3. Phân tích chức năng và luồng nghiệp vụ (~5.5 trang)**
  - **Sơ đồ Use Case tổng quát và phân rã:**
    - **Sơ đồ `Hình 2.1` (`report_workspace/diagrams/fig2_1_usecase_overview.mmd`, `flowchart LR`):** Mô tả 4 tác nhân (*Khách vãng lai*, *Khách hàng đăng nhập*, *Quản trị viên*, *ML Service / AutoLearnScheduler*) và 4 cụm Use Case (Mua sắm & Đơn hàng, Khám phá & Tìm kiếm thông minh, Tương tác & Sở thích, Quản trị & Dạy gợi ý). *(Nêu rõ ranh giới các Use Case đã cài đặt và phần Telemetry/A/B đề xuất).*
  - **Đặc tả chi tiết các Use Case cốt lõi (Bảng 2.3a–2.3d):** Đặc tả chuẩn (Tên UC, Tác nhân, Tiền điều kiện, Luồng chính, Luồng rẽ nhánh/Fallback, Hậu điều kiện) cho 4 Use Case trọng tâm:
    1. *UC1: Tìm kiếm sản phẩm thông minh* (`GET /api/products/search/smart`)
    2. *UC2: Xem gợi ý sản phẩm cá nhân hóa & tương tự / mua kèm* (`/similar`, `/bundles`, `/for-you`, `/cart/suggestions`)
    3. *UC3: Đặt hàng và đánh giá sản phẩm* (`POST /api/orders`, `POST /api/products/:id/rating|reviews`)
    4. *UC4: Dạy gợi ý và kích hoạt Tự động học* (`/admin/ml`, `/admin/ml/day-goi-y`)
  - **Sơ đồ hoạt động (Activity Diagram):**
    - **Sơ đồ `Hình 2.2` (`report_workspace/diagrams/fig2_2_activity_smart_search.mmd`, `flowchart TD`):** Luồng xử lý từ khi người dùng nhập câu tiếng Việt $\rightarrow$ ML `/search/parse` (MultinomialNB + Regex) $\rightarrow$ nhánh `should_query_db=true` (dựng `buildSmartSearchWhere`) vs `should_query_db=false` vs nhánh lỗi/timeout ML (fallback Prisma theo tên/hãng).
    - **Sơ đồ `Hình 2.3` (`report_workspace/diagrams/fig2_3_activity_checkout_order.mmd`, `flowchart TD`):** Luồng Giỏ hàng $\rightarrow$ Gợi ý mua kèm $\rightarrow$ Thanh toán (COD / chuyển khoản) $\rightarrow$ Lưu `orders`/`order_items` làm đầu vào cho FP-Growth.
  - **Sơ đồ tuần tự (Sequence Diagram):**
    - **Sơ đồ `Hình 2.4` (`report_workspace/diagrams/fig2_4_sequence_recommendation.mmd`, `sequenceDiagram`):** Tuần tự gọi API gợi ý Storefront $\rightarrow$ Next.js Proxy (`httpOnly`) $\rightarrow$ Express `recommendation.service.js` $\rightarrow$ `ml.client.js` (timeout `1200ms`) $\rightarrow$ nhánh ML trả `product_id + score` và nhánh Fallback Prisma $\rightarrow$ Hydrate giá/ảnh/tồn kho từ PostgreSQL.
    - **Sơ đồ `Hình 2.5` (`report_workspace/diagrams/fig2_5_sequence_autolearn.mmd`, `sequenceDiagram`):** Tuần tự Admin bấm *Cập nhật gợi ý ngay* (hoặc `AutoLearnScheduler` kích hoạt theo chu kỳ) $\rightarrow$ `sync_db_to_csv()` $\rightarrow$ `training.py` tuần tự 5 model $\rightarrow$ `ModelStore.reload()` + polling tiến độ 2.5s.

- **2.4. Thiết kế dữ liệu (~4.5 trang)**
  - **Sơ đồ thực thể kết hợp (ERD) / Sơ đồ lớp dữ liệu:**
    - **Sơ đồ `Hình 2.6` (`report_workspace/diagrams/fig2_6_erd_core.mmd`, `erDiagram`):** Thể hiện toàn bộ **19 model** trong `backend/business-service/prisma/schema.prisma` chia làm 3 cụm rõ ràng: (1) Người dùng – Giỏ hàng – Đơn hàng (`User`, `Cart`, `CartItem`, `Order`, `OrderItem`, `ShippingMethod`); (2) Danh mục – Thương hiệu – Sản phẩm & Chi tiết (`Category`, `CategorySpec`, `Brand`, `Product`, `Mouse`, `Keyboard`, `Headphone`, `Setup`, `Mousepad`); (3) Tương tác & Dữ liệu huấn luyện (`Rating`, `Review`, `ProductView`, `SearchSample`). *(Ghi chú bổ sung về kho tệp đồng bộ `data/*.csv` và `data/ml_curation.json` bên ML service).*
  - **Thiết kế cơ sở dữ liệu vật lý [Đã cài đặt]:**
    - **Bảng 2.4:** Bảng từ điển dữ liệu tóm tắt 19 bảng PostgreSQL (Tên bảng vật lý, Khóa chính/Mã sinh chuỗi `DH-XXXX`/`DG-XXXX`/`NX-XXXX`/`VC-XXXX`, Quan hệ, Chỉ mục & Ràng buộc toàn vẹn quan trọng như `FOR UPDATE` trên `Product.rating`, `@@unique([userId, productId])`, cascade/restrict).
  - **Thiết kế dữ liệu ghi nhận tương tác và ngữ cảnh:** *(Chỉ mô tả cấu trúc lưu trữ; cơ chế vận hành và chuẩn hóa trình bày ở mục 3.2).*
    - *[Đã cài đặt]:* `ProductView` (`user_id`, `product_id`, `view_count`, `updated_at`, retention 100 SP/30 ngày), `User.recommendation_preferences` (JSONB) & `preferences_completed_at`, `Rating`, `Review`, `OrderItem` (snapshot giá), `SearchSample`, và `ml_curation.json` (`auto_learn`, `featured_rules`, `bundle_samples`, `_last_fingerprint`).
    - *[Phương án thiết kế đề xuất]:* Bảng `ml_telemetry_logs` / `recommendation_impressions` (lưu `request_id`, `user_id`, `endpoint`, `model_version`, `source`, `latency_ms`, `recommended_ids`, `clicked_product_id`, `ab_variant`) để phục vụ giám sát trực tuyến ở Chương 3–4.

- **2.5. Thiết kế kiến trúc hệ thống và môi trường triển khai (~3.5 trang)**
  - **Kiến trúc tổng thể hệ thống [Đã cài đặt]:**
    - **Sơ đồ `Hình 2.7` (`report_workspace/diagrams/fig2_7_system_architecture.mmd`, `flowchart TB`):** Kiến trúc 3 service (`Frontend Next.js 16 :3000` $\leftrightarrow$ `Business Service Express+Prisma :5001` $\leftrightarrow$ `ML Service FastAPI :8000` loopback) cùng kết nối `PostgreSQL` (Express đọc/ghi vs `ml_reader` chỉ `SELECT`). Nêu rõ nguyên tắc tách biệt: Business Service là nguồn sự thật nghiệp vụ; ML chỉ trả `product_id + score` hoặc `hard_constraints`.
  - **Kiến trúc triển khai tri thức (C3 Part 1, Slide 20):** *(Chỉ vẽ sơ đồ thành phần và phân tích kiến trúc; chi tiết mô hình trình bày ở mục 3.3).*
    - Đối chiếu **3 hướng triển khai trong Slide C3** (đóng gói lên máy khách / sao chép lên máy chủ & restart / phân vùng giữa máy khách – dịch vụ – back-end): Gear Shop áp dụng **phân vùng 3 tầng** kết hợp **đóng gói tri thức `.joblib` + `.manifest.json` tại ML service và hot-reload thread-safe (`ModelStore`) không cần restart**.
    - **Sơ đồ `Hình 2.8` (`report_workspace/diagrams/fig2_8_knowledge_deployment.mmd`, `flowchart LR`):** Luồng đóng gói & phân phối tri thức (`PostgreSQL + ml_curation.json` $\rightarrow$ `Single CSV Source of Truth` $\rightarrow$ `Atomic .joblib + .manifest.json` $\rightarrow$ `ModelStore` trên RAM).
  - **Môi trường triển khai và 5 yếu tố kiểm soát an toàn (C3 Part 1, Slide 19):**
    - Mô tả môi trường chạy local không Docker (Node.js 20+, Python 3.11+ `venv`, PostgreSQL 16).
    - **Bảng 2.5:** Phân tích **5 yếu tố kiểm soát an toàn khi thực thi** theo Slide 19 trên Gear Shop: (1) *Trạng thái hệ thống tại một thời điểm* (`/health`, `/ready`, `AutoLearnScheduler`, cờ `isActive`, tồn kho); (2) *Thuộc tính nội dung tương tác* (thông số kỹ thuật từ 5 bảng chi tiết + `specs` JSONB); (3) *Lịch sử tương tác* (`product_views`, `order_items`, `ratings`); (4) *Thuộc tính người dùng* (`role`, `isLocked`, `recommendation_preferences`); (5) *Chỉ số cảm biến liên quan* (trên ứng dụng web không có cảm biến phần cứng IoT; thay thế bằng tín hiệu ngữ cảnh trình duyệt/phiên như slug danh mục đang xem, nội dung giỏ hàng hiện tại, tham số lọc và độ trễ timeout `1200ms`).

- **2.6. Thiết kế giao diện người dùng (UI/UX) (~3 trang)**
  - *(Chỉ trình bày bố cục wireframe, luồng màn hình và vị trí đặt khối gợi ý/trạng thái; cơ chế tương tác thông minh trình bày ở mục 3.1).*
  - **Nguyên tắc giao diện (`docs/UI-UX-SKILLS.md`) [Đã cài đặt]:** Storefront nền trắng kết hợp điểm nhấn xanh và bề mặt tối có chủ đích cho Hero/Thanh tìm kiếm thông minh; giao diện Admin ML giữ nguyên ngôn ngữ cửa hàng phi kỹ thuật.
  - **Wireframe các màn hình Storefront chính & vị trí hiển thị kết quả mô hình:**
    - Trang chủ `/` (Hero, Thanh tìm kiếm thông minh, Khối *Sản phẩm nổi bật*, Khối *Dành riêng cho bạn*) & Trang khai báo sở thích `/so-thich`.
    - Trang Chi tiết `/san-pham/[id]` (Vị trí khối *Sản phẩm tương tự*, *Thường mua kèm* và khu vực *Đánh giá/Nhận xét*).
    - Trang Giỏ hàng `/gio-hang` (*Gợi ý mua kèm theo giỏ hàng*) & Trang Tìm kiếm `/san-pham?smart=1` (hiển thị thẻ bộ lọc đã trích xuất và trạng thái khi không khớp/ngoài phạm vi — phục vụ tiêu chí điểm thưởng +0.5đ).
  - **Wireframe màn hình Quản trị phi kỹ thuật (`/admin/ml` & `/admin/ml/day-goi-y`) [Đã cài đặt] & Wireframe đề xuất Dashboard giám sát `[Phương án thiết kế đề xuất]`:**
    - **Sơ đồ `Hình 2.9` (`report_workspace/diagrams/fig2_9_ui_wireframe_map.mmd`, `flowchart TD`):** Bản đồ cấu trúc màn hình Storefront, Admin ML hiện tại và vùng đặt widget trạng thái dự đoán/giám sát telemetry đề xuất. *(Kèm mô tả khung wireframe chi tiết dạng bảng/khối trực quan hoặc ảnh chụp màn hình thực tế từ `frontend/` khi viết báo cáo).*

---

### CHƯƠNG 3: THIẾT KẾ CHO SỰ THÔNG MINH VÀ TỔ CHỨC VẬN HÀNH (Mục tiêu: 13 trang | Biên độ: 12–14 trang — Trọng tâm 2.0/10 điểm)
*(Bám sát 100% khung kiến thức Chương 3 Slide Part 1 & Part 2 gắn trực tiếp vào Gear Shop.)*

- **3.1. Thiết kế trải nghiệm thông minh (~2.5 trang)**
  - **4 vai trò của trải nghiệm thông minh hiệu quả (C3 Part 1, Slides 13–18):**
    1. *Thể hiện trí thông minh cho người dùng:* Thay đổi kết quả và giao diện theo độ tin cậy & loại dự đoán — `SmartSearch` hiển thị danh sách khớp kèm `analysis` (`hard_constraints` đã hiểu); `ForYou` tự động chuyển giữa chế độ cá nhân hóa từ lịch sử xem (`ml`), sở thích onboarding (`/so-thich`) và fallback (`cold_start`).
    2. *Đạt được các mục tiêu của hệ thống:* Thúc đẩy hành động đúng hướng (nút thêm nhanh vào giỏ trên khối *Thường mua kèm*, lọc ngay theo thuộc tính trích xuất, điều hướng trang `/so-thich` cho người dùng mới).
    3. *Giảm thiểu mọi sai sót thông minh (3 câu hỏi thiết kế + trạng thái UI cho điểm khuyến khích +0.5đ):*
       - Phân loại lỗi hệ thống có thể mắc và tần suất kỳ vọng trên 5 tính năng.
       - Phân tách rạch ròi: **(a) Lỗi người dùng nhận ra & tự sửa được** (ví dụ: tìm kiếm hiểu thiếu ràng buộc giá/switch $\rightarrow$ UI hiển thị chip ràng buộc/bộ lọc để người dùng xóa hoặc chỉnh tay; gợi ý tương tự lệch nhu cầu $\rightarrow$ người dùng bỏ qua hoặc chọn danh mục khác) vs **(b) Lỗi người dùng không thể nhận ra** (ví dụ: hiểu sai hoàn toàn truy vấn thành ngoài phạm vi `should_query_db=false` gây rỗng, hoặc đề xuất phụ kiện không tương thích trong *Thường mua kèm* nếu thiếu kiểm tra danh mục).
       - **Bảng 3.1:** Bảng trạng thái UI tương ứng khi dự đoán tự tin cao / độ tin cậy thấp / ngoài phạm vi / ML lỗi fallback *(gắn trực tiếp với yêu cầu điểm thưởng +0.5đ)*.
    4. *Tạo dữ liệu để phát triển hệ thống (3 khía cạnh):*
       - *Ngữ cảnh tương tác* (trang sản phẩm đang xem, câu truy vấn, giỏ hàng) $\rightarrow$ *Hành động người dùng* (xem chi tiết `ProductView`, thêm giỏ, đặt hàng `OrderItem`, chấm sao `Rating`) $\rightarrow$ *Kết quả* (hoàn tất mua hay hủy đơn, giữ nguyên hay chỉnh sửa bộ lọc). *(Ghi rõ phần nào đã lưu trong DB, phần log click/impression thuộc `[Phương án thiết kế đề xuất]`)*.
  - **Sơ đồ `Hình 3.1` (`report_workspace/diagrams/fig3_1_smart_experience_loop.mmd`, `flowchart LR`):** Vòng khép kín 4 vai trò trải nghiệm thông minh và 3 khía cạnh sinh dữ liệu trên Gear Shop.

- **3.2. Chiến lược thu thập và chuẩn hóa dữ liệu (~2.5 trang)**
  - **Dữ liệu khởi động (`Bootstrap` — C3 Part 1, Slides 23–24) [Đã cài đặt]:**
    - Kết hợp nguồn dữ liệu danh mục sản phẩm tự biên tập chuẩn hóa (`405` sản phẩm trong `data/products/*.csv` thuộc `9` danh mục), `250` câu mẫu tiếng Việt trong `SearchSample` (`150` `tim_kiem_san_pham`, `100` `ngoai_pham_vi` seed bởi `seed-search.js`), tập mẫu khởi tạo cho `DecisionTree_SanPhamNoiBat.csv` (`405` dòng gắn nhãn theo luật `featured_rules`), `FPGrowth_ThuongMuaKem.csv` (`5` dòng) và `CosineKMeans_GoiYChoBan.csv` (`22` lượt xem).
  - **Dữ liệu thu thập trong quá trình sử dụng (C3 Part 1, Slides 25):**
    - *Gắn với tác vụ tự nhiên:* Ghi nhận thụ động `POST /api/products/:id/view` (`ProductView`), hành vi đặt hàng (`Order`/`OrderItem` chưa hủy), đánh giá sao (`Rating`) và nhận xét người mua (`Review`).
    - *Tạo trải nghiệm chủ động thu thập dữ liệu:* Màn hình `/so-thich` cho khách hàng mới khai báo nhu cầu và giao diện `/admin/ml/day-goi-y` cho quản trị viên bổ sung `bundle_samples`, `featured_rules`, `SearchSample`.
    - *[Phương án thiết kế đề xuất]:* Thử nghiệm nhiều mức dung lượng mẫu (ví dụ 200 $\rightarrow$ 500 $\rightarrow$ 1.000 `SearchSample`; tăng lịch sử đơn hàng để kích hoạt `n_clusters = 4` cho `KMeans`) nhằm xác định ngưỡng bão hòa chất lượng.
  - **4 tiêu chuẩn dữ liệu tốt & Kiểm soát thành kiến (C3 Part 1, Slides 8–9):**
    - Đối chiếu 4 tiêu chuẩn: *Chứa ngữ cảnh và kết quả*, *Bao hàm ý định người dùng*, *Phản ánh tương tác thực tế*, *Ít thành kiến chủ quan*.
    - Cơ chế chuẩn hóa đã có trong `src/services/data_sync.py` (`sync_db_to_csv`: chỉ lấy `is_active = true`, bỏ đơn hủy, chặn tỷ lệ lệch bằng giữ CSV 2 nhãn nếu DB chưa đủ nhãn `0/1`, giới hạn `LEAST(view_count, 3)` để tránh một user xem lặp làm lệch vector sở thích, giữ tối đa 100 sản phẩm/30 ngày).
    - Nêu rõ rủi ro thiên kiến hiện tại (popularity bias ở `Decision Tree` do `sold_count` hiện mới có trọng số `0.0` và cold-start ít dữ liệu) cùng hướng khắc phục `[Phương án thiết kế đề xuất]`.
  - **Sơ đồ `Hình 3.2` (`report_workspace/diagrams/fig3_2_data_pipeline.mmd`, `flowchart TD`):** Quy trình Bootstrap $\rightarrow$ Thu thập Usage $\rightarrow$ Đồng bộ sạch `Single CSV Source of Truth` $\rightarrow$ Huấn luyện & Kiểm soát thành kiến.

- **3.3. Thiết kế mô hình trí tuệ (~3 trang)**
  - **5 bài toán dự đoán và dữ liệu đầu vào/đầu ra [Đã cài đặt]:**
    - Ánh xạ với các dạng dự đoán trong C3 Slide 11 (*phân loại, ước tính xác suất, tìm kiếm sự phù hợp, khai phá mẫu kết hợp*):
      1. *Xếp hạng Sản phẩm nổi bật* (`DecisionTreeClassifier` — phân loại nhị phân + xác suất lá)
      2. *Sản phẩm tương tự* (`TfidfVectorizer` + `MinMaxScaler` + `NearestNeighbors` cosine — tìm kiếm sự phù hợp)
      3. *Thường mua kèm* (`FPGrowthRecommender` — luật kết hợp `support/confidence/lift` + fallback pairwise)
      4. *Gợi ý cá nhân hóa* (`KMeans` + `cosine_similarity` — phân cụm hành vi + xếp hạng tương đồng)
      5. *Tìm kiếm thông minh* (`TfidfVectorizer` + `MultinomialNB` + `Regex` — phân loại ý định `tim_kiem_san_pham`/`ngoai_pham_vi` + trích xuất `hard_constraints`).
  - **Bảng 3.2 (So sánh và lý do lựa chọn thuật toán):** Đối chiếu từng bài toán: Thuật toán đã chọn trong mã nguồn vs Các phương án thay thế (ví dụ Deep Learning/BERT/NCF/Collaborative Filtering thuần) về *Độ phức tạp CPU/RAM*, *Nhu cầu dữ liệu*, *Khả năng giải thích*, *Độ trễ suy luận* và *Lý do lựa chọn* phù hợp bối cảnh Gear Shop không GPU.
  - **Xác định ngưỡng độ chính xác mục tiêu ("đủ thông minh" — C3 Part 1, Slide 22):**
    - Giải thích nguyên tắc *"đủ thông minh"* linh hoạt theo rủi ro sai sót: khối gợi ý tương tự/nổi bật không cần độ chính xác tuyệt đối nhưng phải nhanh (`< 1200ms`) và cùng ngữ cảnh danh mục; khối tìm kiếm thông minh cần Recall cao với truy vấn hợp lệ và không ép trả kết quả sai với câu ngoài phạm vi. Đề xuất ngưỡng mục tiêu định lượng (Precision@5, Recall@10, Macro-F1 $\ge 0.85$ cho `intent_model`) làm Quality Gate `[Phương án thiết kế đề xuất]`.

- **3.4. Xác định độ đo và giám sát tiêu chí thành công (~2 trang)**
  - **Độ đo ngoại tuyến (Offline Metrics):**
    - *[Đã cài đặt]:* `holdout_label_agreement` (`1.0` trên 81 mẫu holdout của `featured_model`), `support/confidence/lift` của `rules_model`, kiểm tra `missing_models` qua `/ready` và `compute_data_fingerprint()`.
    - *[Phương án thiết kế đề xuất]:* Bộ độ đo chuẩn hóa trên tập kiểm thử vàng: `Precision@K`, `Recall@K`, `NDCG@K`, `Coverage` cho 4 khối gợi ý; `Accuracy`, `Macro-F1`, `Confusion Matrix` (theo dõi `FP`/`FN`) cho `MultinomialNB` tìm kiếm.
  - **Độ đo trực tuyến và Phép đo từ xa (Telemetry — C3 Part 1 Slide 10 & Part 2 Slide 7–8):**
    - Kết hợp 3 nguồn đo C3: *Telemetry tự động*, *Đánh giá của con người* (admin kiểm tra trực tiếp trên storefront/tab Dạy gợi ý), *Khảo sát/phản hồi người dùng* (`Rating`, `Review`).
    - **Bảng 3.3:** Hệ thống chỉ số Telemetry & Ngưỡng cảnh báo đề xuất (`CTR`, `Add-to-Cart Rate`, tỷ lệ `source="fallback"`, độ trễ `p95`, tỷ lệ `should_query_db=false`, tỷ lệ bỏ giỏ) cùng ngưỡng kích hoạt cảnh báo.

- **3.5. Tổ chức hệ thống, bảo trì và khắc phục lỗi (~3 trang)**
  - **Phối hợp các thành phần hệ thống (C3 Part 2, Slides 3–5):**
    - Nhấn mạnh nguyên tắc C3: *tư duy xây dựng mô hình và tư duy điều phối vận hành là khác nhau*.
    - Trình bày ngắn gọn **6 lý do cần điều phối** (mục tiêu, người dùng, bài toán, trí thông minh, chi phí thay đổi, hành vi lạm dụng) và **4 lợi ích của việc phối hợp** gắn với kiến trúc 3 service của Gear Shop (Business Service làm nhạc trưởng điều phối ML + Fallback + Curation).
  - **Tích hợp vào môi trường sử dụng (5 yếu tố — C3 Part 2, Slides 6–10):**
    - (1) *Giám sát tiêu chí thành công dựa trên cảnh báo* (`[Đề xuất]` alert threshold trên telemetry);
    - (2) *Kiểm tra tương tác* (`ProductView`, `Order`, `Rating` đã có + click/impression tracking `[Đề xuất]`);
    - (3) *Cân bằng trải nghiệm* (chuyển mượt sang fallback Prisma hoặc bỏ qua cá nhân hóa khi `cold_start`);
    - (4) *Ghi đè tri thức* (`featured_rules.overrides` ghim/ẩn sản phẩm, `bundle_samples` do admin dạy, `hard_rules.py` regex);
    - (5) *Tạo tri thức mới* (`AutoLearnScheduler` kiểm tra chu kỳ `6h/12h/24h` + `compute_data_fingerprint()` để tái huấn luyện; mở rộng thêm nguồn tín hiệu `cart`/`buy` và đặc trưng mới `[Đề xuất]`).
  - **Phân tích nguyên nhân lỗi và suy giảm trí thông minh (C3 Part 2, Slides 11–17):**
    - Nêu **3 loại sai lầm hệ thống** (phần cứng/mạng, tự động hóa điều người dùng không muốn, sai lầm xử lý sự cố) và đối chiếu chi tiết **4 nguyên nhân gây lỗi** với các kịch bản thật trên Gear Shop:
      1. *Hệ thống ngừng hoạt động:* ML Service tắt, sập mạng loopback, timeout `>1200ms`, lỗi input ngoại lệ.
      2. *Mô hình ngừng hoạt động:* File `.joblib` hỏng, thiếu file, lệch phiên bản `scikit-learn` khi load vào `ModelStore`.
      3. *Lỗi về vấn đề thông minh:* `DecisionTree` phụ thuộc nhãn mô phỏng (`sold_count` importance = `0.0`), dữ liệu `FP-Growth`/`K-Means` quá thưa (`5` dòng / `3` user), câu hỏi tiếng lóng chưa có trong `SearchSample`.
      4. *Suy giảm trí thông minh (Data/Concept Drift):* Ra mắt danh mục/công nghệ mới (ví dụ *Rapid Trigger*, *8KHz polling*) hoặc người dùng đổi hành vi mua sắm theo mùa khiến mô hình cũ lỗi thời.
  - **4 cách giảm thiểu sai lầm (C3 Part 2, Slide 18):**
    - **Bảng 3.4:** Ánh xạ **4 nguyên nhân lỗi $\leftrightarrow$ 4 biện pháp giảm thiểu C3** (*Đầu tư tri thức*, *Cân bằng trải nghiệm*, *Điều chỉnh thông số quản lý* như `ML_TIMEOUT_MS`/`interval_hours`/`min_support`, *Ghi đè lỗi* bằng `featured_rules`/`overrides`/`hard_rules`).
  - **Sơ đồ `Hình 3.3` (`report_workspace/diagrams/fig3_3_ml_orchestration_lifecycle.mmd`, `stateDiagram-v2` hoặc `flowchart TD`):** Vòng đời điều phối, phát hiện 4 nhóm sự cố và chuyển trạng thái phục hồi/fallback của Gear Shop.

---

### CHƯƠNG 4: KIỂM THỬ, ĐÁNH ĐỔI (TRADEOFFS) VÀ ĐẠO ĐỨC (Mục tiêu: 5 trang | Biên độ: 4–6 trang)

- **4.1. Kế hoạch kiểm thử và đánh giá hệ thống (~2 trang)**
  - **Quy trình đánh giá lặp lại (3 câu hỏi chọn ứng viên — C3 Part 1, Slides 26–27):** Kết hợp *Đánh giá ngoại tuyến* (trước phát hành, tự động trên tập lịch sử) và *Đánh giá trực tuyến* (`[Phương án thiết kế đề xuất]` A/B Testing chia lưu lượng giữa thuật toán mới và baseline/fallback).
  - **Sơ đồ `Hình 4.1` (`report_workspace/diagrams/fig4_1_eval_ab_pipeline.mmd`, `flowchart LR`):** Quy trình Kiểm thử Ngoại tuyến (Quality Gate) $\rightarrow$ Phát hành có kiểm soát / A/B Testing trực tuyến.
  - **3 đặc tính kiểm tra chất lượng trí thông minh (C3 Part 1, Slides 28–31):**
    - *Khái quát hóa:* Kiểm tra trên sản phẩm mới thêm (`CategorySpec` mới) và câu tìm kiếm biến thể chính tả/không dấu chưa có trong `SearchSample`.
    - *Phân loại lỗi (`FP` vs `FN`):* Phân tích hậu quả lệch nhau trên tìm kiếm (`FP` nhận nhầm câu chat là tìm kiếm $\rightarrow$ trả sản phẩm vô nghĩa vs `FN` từ chối nhầm truy vấn mua hàng $\rightarrow$ mất đơn) và trên gợi ý nổi bật/mua kèm.
    - *Phân bố lỗi trên miền con:* Kiểm tra mô hình có bị dồn sai lầm vào các danh mục ít mẫu (`Bàn`: 10, `Soundcard`: 10, `Phụ kiện công thái học`: 10 so với `Chuột`: 154) hoặc nhóm người dùng mới (`cold_start`).
  - **Kết quả thử nghiệm sơ bộ (Proof of Concept — cho điểm khuyến khích +0.5đ) [Đã cài đặt & đã kiểm chứng]:**
    - **Bảng 4.1 (Kết quả kiểm thử tự động & Manifest thực tế trong repo ngày 16/12/2026):**
      - *ML Service (`pytest -q`):* **53/53 test passed** (`32.56s`).
      - *Business Service (`node --test test/*.test.js`):* **37/39 passed, 0 failed, 2 skipped** (`13.28s`, 2 test retention DB tự skip khi chạy unit test không bật PostgreSQL thật).
      - *Thống kê 5 mô hình đã huấn luyện (`models/*.manifest.json`, mốc `2026-12-14`):*
        - `featured_model`: `405` mẫu (`0`: 240, `1`: 165), `holdout_label_agreement = 1.0` trên 81 mẫu *(ghi chú rõ là khớp nhãn rule-based CSV, `sold_count` importance = `0.0`)*.
        - `similar_model`: `405` sản phẩm, `9` danh mục (`9.08 MB`).
        - `rules_model`: `5` dòng giao dịch $\rightarrow$ `2` luật (`272 B`).
        - `personalized_model`: `22` lượt xem / `3` user / `405` sản phẩm, `clusters = 0` do chưa đủ 4 user (`1.99 MB`).
        - `intent_model`: `250` mẫu (`150` `tim_kiem_san_pham`, `100` `ngoai_pham_vi`, `58 KB`).
      - *Nhận xét trung thực PoC:* Hệ thống chạy ổn định end-to-end và fallback an toàn, nhưng dữ liệu `orders`/`product_views` hiện tại ở quy mô khởi đầu và chưa có benchmark p95/NDCG@K tự động $\rightarrow$ chuyển thành đầu việc kiểm thử giai đoạn hoàn thiện.

- **4.2. Phân tích các vấn đề đánh đổi (Tradeoffs) (~1.5 trang)**
  - **Khái niệm Tradeoffs & Nguyên tắc linh hoạt (C3 Part 2, Slides 19–21):** Xây dựng hệ thống thông minh là đánh đổi giữa *mức độ thông minh* và *chi phí tính toán, RAM, độ trễ, nhân lực*. Thiết kế linh hoạt (tách ML thành service phụ, fallback tức thì, cấu hình được `interval_hours`/`featured_rules`) giúp giảm thiểu nhiều đánh đổi.
  - **Bảng 4.2 (Trả lời đầy đủ 6 câu hỏi Tradeoffs trên phần cứng mục tiêu không GPU — 4 vCPU, 8 GB RAM):**
    1. *Chất lượng thông minh vs chi phí tính toán lúc chạy:* Chọn `TF-IDF + Cosine/MultinomialNB/DecisionTree/FP-Growth` thay cho LLM/BERT/Deep RecSys để chạy CPU-only nhẹ nhàng.
    2. *Mức thông minh vs giới hạn RAM:* Tổng 5 artifact `.joblib` chỉ `~11.1 MB` (`similar_model.joblib` `9.08 MB`, `personalized_model.joblib` `1.99 MB`), dễ giữ thường trực trong RAM `ModelStore` mà không quá tải máy `8 GB RAM`.
    3. *Tần suất cập nhật tri thức mỗi tuần:* Chu kỳ mặc định `12h` (tương đương tối đa `14` lần/tuần) kết hợp kiểm tra `compute_data_fingerprint()` để chỉ train lại khi dữ liệu thay đổi, tránh tốn CPU vô ích.
    4. *Chi phí vs lợi ích của các mục ngữ cảnh tốn kém:* Chỉ dùng `product_views` 30 ngày (tối đa 100 SP/user) và thuộc tính tĩnh thay vì track từng sự kiện di chuột/cuộn trang liên tục gây phình DB.
    5. *Độ trễ end-to-end trên phần cứng mục tiêu:* Khống chế ngân sách gọi ML tại `ML_TIMEOUT_MS = 1200ms`; vượt ngưỡng lập tức fallback Prisma để bảo vệ trải nghiệm storefront.
    6. *Sai lầm tác động tồi tệ nhất đến khách hàng:* Gợi ý sai phụ kiện không tương thích (ví dụ mua kèm sai chuẩn), từ chối nhầm câu tìm kiếm hợp lệ khiến khách tưởng hết hàng, hoặc gợi ý sản phẩm đã hết hàng/ngừng bán (đã chặn nhờ Business Service luôn hydrate tồn kho & `is_active` từ Prisma).

- **4.3. Vấn đề đạo đức, an toàn và chống lạm dụng hệ thống (~1.5 trang)**
  - **Nguyên lý cốt lõi (C3 Part 2, Slides 22–23 & R&N Ch. 26.3):** Tác hại từ sự cẩu thả/thiên kiến của chính người xây dựng có thể lớn hơn kẻ tấn công bên ngoài; hệ thống phải chuẩn bị cơ chế tự bảo vệ khỏi đầu độc dữ liệu.
  - **Phân tích 3 nguy cơ đặc trưng trên Gear Shop:**
    1. *Hệ thống nhiều người dùng (tăng bề mặt tấn công):* Kẻ xấu có thể tạo nhiều tài khoản ảo hoặc spam `POST /api/products/:id/view` và đánh giá sao `Rating` để đẩy sản phẩm rác lên top *Nổi bật* hoặc làm lệch cụm `K-Means`.
    2. *Tương tác với nội dung do người dùng tạo (UGC):* `Review`, `Rating`, câu tìm kiếm và `SearchSample` có thể bị lợi dụng để đầu độc mô hình phân loại hoặc chèn nội dung độc hại.
    3. *Phát sinh sai lầm ở mức hỗ trợ sâu:* Đề xuất sai thông số kỹ thuật (ví dụ arm màn hình không đủ tải trọng `max_load_kg` hoặc phụ kiện sai chuẩn) dẫn đến thiệt hại tài chính/trải nghiệm nặng cho người mua.
  - **Biện pháp bảo vệ [Đã cài đặt] vs [Phương án thiết kế đề xuất]:**
    - *Đã cài đặt:* `Review` bắt buộc phải từng mua đơn không hủy; `Rating` mỗi user chỉ 1 vote/sản phẩm (`@@unique([userId, productId])`); `data_sync.py` giới hạn `LEAST(view_count, 3)` và chỉ đọc DB qua role `ml_reader` read-only; `/api/proxy/[...path]` giữ JWT trong `httpOnly` cookie; `/admin/ml*` yêu cầu `AdminGate` + `X-Internal-Token`.
    - *Đề xuất bổ sung:* Rate-limit `POST /api/products/:id/view`, kiểm duyệt bất thường chuỗi `SearchSample` & `bundle_samples` trước khi `AutoLearnScheduler` tự train, ẩn danh hóa ID người dùng khi xuất log telemetry phân tích.

---

### PHẦN CUỐI BÁO CÁO (Mục tiêu: 2 trang | Biên độ: 2–3 trang)

- **Kết luận và hướng phát triển (~0.5–1 trang):**
  - Tổng kết những kết quả đã hoàn thành thực tế (kiến trúc 3 service + fallback bền vững, 19 bảng PostgreSQL, 5 mô hình ML nhẹ ~11.1 MB, `AutoLearnScheduler`, UI quản trị phi kỹ thuật và `53/53` + `37/39` test đạt).
  - Lộ trình phát triển tiếp theo: triển khai các thành phần `[Phương án thiết kế đề xuất]` (Telemetry & Drift Alerting, Offline Golden Eval Gate, Online A/B Testing, Rate-limit chống spam view và tích hợp thêm tín hiệu `cart`/`buy` vào gợi ý cá nhân hóa).
- **Tài liệu tham khảo (~0.5 trang):**
  - Bài giảng Chương 3 môn Hệ thống thông minh (*Phần 1 & Phần 2*).
  - Russell, S. J., & Norvig, P. (2010). *Artificial Intelligence: A Modern Approach* (3rd ed.). Prentice Hall *(Ch. 1.1, 2.3–2.4, 13.5, 18.3–18.4, 18.8, 20.2, 22.2–22.3, 26.3)*.
  - Tài liệu kỹ thuật chính thức của các thuật toán và thư viện thực tế dùng trong repo: `scikit-learn` (Pedregosa et al., 2011), `mlxtend` / FP-Growth (Raschka, 2018; Han et al., 2000), FastAPI, Express, Prisma ORM, Next.js.
- **Phụ lục: Bảng ánh xạ nội dung báo cáo với Chương 3 môn học (~1 trang — cho điểm khuyến khích +0.5đ):**
  - **Bảng PL.1:** Ánh xạ đầy đủ từng mục kiến thức trong `C3 Part 1` (Slides 3–31, gồm 6 bước, Trải nghiệm thông minh, Môi trường, Kiến trúc triển khai, 7 Ràng buộc, Dữ liệu từ xa, Kiểm thử/3 đặc tính), `C3 Part 2` (Slides 3–23, gồm Phối hợp, 5 yếu tố tích hợp, 4 lỗi/4 cách khắc phục, 6 Tradeoffs, Đạo đức/3 nguy cơ) và **8 mục Study Case mẫu (Slide 24)** sang đúng số mục (`1.2.`, `2.1.`, `2.2.`,..., `4.3.`) và trạng thái hiện thực (`Đã cài đặt` / `Đề xuất`) trong báo cáo.

---

## Danh mục sơ đồ Mermaid cần tạo (`report_workspace/diagrams/`)

| Tên tệp `.mmd` | Loại Mermaid | Vị trí chèn | Nội dung thể hiện |
| :--- | :--- | :--- | :--- |
| `fig1_1_c3_process_mapping.mmd` | `flowchart LR` | Mục 1.3 (`Hình 1.1`) | Quy trình 6 bước C3 ánh xạ vào Gear Shop |
| `fig1_2_learning_agent_peas.mmd` | `flowchart TB` | Mục 1.3 (`Hình 1.2`) | Learning Agent (4 thành phần) & môi trường PEAS |
| `fig2_1_usecase_overview.mmd` | `flowchart LR` | Mục 2.3 (`Hình 2.1`) | Use Case tổng quát 4 tác nhân & 4 nhóm chức năng |
| `fig2_2_activity_smart_search.mmd` | `flowchart TD` | Mục 2.3 (`Hình 2.2`) | Activity luồng Tìm kiếm thông minh & fallback Prisma |
| `fig2_3_activity_checkout_order.mmd` | `flowchart TD` | Mục 2.3 (`Hình 2.3`) | Activity Giỏ hàng, Thanh toán & dữ liệu FP-Growth |
| `fig2_4_sequence_recommendation.mmd` | `sequenceDiagram` | Mục 2.3 (`Hình 2.4`) | Sequence gợi ý Storefront – ML (`1200ms`) – Fallback |
| `fig2_5_sequence_autolearn.mmd` | `sequenceDiagram` | Mục 2.3 (`Hình 2.5`) | Sequence Dạy gợi ý & Tự động học (`sync → train → reload`) |
| `fig2_6_erd_core.mmd` | `erDiagram` | Mục 2.4 (`Hình 2.6`) | ERD 19 bảng PostgreSQL theo `schema.prisma` |
| `fig2_7_system_architecture.mmd` | `flowchart TB` | Mục 2.5 (`Hình 2.7`) | Kiến trúc 3 service & phân quyền DB ghi / `ml_reader` |
| `fig2_8_knowledge_deployment.mmd` | `flowchart LR` | Mục 2.5 (`Hình 2.8`) | Kiến trúc triển khai tri thức (`DB → CSV → .joblib → ModelStore`) |
| `fig2_9_ui_wireframe_map.mmd` | `flowchart TD` | Mục 2.6 (`Hình 2.9`) | Bản đồ UI Storefront, Admin ML & vị trí hiển thị trạng thái |
| `fig3_1_smart_experience_loop.mmd` | `flowchart LR` | Mục 3.1 (`Hình 3.1`) | Trải nghiệm thông minh 4 vai trò & vòng dữ liệu 3 khía cạnh |
| `fig3_2_data_pipeline.mmd` | `flowchart TD` | Mục 3.2 (`Hình 3.2`) | Luồng Bootstrap, Usage & kiểm soát thành kiến `data_sync.py` |
| `fig3_3_ml_orchestration_lifecycle.mmd` | `stateDiagram-v2` | Mục 3.5 (`Hình 3.3`) | Điều phối vận hành, 4 nguyên nhân lỗi & cơ chế khắc phục |
| `fig4_1_eval_ab_pipeline.mmd` | `flowchart LR` | Mục 4.1 (`Hình 4.1`) | Kiểm thử ngoại tuyến (Quality Gate) & A/B Testing đề xuất |
