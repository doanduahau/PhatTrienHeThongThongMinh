# CHƯƠNG 4. KIỂM THỬ, ĐÁNH ĐỔI VÀ ĐẠO ĐỨC

Chương này trình bày kết quả thử nghiệm sơ bộ của Gear Shop và kế hoạch đánh giá chất lượng mô hình trước khi phát hành. Chương cũng phân tích các đánh đổi khi triển khai trên máy chủ 4 vCPU, 8 GB RAM, không sử dụng GPU, đồng thời xem xét rủi ro từ dữ liệu người dùng và các gợi ý sai.

## 4.1. Kế hoạch kiểm thử và đánh giá hệ thống

### Đánh giá ngoại tuyến và trực tuyến

Theo bài giảng Chương 3 (Phần 1, slide 26–27), mỗi vòng đánh giá cần trả lời ba câu hỏi. Mô hình nào phù hợp hơn với tác vụ? Mô hình nào gây ít lỗi có ảnh hưởng đến người dùng hơn? Mô hình được chọn đã đủ tốt để phát hành chưa?

Quy trình đánh giá mô hình ứng viên của Gear Shop được trình bày trong Hình 4.1. Sơ đồ thể hiện cách kết quả đánh giá ngoại tuyến quyết định mô hình có được đưa vào thử nghiệm trên lưu lượng thực tế hay không.

- **Đánh giá ngoại tuyến.** Sau khi huấn luyện cây quyết định, hệ thống ghi nhận độ khớp nhãn trên tập giữ lại (`holdout_label_agreement`, xem Bảng 4.1). Nhóm cũng dùng bộ kiểm thử tự động để kiểm tra hành vi của các chức năng. Bước đề xuất là xây dựng tập đánh giá chuẩn độc lập với dữ liệu huấn luyện. Đối với tìm kiếm, dùng F1 và ma trận nhầm lẫn để đánh giá phân loại ý định, đồng thời kiểm tra riêng việc trích xuất thông số và trả kết quả phù hợp. Đối với gợi ý, dùng Precision@K, Recall@K và NDCG@K khi có dữ liệu về mức độ liên quan. Ngưỡng đánh giá được xác định cho từng chức năng và đối chiếu với phương án hiện hành trước khi cho phép ứng viên tham gia thử nghiệm trực tuyến.
- **Đánh giá trực tuyến (đề xuất).** Theo nhánh “Đạt” ở bước đánh giá ngoại tuyến trong Hình 4.1, mô hình ứng viên được đưa vào thử nghiệm A/B. Người dùng hoặc phiên truy cập được gán cố định vào nhóm đối chứng dùng phương án hiện hành hoặc nhóm thử nghiệm dùng mô hình ứng viên. Trước khi chạy, nhóm xác định chỉ số chính theo từng tính năng, chẳng hạn tỷ lệ nhấp vào sản phẩm gợi ý, cùng các chỉ số theo dõi như tỷ lệ thêm vào giỏ, tỷ lệ đặt hàng, độ trễ đầu cuối p95/p99 và tỷ lệ dùng phương án dự phòng. Kết quả được xem xét sau khi đạt quy mô mẫu đã định. Ở bước quyết định cuối, nhóm dựa vào kết quả thử nghiệm để phát hành cho toàn bộ người dùng hoặc tiếp tục dùng phiên bản ổn định.

```mermaid
flowchart LR
    subgraph OFFLINE["Đánh giá ngoại tuyến"]
        direction TB
        DATA["Dữ liệu huấn luyện"]
        TRAIN["Huấn luyện mô hình ứng viên<br/>(Đã triển khai)"]
        HOLDOUT["Ghi nhận độ khớp nhãn của cây quyết định<br/>(Đã triển khai)"]
        TEST["Tập đánh giá chuẩn độc lập<br/>(Đề xuất)"]
        GATE{"Đạt ngưỡng chất lượng?<br/>(Đề xuất)"}
    end

    subgraph ONLINE["Phát hành có kiểm soát và thử nghiệm A/B (Đề xuất)"]
        direction TB
        SPLIT["Phân nhóm cố định theo người dùng hoặc phiên"]
        CTRL["Đối chứng: phương án hiện hành"]
        TREAT["Thử nghiệm: mô hình ứng viên"]
        MEASURE["Đo chỉ số mua sắm, độ trễ đầu cuối<br/>và tỷ lệ dùng phương án dự phòng"]
        DECIDE{"Đạt tiêu chí phát hành?"}
        PROD["Phát hành cho toàn bộ người dùng"]
    end

    KEEP["Duy trì phiên bản ổn định<br/>(Đề xuất)"]
    DATA --> TRAIN
    TRAIN --> HOLDOUT
    TRAIN --> GATE
    TEST --> GATE
    GATE -->|"Không đạt"| KEEP
    GATE -->|"Đạt"| SPLIT
    SPLIT --> CTRL
    SPLIT --> TREAT
    CTRL --> MEASURE
    TREAT --> MEASURE
    MEASURE --> DECIDE
    DECIDE -->|"Đạt"| PROD
    DECIDE -->|"Không đạt"| KEEP
```

*Hình 4.1. Quy trình đề xuất để đánh giá mô hình trước khi phát hành, dựa trên bước huấn luyện và ghi nhận độ khớp nhãn đã triển khai.*

### Ba đặc tính cần đánh giá

Theo bài giảng Chương 3 (Phần 1, slide 28–31), kế hoạch đánh giá cần xem xét khả năng khái quát hóa, hậu quả của từng loại lỗi và cách lỗi phân bố giữa các nhóm.

- **Khả năng khái quát hóa.** Với tìm kiếm, chuẩn bị một tập truy vấn có nhãn, gồm câu thiếu dấu, biến thể chính tả và cách diễn đạt chưa có trong dữ liệu huấn luyện. Đo F1 và kiểm tra độ chính xác khi trích xuất thông số. Với sản phẩm tương tự, chọn trước một nhóm sản phẩm truy vấn để đối chiếu gợi ý với nhãn do người đánh giá cung cấp. Giữ nhóm này độc lập với các mẫu dùng để điều chỉnh mô hình. Kiểm tra riêng khả năng xử lý thuộc tính mới trong `CategorySpec`.
- **Loại lỗi và mức độ ảnh hưởng.** Khi coi `tim_kiem_san_pham` là lớp dương, dương tính giả (FP) là phân loại nhầm câu ngoài phạm vi thành truy vấn mua hàng. Âm tính giả (FN) là bỏ sót một truy vấn mua hàng hợp lệ. FN có thể khiến người dùng bỏ qua sản phẩm phù hợp, vì vậy cần theo dõi riêng trong ma trận nhầm lẫn. Khi mô hình trả về ý định ngoài phạm vi, Business Service thử tìm theo từ khóa trong tên sản phẩm hoặc tên hãng từ chính truy vấn ban đầu. Với gợi ý nổi bật và mua kèm, cần đánh giá riêng các kết quả kém phù hợp, đặc biệt là trường hợp phụ kiện không tương thích.
- **Phân bố lỗi giữa các nhóm.** Dữ liệu sản phẩm có 154 mẫu Chuột, 100 mẫu Bàn phím và 63 mẫu Tai nghe, trong khi Bàn, Soundcard và Phụ kiện công thái học mỗi danh mục có 10 mẫu. Kế hoạch đánh giá cần báo cáo chỉ số theo danh mục và số mẫu tương ứng. Với cá nhân hóa, nên đo riêng trên nhóm có lịch sử xem và nhóm mới. Đây là cơ sở để đánh giá hai cơ chế hiện có: tìm sản phẩm tương tự theo danh mục và dùng sở thích khai báo để gợi ý cho người dùng chưa có lịch sử.

### Kết quả thử nghiệm sơ bộ

Bảng 4.1 tổng hợp kết quả kiểm thử tự động của hai dịch vụ backend được ghi nhận ngày 16/12/2026 và số liệu từ dữ liệu CSV cùng các tệp manifest của năm mô hình.

**Bảng 4.1. Kết quả kiểm thử và thống kê mô hình trong thử nghiệm sơ bộ**

| Hạng mục | Nguồn | Kết quả và phạm vi |
| :--- | :--- | :--- |
| Kiểm thử ML Service | `pytest -q` | 53 ca đạt trong 32,56 giây, kèm 2 cảnh báo. Bao phủ kiểm tra trạng thái dịch vụ, API gợi ý, tìm kiếm, xếp hạng, quản trị huấn luyện, đồng bộ dữ liệu và xử lý sở thích. |
| Kiểm thử Business Service | `node --test test/*.test.js` | 37 ca đạt, 2 ca bỏ qua, 0 ca thất bại trong 13,28 giây. Hai ca kiểm tra chính sách lưu giữ lượt xem cần kết nối PostgreSQL. |
| Gợi ý nổi bật (`featured_model`) | `DecisionTree_SanPhamNoiBat.csv` và manifest | 405 mẫu, gồm 240 mẫu nhãn 0 và 165 mẫu nhãn 1. Trên 81 mẫu giữ lại, độ khớp với nhãn CSV đạt 100%. Cây có độ sâu 3 và 4 nút lá. |
| Sản phẩm tương tự (`similar_model`) | `data/products/*.csv` và manifest | 405 sản phẩm thuộc 9 danh mục, từ 10 đến 154 sản phẩm mỗi danh mục. Mô hình dùng k-NN theo danh mục và có mô hình toàn cục dự phòng. |
| Thường mua kèm (`rules_model`) | `FPGrowth_ThuongMuaKem.csv` và manifest | 5 dòng dữ liệu giao dịch tạo ra 2 luật kết hợp. |
| Cá nhân hóa (`personalized_model`) | `CosineKMeans_GoiYChoBan.csv`, dữ liệu sản phẩm và manifest | 22 bản ghi tương tác xem của 3 người dùng. Tập sản phẩm gồm 405 mục thuộc 9 danh mục. Chưa đủ 4 hồ sơ người dùng để tạo cụm K-Means toàn cục theo cấu hình hiện tại. |
| Phân loại ý định (`intent_model`) | `NaiveBayesRegex_TimKiemThongMinh.csv` và manifest | 250 câu mẫu, gồm 150 câu tìm sản phẩm và 100 câu ngoài phạm vi. Bộ phân loại dùng TF-IDF và Naive Bayes đa thức. Luồng tìm kiếm kết hợp thêm các quy tắc trích xuất bằng biểu thức chính quy. |

Các bộ kiểm thử xác nhận những hành vi được kiểm tra ở hai dịch vụ backend. Kết quả 100% của cây quyết định phản ánh độ khớp với nhãn mẫu trong CSV. Để đánh giá mức độ nổi bật trong thực tế, cần đối chiếu với dữ liệu mua hàng hoặc nhãn đánh giá độc lập. Quy mô của dữ liệu mua kèm và cá nhân hóa hiện chỉ đủ để quan sát hành vi của hệ thống trên một mẫu nhỏ. Thử nghiệm xuyên suốt từ giao diện đến hai dịch vụ backend, đánh giá chất lượng gợi ý và đo độ trễ đầu cuối trên phần cứng mục tiêu là các bước kiểm chứng tiếp theo.

## 4.2. Phân tích các đánh đổi

Theo bài giảng Chương 3 (Phần 2, slide 19–21), mỗi lựa chọn nâng cao chất lượng hệ thống đi kèm chi phí tính toán, dữ liệu hoặc vận hành. Gear Shop tách ML Service khỏi Business Service để có thể điều chỉnh lịch huấn luyện, thời gian chờ và phương án dự phòng theo nhu cầu vận hành. Bảng 4.2 phân tích sáu đánh đổi trên cấu hình mục tiêu 4 vCPU, 8 GB RAM, không sử dụng GPU.

**Bảng 4.2. Các đánh đổi trên cấu hình mục tiêu**

| Vấn đề | Lựa chọn và hệ quả |
| :--- | :--- |
| Chất lượng mô hình và chi phí tính toán | TF-IDF, k-NN, Naive Bayes, cây quyết định, FP-Growth và K-Means có thể chạy trên CPU. Cần đo thời gian xử lý và chất lượng kết quả khi số lượng sản phẩm và lưu lượng truy cập tăng. |
| Mô hình và giới hạn bộ nhớ | `ModelStore` nạp mô hình để phục vụ các yêu cầu. Năm tệp `.joblib` hiện có tổng dung lượng khoảng 11,1 MB trên đĩa. Cần đo mức sử dụng RAM khi phục vụ đồng thời và khi huấn luyện lại để đánh giá giới hạn 8 GB. |
| Tần suất cập nhật mô hình | Khoảng cách mặc định giữa các lần kích hoạt huấn luyện tự động là 12 giờ, có thể chỉnh từ 1 đến 168 giờ. Bộ lập lịch kiểm tra điều kiện mỗi 60 giây và so sánh dấu vân tay dữ liệu sau khi đủ thời gian chờ. Cách này giảm số lần huấn luyện khi đầu vào giữ nguyên, với đánh đổi là mô hình có thể tiếp nhận thay đổi muộn hơn. |
| Giá trị và chi phí của dữ liệu ngữ cảnh | Hệ thống giữ lịch sử xem trong 30 ngày, tối đa 100 sản phẩm mỗi người dùng. Giới hạn này giảm lượng dữ liệu cần lưu và xử lý, đồng thời giới hạn ảnh hưởng của hành vi xem cũ đến kết quả. |
| Độ trễ đầu cuối | Business Service đặt thời gian chờ mặc định 1.200 ms cho lời gọi ML và có thể dùng Prisma để thực hiện truy vấn dự phòng. Độ trễ đầu cuối còn phụ thuộc vào truy vấn cơ sở dữ liệu và các bước xử lý tiếp theo. Cần đo p95/p99 khi tải bình thường và trong lúc huấn luyện lại. |
| Các sai lầm có ảnh hưởng lớn | Business Service lấy lại dữ liệu sản phẩm từ cơ sở dữ liệu, lọc sản phẩm đã ngừng bán và gắn cờ tình trạng còn hàng. Luồng tìm kiếm có phương án dự phòng theo từ khóa. Với mua kèm, confidence và lift phản ánh mức độ đồng xuất hiện trong giao dịch. Để xác minh tương thích, cần quy tắc dựa trên thông số kỹ thuật. |

## 4.3. Đạo đức, an toàn và phòng ngừa lạm dụng

### Rủi ro trong bối cảnh Gear Shop

Theo bài giảng Chương 3 (Phần 2, slide 22–23), dữ liệu bị thao túng và những sai sót trong thiết kế có thể làm hệ thống thông minh đưa ra kết quả gây hại. Với Gear Shop, ba nhóm rủi ro cần xem xét gồm:

1. **Hệ thống có nhiều người dùng.** Ghi nhận lượt xem yêu cầu đăng nhập. Các tài khoản tạo tương tác bất thường có thể làm lệch dữ liệu dùng để cá nhân hóa gợi ý.
2. **Dữ liệu do người dùng và quản trị viên cung cấp.** Điểm sao từ bảng `Rating` ảnh hưởng đến dữ liệu xếp hạng nổi bật. Trong luồng huấn luyện từ cơ sở dữ liệu, các mẫu truy vấn trong `SearchSample` do quản trị viên quản lý. Mẫu trùng lặp hoặc gán nhãn sai có thể làm giảm chất lượng phân loại ý định.
3. **Gợi ý ảnh hưởng đến quyết định mua hàng.** Một phụ kiện thường được mua cùng sản phẩm vẫn có thể không phù hợp với cấu hình cụ thể của người dùng. Ví dụ, gợi ý giá đỡ có tải trọng tối đa thấp hơn trọng lượng màn hình có thể dẫn đến việc mua nhầm và gây mất an toàn khi lắp đặt.

### Biện pháp đã triển khai

- **Kiểm soát đánh giá và nhận xét.** Mỗi cặp người dùng và sản phẩm có tối đa một bản ghi chấm sao. Hệ thống khóa dòng sản phẩm trong giao dịch khi cập nhật điểm trung bình để xử lý các yêu cầu đồng thời. Việc viết nhận xét yêu cầu người dùng có đơn hàng đã giao chứa sản phẩm đó.
- **Giới hạn ảnh hưởng của lượt xem lặp lại.** Khi đồng bộ dữ liệu ML, trọng số lượt xem của một người dùng trên cùng một sản phẩm được giới hạn ở 3. Chính sách lưu giữ giới hạn lịch sử ở 30 ngày và tối đa 100 sản phẩm mỗi người dùng.
- **Kiểm soát truy cập.** Các tuyến quản trị ML của Business Service yêu cầu xác thực và quyền quản trị. Khi cấu hình `ML_INTERNAL_TOKEN`, các tuyến quản trị của ML Service kiểm tra header `X-Internal-Token`. Frontend dùng cookie `HttpOnly` để mã JavaScript phía trình duyệt không thể đọc trực tiếp JWT. Khi triển khai, cấu hình PostgreSQL cần cấp cho tài khoản ML quyền đọc trên các bảng cần thiết.

### Biện pháp đề xuất

- **Phát hiện dữ liệu bất thường trước khi huấn luyện.** Theo dõi biến động lượt xem, rà soát các truy vấn trùng hoặc sai nhãn và giới hạn tần suất ghi nhận tương tác trên các tuyến phù hợp.
- **Kiểm tra tương thích trước khi hiển thị gợi ý mua kèm.** Đối chiếu các thuộc tính bắt buộc như tải trọng, chuẩn lắp hoặc kích thước. Khi thiếu thông số, hiển thị trạng thái chưa xác minh để người dùng có căn cứ kiểm tra trước khi mua.
- **Giảm dữ liệu cá nhân thu thập trong thử nghiệm A/B.** Chỉ ghi các trường cần cho việc đo lường, dùng mã phiên hoặc mã định danh giả thay cho mã người dùng trực tiếp, giới hạn quyền truy cập và xác định thời hạn lưu nhật ký.

Kết quả thử nghiệm sơ bộ là cơ sở để xác định các bước đánh giá tiếp theo. Trước khi mở rộng triển khai, nhóm cần kiểm chứng chất lượng gợi ý trên dữ liệu độc lập, đo độ trễ đầu cuối và kiểm tra các tình huống gợi ý sai có ảnh hưởng trực tiếp đến người mua.
