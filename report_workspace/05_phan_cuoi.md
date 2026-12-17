# KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### Kết luận

Đề tài **Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (Gear Shop)** đã hoàn thành việc phân tích, thiết kế và xây dựng một nền tảng thương mại điện tử thông minh bám sát quy trình 6 bước và khung kiến trúc Chương 3 môn Hệ thống thông minh. Những kết quả thực tế đã cài đặt và kiểm chứng trong mã nguồn bao gồm:

- **Kiến trúc 3 dịch vụ tách biệt và bền vững:** Frontend (`Next.js 16`, `React 19`, `TypeScript`), Business Service (`Express 4`, `Prisma ORM 6`) và ML Service (`FastAPI`, `scikit-learn`, `mlxtend`) dùng chung cơ sở dữ liệu `PostgreSQL` gồm **19 bảng** (`9` migrations). Business Service giữ vai trò nguồn sự thật nghiệp vụ, áp dụng ngưỡng `ML_TIMEOUT_MS = 1200ms` và luôn dự phòng an toàn về Prisma khi dịch vụ học máy tắt, quá tải hoặc gặp dữ liệu khởi đầu (*cold-start*).
- **5 mô hình học máy gọn nhẹ chạy hoàn toàn trên CPU:** Hệ thống triển khai đồng bộ 5 bài toán thông minh gồm *Sản phẩm nổi bật* (`DecisionTreeClassifier`), *Sản phẩm tương tự* (`TfidfVectorizer + MinMaxScaler + NearestNeighbors`), *Thường mua kèm* (`FP-Growth`), *Gợi ý cá nhân hóa* (`K-Means + Cosine Similarity`) và *Tìm kiếm thông minh tiếng Việt* (`TfidfVectorizer + MultinomialNB + Regex`), với tổng dung lượng 5 tệp `.joblib` chỉ khoảng **`11.1 MB`**.
- **Vòng đời học tự động và giao diện quản trị phi kỹ thuật:** Quy trình `data_sync.py` kết nối tài khoản chỉ đọc `ml_reader`, huấn luyện *in-process* qua `training.py`, nạp nóng vào `ModelStore` và tự động lập lịch qua `AutoLearnScheduler` (`compute_data_fingerprint()` SHA-256, chu kỳ mặc định `12h`). Quản trị viên có thể bật/tắt tự động học và "Dạy gợi ý" trực tiếp trên `/admin/ml` và `/admin/ml/day-goi-y`.
- **Kiểm chứng thực nghiệm (PoC):** Bộ kiểm thử tự động đạt **`53/53` test passed** ở ML Service (`pytest -q`) và **`37/39` test passed** (`0 failed`, `2 skipped` do không bật PostgreSQL thật) ở Business Service, cùng 5 tệp `.manifest.json` được huấn luyện thành công.

### Hướng phát triển

Để đưa hệ thống từ mức nguyên mẫu hoàn chỉnh (*PoC*) lên môi trường vận hành quy mô lớn, nhóm đề xuất lộ trình triển khai các thành phần `[Phương án thiết kế đề xuất]` theo thứ tự ưu tiên sau:

1. **Hệ thống đo lường từ xa (*Telemetry*) và cảnh báo suy giảm:** Ghi nhận nhật ký truy vấn/gợi ý (đã ẩn danh hóa `user_id`), theo dõi độ trễ `p95/p99`, tỷ lệ fallback, tỷ lệ câu ngoài phạm vi và phát cảnh báo tự động khi xảy ra *Data Drift* hoặc *Concept Drift*.
2. **Đánh giá ngoại tuyến chuẩn hóa (*Quality Gate*) và *A/B Testing* trực tuyến:** Xây dựng tập kiểm thử chuẩn (*Golden Dataset*) để tự động tính `Precision@K`, `Recall@K`, `NDCG@K`, `F1-score` trước khi nạp mô hình mới, kết hợp bộ chia lưu lượng A/B Testing nhằm kiểm định tác động thực tế lên `CTR`, `Add-to-Cart` và tỷ lệ chuyển đổi.
3. **Mở rộng tín hiệu hành vi và phòng chống lạm dụng:** Tích hợp thêm tín hiệu giỏ hàng (`cart`) và đơn hàng đã giao (`buy`) từ `repository.py` / `data_sync.py` vào mô hình cá nhân hóa (`PersonalizedRecommender`), đồng thời bổ sung *rate-limiting* cho `POST /api/products/:id/view` và bộ lọc bất thường trước khi `AutoLearnScheduler` tái huấn luyện.

---

# TÀI LIỆU THAM KHẢO

1. Bài giảng môn *Hệ thống thông minh — Chương 3: Xây dựng và Triển khai Hệ thống thông minh (Phần 1 & Phần 2)*. Tài liệu lưu hành nội bộ.
2. Russell, S. J., & Norvig, P. (2010). *Artificial Intelligence: A Modern Approach* (3rd ed.). Prentice Hall. *(Các chương tham chiếu: Ch. 1.1, Ch. 2.3–2.4, Ch. 13.5, Ch. 18.3–18.4, Ch. 18.8, Ch. 20.2, Ch. 22.2–22.3, Ch. 26.3).*
3. Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., ... & Duchesnay, E. (2011). Scikit-learn: Machine Learning in Python. *Journal of Machine Learning Research*, 12, 2825–2830. *(Tham chiếu `TfidfVectorizer`, `MinMaxScaler`, `NearestNeighbors`, `DecisionTreeClassifier`, `KMeans`, `MultinomialNB`).*
4. Han, J., Pei, J., & Yin, Y. (2000). Mining frequent patterns without candidate generation. *ACM SIGMOD Record*, 29(2), 1–12. *(Cơ sở thuật toán FP-Growth).*
5. Raschka, S. (2018). MLxtend: Providing machine learning and data science utilities and extensions to Python's scientific computing stack. *Journal of Open Source Software*, 3(24), 638. *(Thư viện `mlxtend.frequent_patterns` cho `fpgrowth` và `association_rules`).*
6. FastAPI Documentation. *FastAPI framework, high performance, easy to learn, fast to code, ready for production*. Truy cập từ https://fastapi.tiangolo.com/
7. Express.js & Prisma ORM Documentation. *Express 4 API Reference* và *Prisma Client & Schema Reference*. Truy cập từ https://expressjs.com/ và https://www.prisma.io/docs
8. Next.js Documentation. *Next.js App Router & Route Handlers*. Truy cập từ https://nextjs.org/docs

---

# PHỤ LỤC: BẢNG ÁNH XẠ NỘI DUNG BÁO CÁO VỚI CHƯƠNG 3 MÔN HỌC

**Bảng PL.1** đối chiếu toàn bộ khung kiến thức trong bài giảng Chương 3 (*Phần 1*, *Phần 2* và *Study case mẫu 8 mục ở Slide 24*) với các mục tương ứng trong báo cáo và trạng thái hiện thực thực tế trên hệ thống Gear Shop.

**Bảng PL.1.** Ánh xạ khung kiến thức Chương 3 môn Hệ thống thông minh vào báo cáo Gear Shop

| Nhóm kiến thức (Nguồn Slide C3) | Nội dung cụ thể trong khung lý thuyết | Mục trong báo cáo | Trạng thái hiện thực trên Gear Shop |
| :--- | :--- | :---: | :--- |
| **C3 Phần 1 — Quy trình 6 bước** *(Slides 3–12)* | Bước 1: Tìm hiểu bài toán & 4 dạng vấn đề tổng quát | `1.2.`, `1.3.` | **Đã cài đặt** (đối chiếu 4 dạng bài toán vào 5 tính năng ML) |
| | Bước 2: Xác định mục tiêu & 3 tiêu chí mục tiêu hiệu quả | `1.3.`, `2.1.` | **Đã cài đặt** (mục tiêu trừu tượng & cụ thể, đo lường được) |
| | Bước 3: Thu thập dữ liệu (3 nguồn & 4 tiêu chuẩn dữ liệu tốt) | `2.4.`, `3.2.` | **Đã cài đặt** (PostgreSQL 19 bảng + `data_sync.py` + `ml_curation.json`) |
| | Bước 4: Xác định độ đo & phép đo từ xa (*Telemetry*) | `3.4.`, `4.1.` | **Đã cài đặt 1 phần & Đề xuất** (có `holdout`/manifest; Telemetry & NDCG@K đề xuất) |
| | Bước 5: Áp dụng Học máy cho 5 bài toán dự đoán | `1.3.`, `3.3.` | **Đã cài đặt** (`DecisionTree`, `k-NN`, `FP-Growth`, `K-Means`, `MultinomialNB+Regex`) |
| | Bước 6: Bảo trì, giám sát & cải thiện mô hình | `3.4.`, `3.5.` | **Đã cài đặt 1 phần & Đề xuất** (`AutoLearnScheduler` đã cài đặt; Drift Alerting đề xuất) |
| **C3 Phần 1 — Triển khai hệ thống** *(Slides 13–25)* | Trải nghiệm thông minh (4 vai trò & vòng dữ liệu 3 khía cạnh) | `3.1.` | **Đã cài đặt 1 phần & Đề xuất** (UI/fallback đã cài đặt; log tương tác chi tiết đề xuất) |
| | Môi trường triển khai & 5 vấn đề kiểm soát thực thi an toàn | `2.5.` | **Đã cài đặt** (`auth.middleware.js`, `ml_reader`, `ModelStore`, `AdminGate`) |
| | Kiến trúc triển khai tri thức (3 cách phân vùng triển khai) | `2.5.` | **Đã cài đặt** (tách 3 service, `DB → CSV → .joblib → ModelStore`) |
| | Quản lý 7 ràng buộc vận hành & ngưỡng *"đủ thông minh"* | `2.2.`, `3.3.`, `4.2.` | **Đã cài đặt** (CPU-only `11.1 MB`, `ML_TIMEOUT_MS=1200ms`, fallback Prisma) |
| | Thu thập dữ liệu từ xa (*Bootstrap* & *Usage Data*) | `3.2.` | **Đã cài đặt** (9 CSV + `250` `SearchSample` bootstrap; `product_views` + `orders` usage) |
| **C3 Phần 1 — Kiểm thử & Đánh giá** *(Slides 26–31)* | Quy trình lặp, Đánh giá ngoại tuyến & trực tuyến (A/B) | `4.1.` | **Đã cài đặt 1 phần & Đề xuất** (`53/53` pytest + `37/39` node; Quality Gate & A/B đề xuất) |
| | 3 đặc tính chất lượng: Khái quát hóa, `FP` vs `FN`, Phân bố lỗi | `4.1.` | **Đã cài đặt & Phân tích** (k-NN theo từng danh mục, fallback `cold_start`) |
| **C3 Phần 2 — Tổ chức & Khắc phục lỗi** *(Slides 3–18)* | Phối hợp các thành phần (6 lý do & 4 lợi ích điều phối) | `3.5.` | **Đã cài đặt** (`Business Service` điều phối + `/admin/ml` & `/admin/ml/day-goi-y`) |
| | Tích hợp môi trường sử dụng (5 yếu tố tận dụng tối đa) | `3.5.` | **Đã cài đặt 1 phần & Đề xuất** (Ghi đè & Tạo tri thức đã cài đặt; Telemetry đề xuất) |
| | Khắc phục lỗi: 4 nguyên nhân lỗi & 4 biện pháp giảm thiểu | `3.5.` | **Đã cài đặt 1 phần & Đề xuất** (`ML_TIMEOUT_MS`, fallback, `overrides` đã cài đặt) |
| **C3 Phần 2 — Tradeoffs & Đạo đức** *(Slides 19–23)* | 6 câu hỏi Tradeoffs & nguyên tắc thiết kế linh hoạt | `4.2.` | **Đã cài đặt** (phân tích chi tiết trên phần cứng `4 vCPU, 8 GB RAM`) |
| | Đạo đức AI & 3 nguy cơ đặc trưng (nhiều user, UGC, hỗ trợ sâu) | `4.3.` | **Đã cài đặt 1 phần & Đề xuất** (`Review` mua thật, `LEAST(view_count,3)`; rate-limit đề xuất) |
| **C3 Phần 2 — Study case mẫu 8 mục** *(Slide 24)* | 1. Tìm hiểu bài toán $\rightarrow$ 2. Mục tiêu $\rightarrow$ 3. Thu thập dữ liệu $\rightarrow$ 4. Độ đo $\rightarrow$ 5. Thành phần hệ thống $\rightarrow$ 6. Môi trường $\rightarrow$ 7. Kiến trúc $\rightarrow$ 8. Kiểm thử & đánh giá | `1.2.`, `2.1.`, `2.4.`, `2.5.`, `3.1.`–`3.3.`, `4.1.` | **Phủ đủ 8/8 mục** xuyên suốt Chương 1 đến Chương 4 của báo cáo |
