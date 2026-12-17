# CHƯƠNG 4: KIỂM THỬ, ĐÁNH ĐỔI (TRADEOFFS) VÀ ĐẠO ĐỨC

Chương 4 trình bày kế hoạch kiểm thử và đánh giá chất lượng hệ thống thông minh Gear Shop, tổng hợp kết quả thử nghiệm sơ bộ (*Proof of Concept*) được kiểm chứng trực tiếp trên mã nguồn, phân tích các quyết định đánh đổi (*Tradeoffs*) trên cấu hình phần cứng mục tiêu không có GPU (`4 vCPU`, `8 GB RAM`), và đề xuất các biện pháp bảo đảm đạo đức, an toàn cũng như chống lạm dụng dữ liệu.

---

## 4.1. Kế hoạch kiểm thử và đánh giá hệ thống

### Quy trình đánh giá lặp lại và kết hợp Ngoại tuyến – Trực tuyến

Theo khung kiến thức Chương 3 (*Phần 1, Slides 26–27*), quá trình đánh giá Hệ thống thông minh là một vòng lặp liên tục nhằm tạo ra ứng viên mô hình mới, đối chiếu với phiên bản tiền nhiệm và lựa chọn phương án tối ưu dựa trên **3 câu hỏi cốt lõi**:
1. *Nên sử dụng ứng viên nào trong hệ thống?*
2. *Ứng viên nào sẽ ít gây ra rắc rối cho người dùng hơn?*
3. *Liệu một trong hai ứng viên đã đủ tốt để giao cho khách hàng sử dụng hay chưa?*

Để trả lời ba câu hỏi trên mà không làm gián đoạn trải nghiệm mua sắm, Gear Shop áp dụng chiến lược kết hợp hai giai đoạn đánh giá:

- **Đánh giá ngoại tuyến (*Offline Evaluation*) — `[Đã cài đặt 1 phần / Phương án thiết kế đề xuất]`:** Kiểm tra mô hình trước khi phát hành trên dữ liệu lịch sử đã ghi nhận. Hiện tại trong mã nguồn (`src/services/training.py` và bộ kiểm thử `pytest`), hệ thống đã cài đặt bước kiểm tra độ khớp `holdout_label_agreement` cho mô hình cây quyết định (`featured_model`) và kiểm tra tính toàn vẹn đầu ra của cả 5 mô hình qua unit/integration test. Ở giai đoạn mở rộng (`[Phương án thiết kế đề xuất]`), hệ thống bổ sung **Quality Gate** tự động đánh giá trên tập kiểm thử chuẩn (*Golden Dataset*) với các độ đo chuyên biệt (`Precision@K`, `Recall@K`, `NDCG@K` cho gợi ý; `F1-score` và ma trận nhầm lẫn cho tìm kiếm thông minh) trước khi cho phép nạp vào `ModelStore`.
- **Đánh giá trực tuyến (*Online Evaluation*) — `[Phương án thiết kế đề xuất]`:** Khi ứng viên vượt qua *Quality Gate*, hệ thống thực hiện **A/B Testing** bằng cách chia lưu lượng truy cập theo `user_id` hoặc `session_id` giữa **Nhóm đối chứng (*Control*)** (sử dụng mô hình ổn định hiện tại hoặc baseline Prisma) và **Nhóm thử nghiệm (*Treatment*)** (sử dụng ứng viên mới). Các chỉ số thực tế như tỷ lệ nhấp (*CTR*), tỷ lệ thêm vào giỏ hàng (*Add-to-Cart*), tỷ lệ chuyển đổi đơn hàng, độ trễ `p95/p99` và tỷ lệ phải fallback được thu thập qua hệ thống đo lường từ xa (*Telemetry*) để kiểm định thống kê trước khi phát hành toàn bộ (`100%`).

```mermaid
flowchart LR
    subgraph OFFLINE["Kiểm thử ngoại tuyến & Quality Gate"]
        direction TB
        DATA["Dữ liệu lịch sử & Golden Dataset<br/>(CSV sạch + tập kiểm thử chuẩn)<br/>[Đề xuất mở rộng]"]
        TRAIN["Huấn luyện ứng viên mới<br/>(training.py: 5 mô hình ML)<br/>[Đã cài đặt]"]
        GATE{"Quality Gate<br/>Độ đo offline (F1, NDCG@K,<br/>holdout_label_agreement) >= ngưỡng?<br/>[Đã cài đặt 1 phần / Đề xuất]"}
        KEEP["Giữ phiên bản cũ / Rollback<br/>ModelStore hiện tại<br/>[Đề xuất]"]
    end

    subgraph ONLINE["Phát hành có kiểm soát & A/B Testing [Phương án thiết kế đề xuất]"]
        direction TB
        SPLIT["Bộ chia lưu lượng (Traffic Splitter)<br/>Hash theo user_id / session_id"]
        CTRL["Nhóm đối chứng (Control)<br/>Baseline / Fallback Prisma<br/>hoặc model ổn định"]
        TREAT["Nhóm thử nghiệm (Treatment)<br/>Ứng viên ML mới qua<br/>ModelStore & ML_TIMEOUT_MS=1200ms"]
        TELE["Telemetry & Kiểm định thống kê<br/>(CTR, Add-to-Cart, Conversion,<br/>độ trễ p95/p99, tỷ lệ fallback)"]
        PROMOTE{"Đạt tiêu chí &<br/>không suy giảm?"}
        PROD["Phát hành toàn bộ (100%)<br/>& lưu manifest mới"]
    end

    DATA --> TRAIN --> GATE
    GATE -->|"Không đạt"| KEEP
    GATE -->|"Đạt ngưỡng"| SPLIT
    SPLIT -->|"50% / 90% lưu lượng"| CTRL
    SPLIT -->|"50% / 10% lưu lượng"| TREAT
    CTRL --> TELE
    TREAT --> TELE
    TELE --> PROMOTE
    PROMOTE -->|"Đạt"| PROD
    PROMOTE -->|"Suy giảm / Lỗi"| KEEP
```

*Hình 4.1. Quy trình kiểm thử ngoại tuyến (Quality Gate) kết hợp phát hành có kiểm soát và A/B Testing trực tuyến.*

### Kiểm tra 3 đặc tính chất lượng trí thông minh

Theo khung đánh giá Chương 3 (*Phần 1, Slides 28–31*), một hệ thống thông minh hiệu quả không chỉ đạt điểm cao trên tập huấn luyện mà phải được kiểm chứng qua ba đặc tính cốt lõi:

- **Khái quát hóa (*Generalization*):** Đo lường khả năng xử lý các tình huống chưa từng xuất hiện khi huấn luyện. Trên Gear Shop, đặc tính này được kiểm tra bằng hai kịch bản: (1) thêm sản phẩm mới hoặc thuộc tính động mới trong `CategorySpec` để đánh giá `similar_model` có trích xuất đúng `TfidfVectorizer` và `MinMaxScaler` mà không lỗi hay không; (2) nhập các câu truy vấn tiếng Việt chứa biến thể chính tả, thiếu dấu hoặc cách diễn đạt mới chưa nằm trong `250` mẫu của `SearchSample` để kiểm tra khả năng phân loại của `MultinomialNB` kết hợp các luật trích xuất Regex trong `hard_rules.py`.
- **Phân loại lỗi (*False Positive* vs *False Negative*):** Hai loại sai lầm gây ra hậu quả hoàn toàn khác nhau tùy ngữ cảnh:
  - *Trên Tìm kiếm thông minh (`intent_model`):* Lỗi **False Positive (`FP`)** xảy ra khi hệ thống nhận nhầm câu hỏi ngoài phạm vi (ví dụ hỏi thời tiết, trò chuyện phiếm) thành `tim_kiem_san_pham`, dẫn đến việc truy vấn và hiển thị danh sách sản phẩm vô nghĩa gây mất thiện cảm. Ngược lại, lỗi **False Negative (`FN`)** xảy ra khi hệ thống từ chối nhầm một câu tìm mua hàng hợp lệ (`ngoai_pham_vi`), khiến khách hàng tưởng cửa hàng không có sản phẩm và rời bỏ trang — tác hại kinh doanh của `FN` lớn hơn đáng kể so với `FP`. Vì vậy, Business Service (`smartSearch.service.js`) cho phép kích hoạt tìm kiếm dự phòng theo từ khóa tên/hãng nếu người dùng điều chỉnh truy vấn.
  - *Trên Gợi ý nổi bật (`featured_model`) và Mua kèm (`rules_model`):* Lỗi `FP` là đưa sản phẩm kém chất lượng hoặc phụ kiện không tương thích vào danh sách gợi ý (ảnh hưởng trực tiếp đến niềm tin và tỷ lệ trả hàng), trong khi lỗi `FN` là bỏ sót một sản phẩm tốt nhưng người dùng vẫn có thể tự tìm thấy qua danh mục. Do đó, hệ thống ưu tiên giảm `FP` thông qua ngưỡng `min_rating`, `min_sold_count` và `min_confidence = 0.1`, `min_lift = 1.0`.
- **Phân bố lỗi trên các miền con (*Error Distribution*):** Kiểm tra xem sai lầm có bị dồn vào nhóm danh mục ít dữ liệu hay nhóm người dùng mới hay không. Qua thống kê `similar_model.manifest.json`, dữ liệu sản phẩm phân bố lệch giữa các danh mục: `Chuột` (`154`), `Bàn phím` (`100`), `Tai nghe` (`63`) chiếm đa số, trong khi `Bàn` (`10`), `Soundcard` (`10`) và `Phụ kiện công thái học` (`10`) có rất ít mẫu. Nếu chỉ dùng mô hình toàn cục, các danh mục nhỏ dễ bị gợi ý sai sang danh mục khác; do đó `NearestNeighbors` được xây dựng riêng cho từng danh mục trước khi fallback toàn cục. Tương tự, với người dùng mới (`cold_start`) chưa có `product_views`, hệ thống chuyển sang sử dụng `recommendation_preferences` đã khai báo tại `/so-thich` thay vì ép phân cụm `K-Means`.

### Kết quả thử nghiệm sơ bộ (Proof of Concept) `[Đã cài đặt & đã kiểm chứng]`

Để kiểm chứng tính đúng đắn và độ ổn định của hệ thống hiện tại, nhóm thực hiện đã chạy bộ kiểm thử tự động trên cả hai dịch vụ backend và kiểm tra tệp `.manifest.json` của 5 mô hình đã huấn luyện trong repository (mốc kiểm chứng ngày `16/12/2026`). Kết quả được tổng hợp trong **Bảng 4.1**.

**Bảng 4.1.** Kết quả thử nghiệm sơ bộ (PoC) thực tế trên mã nguồn Gear Shop

| Hạng mục kiểm chứng | Phạm vi / Nguồn dữ liệu thực tế | Kết quả đo được | Ghi chú & Đánh giá trung thực |
| :--- | :--- | :--- | :--- |
| **ML Service Unit & Integration Tests** | `backend/ml-service/tests/test_*.py` (`pytest -q`) | **53/53 passed** (`32.56s`, 2 warnings) | Bao phủ `/health`, `/ready`, `/recommend/*`, `/search/parse`, `/ranking/featured`, `/admin/train*`, `data_sync`, `curation`, `preferences`. |
| **Business Service Unit Tests** | `backend/business-service/test/*.test.js` (`node --test`) | **37/39 passed**, 0 failed, 2 skipped (`13.28s`) | 2 test trong `product-view-retention.test.js` tự động skip khi chạy chế độ unit test không bật PostgreSQL thật. |
| **1. `featured_model`** | `DecisionTree_SanPhamNoiBat.csv` (`2.3 KB`) | `405` mẫu (`0`: 240, `1`: 165); `holdout` `81` mẫu đạt `holdout_label_agreement = 1.0`; `tree_depth = 3`, `tree_leaves = 4` | Trọng số đặc trưng: `rating = 0.4951`, `rating_count = 0.3865`, `positive_ratio = 0.1184`, `sold_count = 0.0` (mới có `8` đơn vị đã giao; độ khớp `1.0` phản ánh khớp nhãn rule-based CSV). |
| **2. `similar_model`** | `data/products/*.csv` (`9.08 MB`) | `405` sản phẩm thuộc `9` danh mục (từ `10` đến `154` sản phẩm/danh mục) | Đã xây dựng mô hình `NearestNeighbors` riêng từng danh mục kèm mô hình toàn cục dự phòng. |
| **3. `rules_model`** | `FPGrowth_ThuongMuaKem.csv` (`272 B`) | `5` dòng dữ liệu giao dịch $\rightarrow$ **2 luật kết hợp** | Đủ kiểm chứng luồng `FP-Growth` và fallback `_fit_pairwise`; cần tích lũy thêm đơn hàng thực tế để tăng độ phủ luật. |
| **4. `personalized_model`** | `CosineKMeans_GoiYChoBan.csv` (`1.99 MB`) | `22` lượt xem của `3` người dùng trên `405` sản phẩm (`9` danh mục); `clusters = 0` | Chưa đủ tối thiểu `4` người dùng để phân `n_clusters = 4` toàn cục, hệ thống tự động fallback sang hồ sơ sở thích / tương đồng nội dung. |
| **5. `intent_model`** | `NaiveBayesRegex_TimKiemThongMinh.csv` (`58 KB`) | `250` câu mẫu (`150` `tim_kiem_san_pham`, `100` `ngoai_pham_vi`), `2` intent | `TfidfVectorizer(ngram_range=(1,2)) + MultinomialNB(alpha=1.0)` kết hợp Regex `hard_rules.py` hoạt động ổn định qua `/search/parse`. |

**Nhận xét trung thực về PoC:** Hệ thống đã chứng minh khả năng vận hành thông suốt *end-to-end* giữa 3 service, cơ chế huấn luyện atomic qua `training.py`, lưu manifest minh bạch và fallback an toàn khi thiếu dữ liệu (`clusters = 0`, `sold_count = 0.0`). Tuy nhiên, do dữ liệu giao dịch (`orders`) và lượt xem (`product_views`) trong môi trường phát triển còn ở quy mô khởi đầu, đồng thời chưa có script đo benchmark tự động độ trễ `p95` và `NDCG@K`, các chỉ số này được đưa vào danh mục đầu việc kiểm thử cho giai đoạn hoàn thiện sản xuất.

---

## 4.2. Phân tích các vấn đề đánh đổi (Tradeoffs)

Theo khung lý thuyết Chương 3 (*Phần 2, Slides 19–21*), xây dựng Hệ thống thông minh luôn là bài toán đánh đổi giữa **mức độ thông minh** và **chi phí về tài nguyên phần cứng, thời gian phát triển, độ trễ vận hành**. Nguyên tắc cốt lõi để giảm thiểu các đánh đổi là **thiết kế hệ thống có tính linh hoạt**: tách ML thành service độc lập, thiết lập cơ chế fallback tức thì sang Business Service và cấu hình hóa các tham số vận hành (`interval_hours`, `ML_TIMEOUT_MS`, `featured_rules`).

Để bám sát điều kiện triển khai thực tế của một cửa hàng vừa và nhỏ, **Bảng 4.2** trả lời đầy đủ **6 câu hỏi Tradeoffs** trên cấu hình phần cứng mục tiêu không có GPU: **4 vCPU, 8 GB RAM (CPU-only)** chạy cùng PostgreSQL/Supabase.

**Bảng 4.2.** Phân tích 6 vấn đề đánh đổi (Tradeoffs) trên cấu hình mục tiêu 4 vCPU, 8 GB RAM

| # | Câu hỏi đánh đổi (Khung C3) | Lựa chọn thiết kế trên Gear Shop | Lý do đánh đổi & Lợi ích đạt được |
| :-: | :--- | :--- | :--- |
| **1** | **Quy mô chất lượng thông minh vs. chi phí tính toán lúc chạy?** | Chọn nhóm thuật toán cổ điển nhẹ (`TF-IDF + Cosine/k-NN`, `MultinomialNB + Regex`, `DecisionTree`, `FP-Growth`, `K-Means`) thay cho các mô hình Deep Learning / LLM / BERT. | Triệt tiêu hoàn toàn yêu cầu GPU; suy luận trên CPU diễn ra trong vài chục mili-giây, phù hợp với tập sản phẩm vài trăm đến vài nghìn mục và câu tìm kiếm ngắn tiếng Việt. |
| **2** | **Mức thông minh đạt được vs. giới hạn RAM (`8 GB`)?** | Giữ toàn bộ 5 tệp `.joblib` trong bộ nhớ `ModelStore` với tổng dung lượng chỉ khoảng **`11.1 MB`** (`similar_model.joblib` `9.08 MB`, `personalized_model.joblib` `1.99 MB`, `intent_model.joblib` `58 KB`, `featured_model.joblib` `2.3 KB`, `rules_model.joblib` `272 B`). | Chiếm tỷ trọng rất nhỏ trong `8 GB RAM`, nhường phần lớn bộ nhớ cho PostgreSQL, Node.js và Next.js; tránh tình trạng tràn bộ nhớ (*OOM*) khi phục vụ đồng thời nhiều request. |
| **3** | **Tần suất cập nhật tri thức mỗi tuần?** | Chu kỳ mặc định `interval_hours = 12h` (tối đa **14 lần/tuần**, có thể chỉnh `1–168h` trên `/admin/ml`), kết hợp kiểm tra `compute_data_fingerprint()` (SHA-256) mỗi 60 giây. | Đủ nhanh để cập nhật sản phẩm mới và hành vi xem trong ngày, nhưng **chỉ huấn luyện lại khi dữ liệu thực sự thay đổi**, tránh đốt CPU vô ích trên máy chủ 4 vCPU. |
| **4** | **Chi phí vs. lợi ích của các mục ngữ cảnh tốn kém?** | Chỉ lưu và khai thác `product_views` trong vòng **30 ngày** (tối đa **100 sản phẩm/user** qua `product-view-retention.service.js`) và thông số kỹ thuật tĩnh, thay vì ghi nhận từng sự kiện di chuột, cuộn trang hay lịch sử vĩnh viễn. | Tránh phình to bảng CSDL và giảm tải truy vấn tổng hợp cho `data_sync.py`, trong khi vẫn giữ được ngữ cảnh sở thích gần nhất có giá trị dự đoán cao nhất. |
| **5** | **Độ trễ `end-to-end` trên phần cứng mục tiêu?** | Đặt ngưỡng giới hạn cứng **`ML_TIMEOUT_MS = 1200ms`** tại `ml.client.js`; mọi yêu cầu vượt ngưỡng lập tức hủy và chuyển sang truy vấn dự phòng Prisma. | Bảo đảm trang cửa hàng luôn phản hồi trong ngưỡng chấp nhận được của người dùng web ngay cả khi CPU đang bận huấn luyện lại mô hình trên luồng nền. |
| **6** | **Sai lầm tác động tồi tệ nhất đến khách hàng là gì?** | Xác định 3 sai lầm nghiêm trọng nhất: (a) gợi ý sản phẩm **đã hết hàng hoặc ngừng bán**, (b) gợi ý phụ kiện **không tương thích** khi mua kèm, và (c) từ chối nhầm truy vấn mua hàng hợp lệ (`FN`). | Chặn triệt để lỗi (a) bằng thiết kế **Business Service luôn hydrate tồn kho và `is_active` từ Prisma** sau khi nhận `product_id` từ ML; giảm lỗi (b) và (c) bằng ngưỡng `confidence/lift` và fallback từ khóa. |

---

## 4.3. Vấn đề đạo đức, an toàn và chống lạm dụng hệ thống

### Nguyên lý cốt lõi và 3 nguy cơ đặc trưng

Theo bài giảng Chương 3 (*Phần 2, Slides 22–23*) và Russell & Norvig (2010, Chương 26.3), một Hệ thống thông minh không chỉ đối mặt với các lỗ hổng bảo mật phần mềm thông thường mà còn chịu rủi ro **bị đầu độc dữ liệu (*data poisoning*)** và **thiên kiến thiết kế**: *"Tác hại từ kẻ xấu là cao, nhưng tác hại từ sự cẩu thả của chính người xây dựng Hệ thống thông minh còn cao hơn nữa."*

Đối chiếu vào bối cảnh website thương mại điện tử Gear Shop, ba nguy cơ đặc trưng cần kiểm soát gồm:

1. **Hệ thống nhiều người dùng (mở rộng bề mặt tấn công):** Bất kỳ khách truy cập nào cũng có thể gửi lượt xem (`POST /api/products/:id/view`), tạo tài khoản hoặc tìm kiếm. Kẻ xấu hoặc đối thủ cạnh tranh có thể dùng kịch bản tự động tạo hàng loạt tài khoản ảo hoặc spam lượt xem để thao túng cụm `K-Means` và đẩy sản phẩm kém chất lượng lên top gợi ý.
2. **Tương tác với nội dung do người dùng tạo (*UGC*):** Các bảng `Rating`, `Review` và luồng tìm kiếm (`SearchSample`) trực tiếp cung cấp đầu vào cho `featured_model` (`rating`, `rating_count`, `positive_ratio`) và `intent_model`. Nếu không kiểm soát, việc đánh giá ảo (*review bombing*) hoặc chèn mẫu câu độc hại sẽ làm sai lệch hoàn toàn thứ hạng sản phẩm và phân loại ý định.
3. **Phát sinh sai lầm ở mức hỗ trợ sâu:** Khách hàng tin tưởng vào gợi ý mua kèm và tìm kiếm thông minh theo thông số kỹ thuật. Nếu hệ thống đề xuất sai thông số quan trọng — ví dụ gợi ý arm màn hình có `max_load_kg` nhỏ hơn trọng lượng màn hình hoặc phụ kiện không tương thích — người dùng có thể mua nhầm thiết bị gây thiệt hại tài chính và mất an toàn lắp đặt.

### Biện pháp bảo vệ hiện tại và hướng mở rộng

Để phòng ngừa các nguy cơ trên, hệ thống phân tách rõ các cơ chế đã triển khai và các lớp bảo vệ đề xuất bổ sung:

- **Các biện pháp bảo vệ `[Đã cài đặt trong mã nguồn]`:**
  - *Chống thao túng đánh giá & xếp hạng:* `Rating` ràng buộc duy nhất một lượt chấm sao trên mỗi cặp người dùng – sản phẩm (`@@unique([userId, productId])`) kèm khóa dòng `FOR UPDATE` khi tính lại trung bình; `Review` chỉ cho phép người dùng **đã mua sản phẩm trong đơn hàng không bị hủy** thực hiện bình luận.
  - *Chống thao túng trọng số lượt xem:* Trong `data_sync.py`, số lượt xem của một người dùng trên cùng một sản phẩm bị giới hạn trần `LEAST(view_count, 3)`, đồng thời `product-view-retention.service.js` chỉ giữ tối đa `100` sản phẩm gần nhất trong `30` ngày, hạn chế tác động của hành vi tải lại trang liên tục.
  - *Cô lập quyền truy cập dữ liệu & xác thực:* ML Service chỉ kết nối PostgreSQL qua tài khoản **`ml_reader` chỉ đọc (`commit=False`)**, không thể sửa đổi giá, tồn kho hay đơn hàng; các route quản trị `/api/admin/ml*` yêu cầu xác thực JWT (`requireAdmin`, kiểm tra `isLocked` mỗi request) và giao tiếp nội bộ sang ML Service bắt buộc có header `X-Internal-Token`; phía Frontend, `/api/proxy/[...path]` giữ JWT trong `httpOnly` cookie `gear_token` để chống đánh cắp token qua XSS.
  - *Bảo đảm an toàn thông số & tồn kho:* Mọi kết quả gợi ý từ ML Service chỉ trả về `product_id` và điểm số; Business Service bắt buộc kiểm tra lại `is_active`, tồn kho và thông số thực tế từ PostgreSQL trước khi hiển thị.
- **Các biện pháp an toàn bổ sung `[Phương án thiết kế đề xuất]`:**
  - *Giới hạn tần suất (*Rate-limiting*) & lọc bot:* Áp dụng rate-limit theo IP/phiên đối với `POST /api/products/:id/view` và `GET /api/products/search/smart` để chặn hành vi thu thập dữ liệu hoặc bơm lượt xem tự động.
  - *Kiểm duyệt bất thường trước khi `AutoLearnScheduler` huấn luyện:* Bổ sung bước kiểm tra phân bố dữ liệu đầu vào (phát hiện đột biến bất thường về lượt xem hoặc chuỗi bất hợp lệ trong `SearchSample` / `bundle_samples`) trước khi tự động ghi đè mô hình mới.
  - *Bảo vệ quyền riêng tư trong Telemetry:* Băm (*hash*) hoặc ẩn danh hóa `user_id` khi ghi nhận nhật ký đo lường từ xa phục vụ phân tích hiệu năng và kiểm thử A/B.

---

*Kết thúc Chương 4: Kế hoạch kiểm thử, kết quả PoC thực tế, 6 bài toán đánh đổi trên phần cứng CPU-only và các biện pháp bảo đảm đạo đức – an toàn đã được phân tích đầy đủ. Phần cuối báo cáo sẽ tổng kết các kết quả đạt được, đề xuất hướng phát triển và trình bày bảng ánh xạ toàn bộ khung Chương 3 môn học.*
