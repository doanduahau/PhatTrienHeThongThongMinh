# CHƯƠNG 4. KIỂM THỬ, ĐÁNH ĐỔI VÀ ĐẠO ĐỨC

Chương này trình bày kết quả thử nghiệm sơ bộ của Gear Shop và kế hoạch đánh giá chất lượng mô hình trước khi phát hành. Chương cũng phân tích các đánh đổi khi triển khai trên máy chủ 4 vCPU, 8 GB RAM, không sử dụng GPU, đồng thời xem xét rủi ro từ dữ liệu người dùng và các gợi ý sai.

## 4.1. Kế hoạch kiểm thử và đánh giá hệ thống

### Đánh giá ngoại tuyến và trực tuyến

Mỗi vòng đánh giá so sánh mô hình ứng viên với phương án đang dùng dựa trên mức độ phù hợp với tác vụ, ảnh hưởng của các lỗi và khả năng đáp ứng tiêu chí phát hành [1].

Quy trình đánh giá mô hình ứng viên của Gear Shop được trình bày trong Hình 4.1. Sơ đồ thể hiện cách kết quả đánh giá ngoại tuyến quyết định mô hình có được đưa vào thử nghiệm trên lưu lượng thực tế hay không.

- **Đánh giá ngoại tuyến.** Trong quá trình huấn luyện cây quyết định, hệ thống ghi nhận độ khớp với nhãn mẫu trên tập giữ lại (Bảng 4.1). Bộ kiểm thử tự động kiểm tra hành vi của các chức năng. Nhóm đề xuất xây dựng tập đánh giá chuẩn độc lập với dữ liệu dùng để huấn luyện và tinh chỉnh mô hình [2]. Với tìm kiếm, dùng Macro-F1 và ma trận nhầm lẫn để đánh giá phân loại ý định, đồng thời kiểm tra riêng độ chính xác khi trích xuất ràng buộc kỹ thuật và mức độ phù hợp của kết quả. Với gợi ý, dùng Precision@K, Recall@K và NDCG@K khi có nhãn về mức độ liên quan. Mô hình ứng viên được so sánh với phương án hiện hành trên cùng tập đánh giá và cần đạt ngưỡng của từng tính năng trước khi thử nghiệm trực tuyến.
- **Đánh giá trực tuyến (đề xuất).** Mô hình ứng viên đạt ngưỡng ngoại tuyến sẽ được đưa vào thử nghiệm A/B. Người dùng hoặc phiên truy cập được phân ngẫu nhiên vào nhóm đối chứng dùng phương án hiện hành hoặc nhóm dùng mô hình ứng viên. Phân nhóm được giữ cố định trong suốt thử nghiệm. Trước khi chạy, nhóm xác định chỉ số chính cho từng tính năng, chẳng hạn tỷ lệ nhấp vào sản phẩm gợi ý. Các chỉ số theo dõi thêm gồm tỷ lệ thêm vào giỏ, tỷ lệ đặt hàng, độ trễ đầu cuối ở các phân vị p95 và p99, cùng tỷ lệ dùng phương án dự phòng. Sau khi đạt quy mô mẫu đã định, nhóm đối chiếu kết quả với tiêu chí phát hành để quyết định triển khai mô hình ứng viên hay duy trì phiên bản đang phục vụ.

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

Kế hoạch đánh giá xem xét khả năng xử lý tình huống mới, hậu quả của từng loại lỗi và sự chênh lệch về tỷ lệ lỗi giữa các nhóm [1].

- **Khả năng khái quát hóa.** Với tìm kiếm, chuẩn bị một tập truy vấn có nhãn, gồm câu thiếu dấu, biến thể chính tả và cách diễn đạt chưa có trong dữ liệu huấn luyện. Đo Macro-F1 và kiểm tra độ chính xác khi trích xuất thông số. Với sản phẩm tương tự, chọn trước một nhóm sản phẩm truy vấn để đối chiếu gợi ý với nhãn do người đánh giá cung cấp. Giữ nhóm này độc lập với các mẫu dùng để điều chỉnh mô hình. Kiểm tra riêng khả năng xử lý thuộc tính kỹ thuật mới được thêm vào danh mục.
- **Loại lỗi và mức độ ảnh hưởng.** Khi chọn ý định tìm sản phẩm làm lớp dương, dương tính giả (FP) là phân loại nhầm câu ngoài phạm vi thành truy vấn mua hàng. Âm tính giả (FN) là bỏ sót một truy vấn mua hàng hợp lệ. FN có thể khiến người dùng bỏ qua sản phẩm phù hợp, vì vậy cần theo dõi riêng trong ma trận nhầm lẫn. Khi mô hình trả về ý định ngoài phạm vi, Business Service thử tìm theo từ khóa trong tên sản phẩm hoặc tên hãng từ chính truy vấn ban đầu. Với gợi ý nổi bật và mua kèm, cần đánh giá riêng các kết quả kém phù hợp, đặc biệt là trường hợp phụ kiện không tương thích.
- **Phân bố lỗi giữa các nhóm.** Khi đánh giá gợi ý sản phẩm tương tự, cần báo cáo điểm và số mẫu dùng để tính theo từng danh mục. Với cá nhân hóa, cần đo riêng chất lượng gợi ý cho nhóm có lịch sử xem và nhóm chưa có lịch sử để đánh giá hiệu quả của gợi ý theo sở thích khai báo.

### Kết quả thử nghiệm sơ bộ

Bảng 4.1 tổng hợp kết quả đợt kiểm thử dịch vụ học máy và dịch vụ nghiệp vụ ngày 16/12/2026, cùng số liệu từ các tập mẫu của đợt thử nghiệm và hồ sơ huấn luyện. Quy mô bộ dữ liệu khởi tạo của đề tài được trình bày ở mục 3.2.

**Bảng 4.1. Kết quả kiểm thử và thống kê mô hình trong thử nghiệm sơ bộ**

| Hạng mục | Nguồn | Kết quả và phạm vi |
| :--- | :--- | :--- |
| Kiểm thử dịch vụ học máy | Bộ kiểm thử tự động | 53 ca đạt trong 32,56 giây, kèm 2 cảnh báo. Bao phủ kiểm tra trạng thái dịch vụ, API gợi ý, tìm kiếm, xếp hạng, quản trị huấn luyện, đồng bộ dữ liệu và xử lý sở thích. |
| Kiểm thử dịch vụ nghiệp vụ | Bộ kiểm thử tự động | 37 ca đạt, 2 ca bỏ qua, 0 ca thất bại trong 13,28 giây. Hai ca bỏ qua kiểm tra chính sách lưu giữ lượt xem trong môi trường tích hợp có PostgreSQL. |
| Gợi ý nổi bật | Tập mẫu gán nhãn và hồ sơ huấn luyện | Cây dùng để đánh giá khớp 100% với nhãn mẫu trên 81 mẫu giữ lại của đợt thử nghiệm. Cây dùng để phục vụ có độ sâu 3 và 4 nút lá. |
| Sản phẩm tương tự | Hồ sơ huấn luyện | Mô hình dùng k-NN theo danh mục và có mô hình toàn cục dự phòng. |
| Thường mua kèm | Dữ liệu giao dịch mẫu và hồ sơ huấn luyện | 5 dòng sản phẩm thuộc 4 đơn hàng tạo ra 2 luật kết hợp. |
| Cá nhân hóa | Lượt xem và hồ sơ huấn luyện | 22 bản ghi tương tác xem của 3 người dùng. Chưa đủ 4 hồ sơ người dùng để tạo cụm K-Means toàn cục theo cấu hình hiện tại. |
| Phân loại ý định | Hồ sơ huấn luyện | Bộ phân loại dùng TF-IDF và Naive Bayes đa thức để phân biệt hai nhóm ý định. Luồng tìm kiếm kết hợp thêm các quy tắc trích xuất bằng biểu thức chính quy. |

Một ca kiểm thử tìm kiếm kiểm tra cách dịch vụ nghiệp vụ kết hợp các điều kiện đã trích xuất. Khi đầu vào đã gồm danh mục bàn phím, bố cục TKL, hỗ trợ thay nóng công tắc và kích hoạt nhanh, truy vấn phải áp dụng đồng thời cả bốn điều kiện. Ca này kiểm tra bước lọc danh mục. Khả năng trích đúng các điều kiện từ câu người dùng nhập cần được đánh giá riêng.

Mức 100% của cây quyết định là độ khớp với nhãn của bộ dữ liệu mẫu. Để đánh giá mức độ nổi bật của sản phẩm trong thực tế, cần đối chiếu với dữ liệu mua hàng hoặc nhãn đánh giá độc lập. Số liệu về mua kèm và cá nhân hóa hiện mô tả quy mô dữ liệu đầu vào và kết quả huấn luyện sơ bộ. Chất lượng gợi ý cần được đo riêng trên tập đánh giá có nhãn.

## 4.2. Phân tích các đánh đổi

Chất lượng dự đoán cần được cân đối với chi phí tính toán, bộ nhớ, dữ liệu và vận hành [1]. Gear Shop tách ML Service khỏi Business Service để có thể điều chỉnh lịch huấn luyện, thời gian chờ và phương án dự phòng theo nhu cầu vận hành. Bảng 4.2 phân tích sáu đánh đổi trên cấu hình mục tiêu 4 vCPU, 8 GB RAM, không sử dụng GPU.

**Bảng 4.2. Các đánh đổi trên cấu hình mục tiêu**

| Vấn đề | Lựa chọn và hệ quả |
| :--- | :--- |
| Chất lượng mô hình và chi phí tính toán | TF-IDF, k-NN, Naive Bayes, cây quyết định, FP-Growth và K-Means có thể chạy trên CPU. Cần đo thời gian xử lý và chất lượng kết quả khi số lượng sản phẩm và lưu lượng truy cập tăng. |
| Mô hình và giới hạn bộ nhớ | Dịch vụ học máy nạp mô hình vào bộ nhớ để xử lý yêu cầu. Năm mô hình đã lưu chiếm khoảng 11,1 MB trên đĩa. Cần đo mức sử dụng RAM khi phục vụ đồng thời và khi huấn luyện lại để đánh giá giới hạn 8 GB. |
| Tần suất cập nhật mô hình | Khoảng cách mặc định giữa các lần kích hoạt huấn luyện tự động là 12 giờ, có thể chỉnh từ 1 đến 168 giờ. Bộ lập lịch kiểm tra điều kiện mỗi 60 giây và so sánh dấu vân tay dữ liệu sau khi đủ thời gian chờ. Cách này giảm số lần huấn luyện khi đầu vào giữ nguyên, với đánh đổi là mô hình có thể tiếp nhận thay đổi muộn hơn. |
| Giá trị và chi phí của dữ liệu ngữ cảnh | Hệ thống giữ lịch sử xem trong 30 ngày, tối đa 100 sản phẩm mỗi người dùng. Giới hạn này giảm lượng dữ liệu cần lưu và xử lý, đồng thời có thể bỏ qua các sở thích dài hạn ít xuất hiện trong lịch sử gần đây. |
| Độ trễ đầu cuối | Business Service đặt thời gian chờ mặc định 1.200 ms cho lời gọi ML và có thể truy vấn trực tiếp cơ sở dữ liệu khi cần trả kết quả dự phòng. Độ trễ đầu cuối còn phụ thuộc vào truy vấn cơ sở dữ liệu và các bước xử lý tiếp theo. Cần đo p95/p99 khi tải bình thường và trong lúc huấn luyện lại. |
| Các sai lầm có ảnh hưởng lớn | Business Service lấy lại dữ liệu sản phẩm từ cơ sở dữ liệu, lọc sản phẩm đã ngừng bán và gắn cờ tình trạng còn hàng. Luồng tìm kiếm có phương án dự phòng theo từ khóa. Với mua kèm, confidence và lift phản ánh mức độ đồng xuất hiện trong giao dịch. Để xác minh tương thích, cần quy tắc dựa trên thông số kỹ thuật. |

## 4.3. Đạo đức, an toàn và phòng ngừa lạm dụng

### Rủi ro trong bối cảnh Gear Shop

Dữ liệu bị thao túng và sai sót trong thiết kế đều có thể khiến hệ thống thông minh đưa ra kết quả gây hại [1] [2]. Với Gear Shop, rủi ro xuất hiện ở khâu thu thập tương tác, quản lý dữ liệu huấn luyện và sử dụng kết quả gợi ý.

1. **Thao túng lượt xem.** Hệ thống ghi nhận lượt xem của người dùng đã đăng nhập. Các tài khoản tạo tương tác bất thường có thể làm lệch dữ liệu dùng để cá nhân hóa gợi ý.
2. **Dữ liệu do người dùng và quản trị viên cung cấp.** Điểm sao do khách hàng gửi ảnh hưởng đến dữ liệu xếp hạng nổi bật. Quản trị viên quản lý các câu truy vấn mẫu dùng trong luồng huấn luyện từ cơ sở dữ liệu. Mẫu trùng lặp hoặc gán nhãn sai có thể làm giảm chất lượng phân loại ý định.
3. **Gợi ý ảnh hưởng đến quyết định mua hàng.** Một phụ kiện thường được mua cùng sản phẩm vẫn có thể không phù hợp với cấu hình cụ thể của người dùng. Ví dụ, gợi ý giá đỡ có tải trọng tối đa thấp hơn trọng lượng màn hình có thể dẫn đến việc mua nhầm và gây mất an toàn khi lắp đặt.

### Biện pháp đã triển khai

- **Kiểm soát đánh giá và nhận xét.** Mỗi cặp người dùng và sản phẩm có tối đa một bản ghi chấm sao. Hệ thống khóa dòng sản phẩm trong giao dịch khi cập nhật điểm trung bình để xử lý các yêu cầu đồng thời. Việc viết nhận xét yêu cầu người dùng có đơn hàng đã giao chứa sản phẩm đó.
- **Giới hạn ảnh hưởng của lượt xem lặp lại.** Khi đồng bộ dữ liệu ML, trọng số lượt xem của một người dùng trên cùng một sản phẩm được giới hạn ở 3. Chính sách lưu giữ giới hạn lịch sử ở 30 ngày và tối đa 100 sản phẩm mỗi người dùng.
- **Kiểm soát truy cập.** Các thao tác quản trị mô hình yêu cầu đăng nhập và quyền quản trị. Dịch vụ học máy kiểm tra mã xác thực nội bộ cho yêu cầu quản trị khi bật cấu hình tương ứng. Phiên đăng nhập được lưu trong cookie HttpOnly để hạn chế truy cập từ mã chạy trong trình duyệt. Thiết kế triển khai giới hạn tài khoản cơ sở dữ liệu của dịch vụ học máy ở quyền đọc dữ liệu cần cho huấn luyện.

### Biện pháp đề xuất

- **Phát hiện dữ liệu bất thường trước khi huấn luyện.** Theo dõi biến động lượt xem, rà soát các truy vấn trùng hoặc sai nhãn và giới hạn tần suất ghi nhận tương tác trên các tuyến phù hợp.
- **Kiểm tra tương thích trước khi hiển thị gợi ý mua kèm.** Đối chiếu các thuộc tính bắt buộc như tải trọng, chuẩn lắp hoặc kích thước. Khi thiếu thông số, hiển thị trạng thái chưa xác minh để người dùng có căn cứ kiểm tra trước khi mua.
- **Giảm dữ liệu cá nhân thu thập trong thử nghiệm A/B.** Chỉ ghi các trường cần cho việc đo lường, dùng mã phiên hoặc mã định danh giả thay cho mã người dùng trực tiếp, giới hạn quyền truy cập và xác định thời hạn lưu nhật ký.

Trước khi mở rộng triển khai, nhóm cần kiểm thử xuyên suốt từ giao diện đến hai dịch vụ backend, đánh giá chất lượng tìm kiếm và gợi ý trên dữ liệu độc lập, đo độ trễ đầu cuối trên cấu hình mục tiêu và kiểm tra các lỗi ảnh hưởng trực tiếp đến quyết định mua hàng.
