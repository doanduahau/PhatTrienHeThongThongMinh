# CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI VÀ CƠ SỞ LÝ THUYẾT

Chương 1 trình bày bối cảnh thực tiễn, lý do hình thành đề tài **Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (Gear Shop)**, đánh giá mức độ phù hợp của bài toán với cách tiếp cận Hệ thống thông minh theo khung lý thuyết môn học, đồng thời hệ thống hóa các cơ sở lý thuyết nền tảng (quy trình xây dựng, tác tử thông minh, thuật toán học máy và nền tảng công nghệ) gắn trực tiếp với từng tính năng của đề tài.

---

## 1.1. Đặt vấn đề và lý do chọn đề tài

### Bối cảnh và bài toán thực tế

Thị trường phụ kiện máy tính và trang thiết bị góc làm việc, chơi game (*gaming gear & workspace setup*) có đặc thù khác biệt rõ rệt so với hàng tiêu dùng phổ thông: sản phẩm mang hàm lượng thông số kỹ thuật cao, phân nhánh sâu theo từng nhu cầu sử dụng và đòi hỏi tính tương thích chặt chẽ giữa các thiết bị.

Mỗi nhóm sản phẩm sở hữu một tập thuộc tính kỹ thuật riêng biệt như độ nhạy, tần số phản hồi, trọng lượng và dáng cầm đối với chuột; kích thước bàn phím, loại công tắc, khả năng thay nóng công tắc hay tính năng kích hoạt nhanh đối với bàn phím; kiểu kết nối, micro và chống ồn chủ động đối với tai nghe; hay tải trọng và kích thước đối với bàn, ghế và arm màn hình. Trong bối cảnh đó, một website thương mại điện tử truyền thống bộc lộ ba hạn chế lớn:

- **Tìm kiếm từ khóa cứng kém hiệu quả với tiếng Việt tự nhiên:** Khách hàng thường diễn đạt nhu cầu theo ngữ nghĩa kết hợp nhiều ràng buộc, chẳng hạn *"chuột không dây nhẹ dưới 1 triệu"* hoặc *"bàn phím cơ kích thước 75% có thay nóng công tắc"*. Bộ lọc từ khóa theo tên sản phẩm không hiểu ý định tìm kiếm, không tách được khoảng giá hay thuộc tính kỹ thuật, đồng thời cũng không phân biệt được câu tìm mua sản phẩm với các câu hỏi ngoài phạm vi cửa hàng.
- **Thiếu cá nhân hóa và gợi ý theo ngữ cảnh:** Các danh sách sắp xếp tĩnh theo giá hoặc ngày đăng không phản ánh được sở thích thay đổi theo lịch sử xem của từng khách hàng, cũng không tự động tìm ra các sản phẩm thay thế có thông số tương đồng khi sản phẩm đang xem hết hàng hoặc vượt ngân sách.
- **Bỏ lỡ cơ hội bán chéo theo giỏ hàng:** Khách hàng mua bàn phím cơ, chuột chơi game hay ghế công thái học thường cần mua kèm lót chuột, kê tay, arm màn hình hoặc tai nghe phù hợp. Việc thiết lập thủ công từng cặp sản phẩm mua kèm không thể mở rộng khi danh mục và hành vi mua sắm tăng lên.

Từ thực tiễn trên, việc tích hợp các cơ chế thông minh vào nền tảng thương mại điện tử phụ kiện máy tính là yêu cầu cần thiết nhằm rút ngắn thời gian chọn đúng thiết bị, nâng cao trải nghiệm mua sắm và hỗ trợ đội ngũ quản trị vận hành cửa hàng hiệu quả hơn.

### Mục tiêu, phạm vi và đối tượng đề tài

Đề tài hướng tới phân tích, thiết kế và xây dựng **Gear Shop** — nền tảng thương mại điện tử thông minh chuyên phụ kiện máy tính và góc setup theo mô hình tách biệt rõ **ba lớp chức năng** dùng chung cơ sở dữ liệu quan hệ:

- **Lớp giao diện người dùng:** Cung cấp trang cửa hàng trực tuyến cho khách hàng và trang quản trị theo ngôn ngữ nghiệp vụ dễ hiểu cho nhân viên vận hành.
- **Lớp dịch vụ nghiệp vụ:** Đóng vai trò trung tâm quản lý dữ liệu cửa hàng (tài khoản, danh mục, thông số kỹ thuật, sản phẩm, giỏ hàng, đơn hàng, đánh giá, lượt xem) và điều phối gọi sang lớp học máy kèm cơ chế dự phòng bắt buộc nhằm duy trì khả năng hiển thị sản phẩm trên giao diện ngay cả khi dịch vụ học máy phản hồi chậm hoặc tạm ngừng.
- **Lớp dịch vụ học máy:** Đảm nhận **5 tính năng thông minh cốt lõi** gồm xếp hạng *Sản phẩm nổi bật*, gợi ý *Sản phẩm tương tự*, gợi ý *Thường mua kèm*, *Gợi ý cá nhân hóa ("Gợi ý cho bạn")* và *Tìm kiếm thông minh tiếng Việt*, đi kèm cơ chế đồng bộ dữ liệu sạch và tự động học lại định kỳ.

**Đối tượng phục vụ của hệ thống** gồm hai nhóm chính:
1. **Khách hàng (khách vãng lai và khách đã đăng nhập):** Tìm kiếm bằng tiếng Việt tự nhiên, so sánh thông số sản phẩm tương tự và xem gợi ý mua kèm trên trang chi tiết. Khách đã đăng nhập có thể khai báo sở thích để nhận gợi ý cá nhân hóa, đặt hàng và đánh giá.
2. **Quản trị viên phi kỹ thuật:** Quản lý danh mục, thông số kỹ thuật, sản phẩm, đơn hàng, bình luận và trực tiếp giám sát, bật/tắt chế độ tự động học hoặc bổ sung dữ liệu "Dạy gợi ý" qua giao diện trực quan mà không cần kiến thức chuyên sâu về học máy.

**Ranh giới phạm vi giữa hiện trạng và phần thiết kế mở rộng:** Nhằm đảm bảo tính minh bạch, báo cáo tách bạch rõ hai phần:
- *Phần đã triển khai:* Kiến trúc ba dịch vụ, cơ sở dữ liệu nghiệp vụ, năm mô hình đã huấn luyện, cơ chế dự phòng, giao diện cửa hàng và công cụ quản trị gợi ý. Giao diện hiện có khối mua kèm trên trang chi tiết sản phẩm. Dịch vụ nghiệp vụ đã có API gợi ý theo giỏ hàng.
- *Phần thiết kế mở rộng:* Khối gợi ý trên giao diện giỏ hàng, thử nghiệm A/B, đo lường từ xa và cảnh báo suy giảm, ngưỡng kiểm soát chất lượng trước khi phát hành mô hình và biện pháp hạn chế giả mạo lượt xem.

---

## 1.2. Đánh giá mức độ phù hợp với Hệ thống thông minh

Trước khi thiết kế mô hình, cần xác định bài toán có phù hợp với cách tiếp cận hệ thống thông minh hay không [1]. Nếu một bài toán có thể giải quyết trọn vẹn bằng vài quy tắc điều kiện cố định, việc áp dụng học máy chỉ làm tăng độ phức tạp và chi phí bảo trì. Ngược lại, bài toán tư vấn và tìm kiếm phụ kiện máy tính trên Gear Shop thỏa mãn đồng thời cả **4 dạng bài toán tổng quát**.

**Bảng 1.1.** Ánh xạ bốn dạng bài toán của hệ thống thông minh [1] vào Gear Shop

| Dạng bài toán | Đặc trưng lý thuyết | Biểu hiện thực tế trên Gear Shop | Lý do cần Hệ thống thông minh thay cho luật tĩnh |
| :--- | :--- | :--- | :--- |
| **1. Vấn đề lớn** | Có rất nhiều biến số và điều kiện kết hợp; đầu ra mang lại giá trị rõ rệt giúp người dùng sẵn sàng hỗ trợ cải thiện qua tương tác. | Nhiều nhóm sản phẩm phụ kiện máy tính với hàng chục thông số kỹ thuật đặc thù từng loại thiết bị, kết hợp dữ liệu hành vi xem, đơn hàng và đánh giá của khách hàng. | Không thể thiết lập thủ công bảng so sánh tương đồng hay luật gợi ý cho hàng trăm cặp sản phẩm và tổ hợp thông số đa chiều; hệ thống cần tự học biểu diễn đặc trưng từ dữ liệu sản phẩm và tương tác người dùng. |
| **2. Vấn đề mở** | Không có một công thức cố định; bài toán liên tục mở rộng theo thời gian và không có hồi kết. | Cửa hàng liên tục thêm sản phẩm mới, bổ sung thuộc tính kỹ thuật mới theo xu hướng phần cứng (như phím kích hoạt nhanh, chuột tần số phản hồi cao) và mở rộng bộ mẫu câu tìm kiếm. | Luật cố định sẽ nhanh chóng lạc hậu khi xuất hiện dòng sản phẩm hoặc từ vựng mới; mô hình học máy có thể tái huấn luyện định kỳ trên dữ liệu mới cập nhật. |
| **3. Bài toán thay đổi theo thời gian** | Đáp án đúng hôm nay có thể sai vào ngày mai; đòi hỏi phát hiện thay đổi và thích ứng đủ nhanh. | Sở thích khách hàng dịch chuyển theo các sản phẩm vừa xem gần đây, giỏ hàng thay đổi tức thời trong phiên và thói quen mua kèm biến động theo mùa, đợt ra mắt thiết bị mới. | Danh sách nổi bật hay gói sản phẩm tĩnh không theo kịp biến động thị hiếu; hệ thống cần cơ chế tự động phát hiện dữ liệu thay đổi và cập nhật lại tri thức gợi ý. |
| **4. Vấn đề khó nội tại** | Khó mô tả bằng quy tắc tường minh (tương tự hiểu ngôn ngữ tự nhiên, nhận diện ngữ cảnh phức tạp). | Hiểu ý định trong câu tìm kiếm tiếng Việt tự nhiên (phân biệt nhu cầu mua hàng với câu hỏi ngoài phạm vi), trích xuất ràng buộc kỹ thuật từ câu viết tự do và cân bằng nhiều tiêu chí khi xếp hạng sản phẩm nổi bật. | Biểu thức điều kiện đơn giản dễ hiểu sai ngữ cảnh hoặc bỏ sót cách diễn đạt đa dạng của người dùng; kết hợp phân loại xác suất với luật trích xuất và các mô hình học máy hướng tới khả năng xử lý linh hoạt và phù hợp hơn với cách diễn đạt đa dạng của người dùng. |

Qua đối chiếu ở Bảng 1.1, có thể khẳng định **cách tiếp cận Hệ thống thông minh là phù hợp** với Gear Shop. Đồng thời, với đặc trưng dữ liệu bảng, văn bản ngắn và hành vi mua sắm ở quy mô cửa hàng vừa và nhỏ, nhóm thuật toán học máy cổ điển nhẹ kết hợp cơ chế dự phòng nghiệp vụ là lựa chọn cân bằng hợp lý giữa chất lượng gợi ý, tốc độ phản hồi và chi phí phần cứng (không cần máy chủ GPU đắt tiền).

---

## 1.3. Cơ sở lý thuyết nền tảng

### Quy trình xây dựng và triển khai Hệ thống thông minh

Quy trình xây dựng và vận hành hệ thống thông minh gồm sáu bước, từ tìm hiểu bài toán đến bảo trì và cải thiện [1].

1. **Tìm hiểu bài toán:** Kiểm chứng mức độ phù hợp với Hệ thống thông minh theo 4 dạng vấn đề và xác định các thuộc tính ngữ cảnh cần thiết.
2. **Xác định mục tiêu:** Xây dựng mục tiêu ở cả mức trừu tượng và cụ thể thỏa mãn 3 tiêu chí (*truyền đạt rõ kết quả mong muốn*, *có thể đạt được*, *đo lường được*).
3. **Thu thập dữ liệu:** Kết hợp dữ liệu khởi động và dữ liệu phát sinh trong quá trình sử dụng, đáp ứng 4 tiêu chuẩn dữ liệu tốt (*chứa ngữ cảnh và kết quả*, *bao hàm ý định người dùng*, *phản ánh tương tác thực tế*, *ít thành kiến*).
4. **Xác định độ đo:** Thiết lập các chỉ số đánh giá ngoại tuyến và phép đo từ xa kết hợp đánh giá của con người cùng phản hồi từ người dùng.
5. **Áp dụng Học máy:** Chuyển hóa ngữ cảnh thành bài toán dự đoán phù hợp (phân loại, ước tính xác suất, tìm kiếm sự phù hợp, khai phá mẫu kết hợp) trong phạm vi ràng buộc vận hành.
6. **Bảo trì và cải thiện:** Giám sát hệ thống sau triển khai, phát hiện suy giảm trí thông minh và tái huấn luyện trên dữ liệu mới, song hành với các cân nhắc về tổ chức điều phối, đánh đổi (*Tradeoffs*) và đạo đức (*Ethics*).

**Áp dụng vào đề tài Gear Shop:** Toàn bộ cấu trúc báo cáo được tổ chức bám sát quy trình 6 bước này — Bước 1 được phân tích tại Mục 1.2; Bước 2 cùng phân tích thiết kế phần mềm nền tảng nằm ở Chương 2; Bước 3, 4, 5, 6 cùng thiết kế trải nghiệm thông minh, tổ chức vận hành và khắc phục lỗi được triển khai chi tiết tại Chương 3; còn kiểm thử đánh giá, phân tích đánh đổi và đạo đức được trình bày ở Chương 4. Như thể hiện ở **Hình 1.1**, bước bảo trì nối trở lại bước thu thập dữ liệu, tạo vòng lặp cập nhật mô hình khi có dữ liệu mới.

```mermaid
%%{init: {"themeVariables": {"fontSize": "20px"}}}%%
flowchart LR
    S1["1. Tìm hiểu bài toán<br/>Bốn dạng bài toán theo khung C3<br/>trên 936 sản phẩm thuộc 9 danh mục"]
    S2["2. Xác định mục tiêu<br/>Chọn đúng phụ kiện, tăng chuyển đổi,<br/>phản hồi nhanh và có dự phòng"]
    S3["3. Thu thập dữ liệu<br/>Thông số sản phẩm, lượt xem,<br/>đơn hàng, đánh giá và mẫu truy vấn"]
    S4["4. Xác định độ đo<br/>Độ khớp trên tập kiểm tra,<br/>support, confidence và lift.<br/>Đo lường từ xa (đề xuất)."]
    S5["5. Áp dụng học máy<br/>Nổi bật, Tương tự, Mua kèm,<br/>Cá nhân hóa và Tìm kiếm thông minh"]
    S6["6. Bảo trì và cải thiện<br/>Học lại khi dữ liệu thay đổi.<br/>Giám sát suy giảm và thử nghiệm A/B<br/>(đề xuất)."]

    S1 --> S2 --> S3 --> S4 --> S5 --> S6
    S6 -.->|"Phản hồi và tái huấn luyện"| S3
```

*Hình 1.1. Ánh xạ quy trình 6 bước xây dựng Hệ thống thông minh [1] vào hệ thống Gear Shop.*

### Khái niệm AI (Acting Rationally) và Tác tử thông minh (PEAS, Learning Agent)

Hướng tiếp cận **hành động hợp lý (*Acting Rationally*)** xem hệ thống AI như một tác tử tiếp nhận thông tin qua **cảm biến (*Sensors*)** và tác động lên môi trường qua **bộ tác động (*Actuators*)**. Tác tử chọn hành động nhằm tối đa hóa kết quả kỳ vọng theo thước đo hiệu quả, dựa trên những gì nó đã quan sát và biết. Khung **PEAS** đặc tả nhiệm vụ qua bốn yếu tố gồm thước đo hiệu quả, môi trường, bộ tác động và cảm biến [2].

Mô hình **tác tử học tập (*Learning Agent*)** gồm bốn thành phần phối hợp để cải thiện hành vi dựa trên phản hồi [2].
- **Thành phần thực thi (*Performance element*):** Lựa chọn hành động đầu ra dựa trên tín hiệu hiện tại và tri thức đã học.
- **Thành phần học tập (*Learning element*):** Tiếp nhận phản hồi để cập nhật, cải thiện mô hình tri thức theo thời gian.
- **Bộ đánh giá (*Critic*):** Đối chiếu kết quả thực tế với chuẩn hiệu quả mong muốn và cung cấp tín hiệu phản hồi cho thành phần học tập.
- **Bộ sinh bài toán (*Problem generator*):** Đề xuất các hành động mang tính khám phá nhằm thu thập thêm dữ liệu và trải nghiệm mới thay vì chỉ lặp lại lối mòn cũ.

**Áp dụng vào đề tài Gear Shop:** Hệ thống gợi ý và tìm kiếm của Gear Shop được mô hình hóa như một **Tác tử học tập** hoạt động trong môi trường bán lẻ trực tuyến có tính quan sát một phần (không biết hết ý định ẩn của khách), động (tồn kho và xu hướng thay đổi liên tục) và đa tác nhân (nhiều khách hàng và quản trị viên tương tác đồng thời). **Bảng 1.2** đặc tả PEAS cho Gear Shop. **Hình 1.2** cho thấy luồng thực thi tiếp nhận truy vấn và trả kết quả, đồng thời nhận cập nhật mô hình từ luồng học tập.

**Bảng 1.2.** Đặc tả PEAS và ánh xạ 4 thành phần Learning Agent của hệ thống Gear Shop

| Khung lý thuyết | Thành phần | Ánh xạ vào hệ thống Gear Shop |
| :--- | :--- | :--- |
| **Đặc tả PEAS** | **Performance measure** *(Thước đo hiệu quả)* | Mức độ phù hợp của sản phẩm gợi ý và kết quả tìm kiếm, tỷ lệ nhấp và thêm vào giỏ hàng, tốc độ phản hồi nhanh ổn định, tỷ lệ phải dùng dự phòng thấp và sự hài lòng thể hiện qua điểm đánh giá. |
| | **Environment** *(Môi trường)* | Website cửa hàng trực tuyến Gear Shop với danh mục sản phẩm đa dạng, kho hàng thực tế, khách hàng truy cập, giỏ hàng, đơn hàng và quản trị viên vận hành. |
| | **Actuators** *(Bộ tác động)* | Hiển thị danh sách *Sản phẩm nổi bật*, *Sản phẩm tương tự*, *Thường mua kèm*, *Gợi ý cho bạn*, kết quả *Tìm kiếm thông minh* kèm các tiêu chí đã hiểu và thông báo trạng thái cho người dùng. |
| | **Sensors** *(Cảm biến)* | Câu truy vấn tiếng Việt người dùng nhập, lịch sử xem sản phẩm, sản phẩm trong giỏ hàng, đơn hàng đã đặt, điểm đánh giá, nhận xét, sở thích khách hàng khai báo và dữ liệu quản trị viên bổ sung. |
| **4 thành phần Learning Agent** | **Performance element** | Bộ dự đoán gồm 5 mô hình học máy đang phục vụ trực tuyến, sử dụng sở thích ban đầu khi khách hàng chưa có lịch sử xem và kết hợp cơ chế dự phòng truy vấn trực tiếp cơ sở dữ liệu khi dịch vụ học máy gặp sự cố. |
| | **Learning element** | Quy trình đồng bộ dữ liệu sạch từ cơ sở dữ liệu và lịch tự động tái huấn luyện, cập nhật nóng cả 5 mô hình khi phát hiện dữ liệu thay đổi. |
| | **Critic** | Tín hiệu phản hồi gián tiếp từ khách hàng (điểm đánh giá, đơn hàng chưa hủy) kết hợp kiểm tra độ khớp khi huấn luyện và hệ thống đo lường chất lượng từng gợi ý qua phép đo từ xa (phần thiết kế đề xuất). |
| | **Problem generator** | Chủ động đề xuất các phương án gợi ý mang tính khám phá và thử nghiệm A/B để thu thập thêm phản hồi mới từ người dùng (phần thiết kế đề xuất). |

```mermaid
%%{init: {"themeVariables": {"fontSize": "20px"}}}%%
flowchart LR
    ENV["Môi trường Gear Shop<br/>Khách hàng, sản phẩm,<br/>giỏ hàng, đơn hàng và truy vấn"]

    subgraph EXEC["Luồng thực thi"]
        direction TB
        SENS["Cảm biến<br/>Truy vấn, lượt xem, giỏ hàng,<br/>đơn hàng, đánh giá và sở thích"]
        PERF["Thành phần thực thi<br/>Dự đoán bằng 5 mô hình.<br/>Dùng sở thích khi thiếu lịch sử<br/>và xử lý dự phòng theo tính năng."]
        ACT["Bộ tác động<br/>Hiển thị gợi ý, kết quả tìm kiếm,<br/>bộ lọc đã hiểu và thông báo"]

        SENS --> PERF --> ACT
    end

    subgraph LEARNING["Luồng học tập và cải thiện"]
        direction TB
        CRITIC["Bộ đánh giá<br/>Tín hiệu gián tiếp: điểm sao,<br/>đơn chưa hủy. Đo chất lượng<br/>qua phép đo từ xa (đề xuất)."]
        LEARN["Thành phần học tập<br/>Đồng bộ dữ liệu đã làm sạch<br/>và tự động huấn luyện lại 5 mô hình"]
        PROB["Bộ sinh bài toán<br/>Đề xuất gợi ý khám phá<br/>và thử nghiệm A/B (đề xuất)"]

        CRITIC -->|"Phản hồi chất lượng"| LEARN
        LEARN -->|"Mục tiêu khám phá"| PROB
    end

    ENV -->|"Tín hiệu đầu vào"| SENS
    SENS --> CRITIC
    LEARN -->|"Cập nhật tri thức"| PERF
    PROB -->|"Đề xuất thử nghiệm"| PERF
    ACT -->|"Tác động lên trải nghiệm"| ENV
```

*Hình 1.2. Mô hình Tác tử học tập (Learning Agent) và vòng phản hồi dữ liệu của Gear Shop.*

### Các thuật toán học máy áp dụng

Gear Shop dùng năm nhóm kỹ thuật cho năm tính năng. Đầu vào, đầu ra và lý do lựa chọn từng phương pháp được trình bày chi tiết ở Chương 3.

- **Sản phẩm nổi bật – Cây quyết định.** Mô hình học từ nhãn nổi bật được tạo theo quy tắc xếp hạng và điều chỉnh của quản trị viên. Mỗi nút chọn cách chia làm giảm mức độ lẫn lộn giữa hai lớp [2]. Kết quả phân loại giúp xếp hạng sản phẩm trên trang chủ và trang danh mục. Với $p_c$ là tỷ lệ mẫu thuộc lớp $c$, entropy của tập $S$ là

  $$H(S) = -\sum_{c} p_c \log_2 p_c$$

- **Sản phẩm tương tự – TF-IDF, Cosine và k-NN.** Gear Shop dùng TF-IDF để biểu diễn thông số dạng văn bản [2], rồi kết hợp với thuộc tính số đã chuẩn hóa như giá và trọng lượng. Thuật toán k-NN chọn $k$ sản phẩm gần nhất với sản phẩm đang xem. Độ tương đồng giữa hai vectơ sản phẩm $\mathbf{u}$ và $\mathbf{v}$ được tính bằng Cosine.

  $$\text{cosine}(\mathbf{u}, \mathbf{v}) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}$$

- **Thường mua kèm – FP-Growth.** Gear Shop tìm các nhóm sản phẩm hay xuất hiện cùng nhau trong đơn hàng và mẫu do quản trị viên bổ sung [4]. Với luật $A \rightarrow B$, độ hỗ trợ cho biết $A$ và $B$ xuất hiện cùng nhau thường xuyên đến đâu, độ tin cậy cho biết xác suất gặp $B$ trong các đơn có $A$, còn độ nâng so sánh xác suất đó với mức phổ biến của $B$. Kết quả phục vụ khối mua kèm trên trang chi tiết và API gợi ý theo giỏ hàng. Khối hiển thị tại giỏ hàng thuộc phương án mở rộng.

- **Gợi ý cho bạn – Cosine và K-Means.** Gear Shop xếp hạng sản phẩm theo độ tương đồng với hồ sơ xem của khách hàng. Khi có đủ hồ sơ, K-Means nhóm những khách hàng có hồ sơ xem gần nhau để bổ sung tín hiệu xếp hạng [3].

- **Tìm kiếm thông minh – Multinomial Naive Bayes và Regex.** Gear Shop biểu diễn truy vấn bằng TF-IDF và dùng Multinomial Naive Bayes để phân biệt câu tìm sản phẩm với câu ngoài phạm vi [2]. Biểu thức chính quy (Regex) tách các điều kiện như khoảng giá và thông số kỹ thuật từ những cách diễn đạt đã có quy tắc.

### Công nghệ và nền tảng phát triển

Để đáp ứng yêu cầu vừa tách biệt rõ nghiệp vụ bán hàng với tính toán học máy, vừa vận hành gọn nhẹ trên môi trường máy chủ cục bộ không có GPU, hệ thống Gear Shop sử dụng bộ nền tảng công nghệ 3 tầng được tóm tắt tại **Bảng 1.3**.

**Bảng 1.3.** Nền tảng công nghệ sử dụng trong hệ thống Gear Shop

| Tầng hệ thống | Công nghệ chính | Vai trò tổng quát |
| :--- | :--- | :--- |
| **Giao diện người dùng (Frontend)** | Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Xây dựng giao diện cửa hàng trực tuyến, biểu mẫu khai báo sở thích và bảng điều khiển quản trị thân thiện với người dùng phi kỹ thuật. |
| **Dịch vụ nghiệp vụ (Business Service)** | Node.js, Express 4, Prisma ORM 6 | Xử lý toàn bộ nghiệp vụ thương mại điện tử, quản lý xác thực/phân quyền, điều phối gọi dịch vụ học máy và cung cấp cơ chế dự phòng khi cần thiết. |
| **Dịch vụ học máy (ML Service)** | Python 3.11+, FastAPI, scikit-learn, mlxtend, pandas | Triển khai, huấn luyện định kỳ và phục vụ suy luận trực tuyến cho 5 bài toán gợi ý và tìm kiếm thông minh trên nền tảng CPU. |
| **Cơ sở dữ liệu & Lưu trữ** | PostgreSQL 16, lưu trữ ảnh trực tuyến/cục bộ, tệp dữ liệu huấn luyện | Lưu trữ dữ liệu giao dịch, thông số sản phẩm, hành vi tương tác và các tập dữ liệu chuẩn hóa phục vụ huấn luyện mô hình. |

---

*Kết thúc Chương 1: Các vấn đề thực tiễn và cơ sở lý thuyết nền tảng đã được làm rõ và gắn kết với 5 tính năng thông minh của Gear Shop. Chương 2 tiếp theo sẽ đi sâu vào phân tích yêu cầu, luồng nghiệp vụ, thiết kế cơ sở dữ liệu, kiến trúc hệ thống và giao diện người dùng.*
