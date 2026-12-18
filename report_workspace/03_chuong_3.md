# CHƯƠNG 3: THIẾT KẾ CHO SỰ THÔNG MINH VÀ TỔ CHỨC VẬN HÀNH

Chương 3 trình bày cách Gear Shop thu thập dữ liệu, xây dựng mô hình và đưa kết quả học máy vào trải nghiệm mua sắm. Chương cũng mô tả cách đánh giá chất lượng, xử lý sự cố và các phương án mở rộng ở giai đoạn tiếp theo.

---

## 3.1. Thiết kế trải nghiệm thông minh

Trải nghiệm thông minh đưa kết quả dự đoán vào các thao tác cụ thể của người dùng [1]. Gear Shop áp dụng bốn vai trò này vào quá trình tìm kiếm, nhận gợi ý và mua sản phẩm.

### Thể hiện trí thông minh cho người dùng

- **Tìm kiếm thông minh.** Trang kết quả hiển thị các điều kiện hệ thống nhận diện được, như danh mục, giá và kết nối, để khách đối chiếu với câu đã nhập và sửa truy vấn khi cần.
- **Gợi ý cá nhân hóa.** Khối *Gợi ý cho bạn* ưu tiên lịch sử xem, sau đó dùng sở thích đã khai báo hoặc danh sách dự phòng theo điểm sao.
- **Gợi ý theo ngữ cảnh sản phẩm và giỏ hàng.** Khi thiếu kết quả mua kèm, trang chi tiết có thể hiển thị khối gợi ý thay thế. Dịch vụ nghiệp vụ đã trả được gợi ý theo giỏ, kể cả khi cần dùng danh sách dự phòng. Thiết kế ở mục 2.6 đặt khối này dưới danh sách mặt hàng. Tích hợp khối vào giao diện giỏ là phần cần hoàn thiện.

### Đạt được các mục tiêu của hệ thống

Trải nghiệm thông minh trên Gear Shop được thiết kế để thúc đẩy người dùng thực hiện các hành động đúng hướng mục tiêu kinh doanh và trải nghiệm mua sắm:

- **Rút ngắn hành trình chọn đúng phụ kiện:** Thay vì buộc khách hàng tự mở nhiều bộ lọc phức tạp, thanh tìm kiếm thông minh ở trang chủ và trang sản phẩm cho phép nhập thẳng nhu cầu tự nhiên để hệ thống tự chuyển thành điều kiện lọc thông số kỹ thuật.
- **Hỗ trợ bán chéo.** Khách có thể xem phụ kiện mua kèm trên trang chi tiết và thêm vào giỏ.
- **Hỗ trợ khách mới.** Trang sở thích cho phép khách chọn danh mục quan tâm, khoảng ngân sách và thuộc tính mong muốn để có gợi ý trước khi tích lũy lịch sử xem.

### Giảm thiểu mọi sai sót thông minh và Thiết kế trạng thái giao diện

Để giảm thiểu sai sót, nhóm xem xét ba vấn đề: hệ thống có thể sai ở đâu, sai thường xuyên đến mức nào và người dùng có tự nhận ra được không [1].

1. **Những loại sai lầm hệ thống có thể mắc phải:** Bao gồm: (i) hiểu thiếu hoặc hiểu sai ràng buộc kỹ thuật trong câu tìm kiếm; (ii) phân loại nhầm câu tìm kiếm hợp lệ thành ngoài phạm vi hoặc ngược lại; (iii) gợi ý sản phẩm tương tự hoặc nổi bật chưa khớp thị hiếu hiện tại; (iv) gợi ý mua kèm thưa thớt hoặc kém liên quan khi dữ liệu giao dịch còn ít; và (v) dịch vụ học máy phản hồi chậm vượt thời gian chờ tối đa `1.200 ms` hoặc tạm ngừng.
2. **Trường hợp cần theo dõi.** Đo lỗi tìm kiếm trên tiếng lóng, cách viết tắt và cách diễn đạt chưa có trong tập mẫu. Kiểm tra tỷ lệ thiếu kết quả mua kèm khi giao dịch thưa và tỷ lệ dùng gợi ý dự phòng khi khách chưa có lịch sử xem.
3. **Phân biệt theo khả năng nhận biết và tự sửa của người dùng:**
   - **Lỗi người dùng nhận ra và tự sửa được:** Ví dụ tìm kiếm thông minh bỏ sót một ràng buộc giá hoặc loại công tắc khiến danh sách rộng hơn mong muốn — người dùng nhìn thấy các tiêu chí đã lọc hoặc kết quả trả về và có thể sửa lại từ khóa hoặc dùng bộ lọc danh mục, mức giá thủ công. Tương tự, nếu *Sản phẩm tương tự* hoặc *Gợi ý cho bạn* chưa đúng ý, người dùng có thể bỏ qua và chọn trực tiếp danh mục trên thanh điều hướng.
   - **Lỗi người dùng không thể nhận ra (hoặc trả giá cao):** Ví dụ bộ phân loại ý định nhận nhầm một câu tìm mua sản phẩm hợp lệ thành ngoài phạm vi. Nếu bước dò từ khóa cũng không tìm thấy sản phẩm, khách hàng có thể hiểu nhầm rằng cửa hàng không bán mặt hàng đó. Tương tự, khối *Thường mua kèm* có thể đề xuất phụ kiện không tương thích nếu thiếu kiểm tra chéo danh mục hoặc luật cứng.

Bảng 3.1 mô tả cách giao diện giúp người dùng kiểm tra kết quả và tiếp tục thao tác khi thiếu dữ liệu hoặc dịch vụ học máy gặp sự cố.

**Bảng 3.1.** Ma trận trạng thái giao diện tương ứng với kết quả và trạng thái xử lý của Gear Shop

| Tình huống / Mức độ dự đoán | Trạng thái xử lý của hệ thống | Trạng thái hiển thị trên giao diện | Cơ chế để người dùng tự sửa / Hệ thống phục hồi |
| :--- | :--- | :--- | :--- |
| **Có kết quả từ mô hình** | Dịch vụ học máy trả về danh sách gợi ý hợp lệ, hoặc xác nhận truy vấn tìm kiếm hợp lệ kèm ràng buộc kỹ thuật | Hiển thị đầy đủ danh sách sản phẩm khớp; khối *Tìm kiếm thông minh* hiển thị ngữ cảnh và ràng buộc đã trích xuất; khối *Gợi ý* hiển thị bình thường | Cho phép người dùng tinh chỉnh thêm bộ lọc danh mục, giá hoặc nhấn thêm giỏ hàng trực tiếp. |
| **Thiếu lịch sử cá nhân hoặc chưa có luật** | Khách hàng chưa có lịch sử xem hoặc hệ thống chưa có luật mua kèm phù hợp | *Gợi ý cho bạn* dùng sở thích đã khai báo khi có dữ liệu. Trang chi tiết có thể hiển thị khối gợi ý thay thế. Khối gợi ý trong thiết kế trang giỏ dùng danh sách dự phòng từ dịch vụ nghiệp vụ. | Khách hàng có thể cập nhật sở thích trên trang khai báo. |
| **Truy vấn được xác định ngoài phạm vi** | Phân tích ý định chưa xác nhận đây là truy vấn tìm sản phẩm | Hệ thống thử tìm theo tên sản phẩm hoặc hãng và thông báo nếu không có kết quả phù hợp. | Khách hàng có thể nhập lại từ khóa hoặc dùng bộ lọc danh mục. |
| **Dịch vụ học máy lỗi hoặc quá thời gian chờ** | Dịch vụ nghiệp vụ xử lý theo từng tính năng khi mất kết nối hoặc hết thời gian chờ mặc định 1.200 ms | Các khối *Nổi bật*, *Tương tự* và *Gợi ý cho bạn* có thể hiển thị kết quả dự phòng. Trang chi tiết có thể dùng khối gợi ý thay thế. | Quản trị viên kiểm tra trạng thái dịch vụ trên trang quản trị. |

### Tạo dữ liệu để phát triển hệ thống

Dữ liệu tương tác dùng để cải thiện hệ thống cần phản ánh ba khía cạnh gồm ngữ cảnh, hành động và kết quả [1].

1. **Ngữ cảnh tương tác:** Trang chi tiết sản phẩm đang xem (mã sản phẩm, danh mục), câu truy vấn tiếng Việt người dùng nhập, trạng thái giỏ hàng hiện tại và hồ sơ sở thích người dùng.
2. **Hành động của người dùng:** Nhấp xem sản phẩm, thêm vào giỏ hàng, đặt hàng, chấm điểm sao và viết nhận xét.
3. **Kết quả:** Đơn hàng được giao thành công hay bị hủy (đơn hủy được lọc bỏ khi đồng bộ); người dùng có nhấp vào khối gợi ý hay bỏ qua, có giữ nguyên bộ lọc thông minh hay phải xóa để tìm lại (phương án mở rộng sẽ ghi nhận thêm lượt hiển thị, lượt nhấp và tỷ lệ chỉnh sửa truy vấn).

Như thể hiện ở **Hình 3.1**, dữ liệu từ quá trình người dùng tìm kiếm, xem và mua sản phẩm có thể được đồng bộ để huấn luyện lại mô hình. Kết quả từ mô hình quay trở lại giao diện để phục vụ các lượt tương tác tiếp theo.

```mermaid
%%{init: {"themeVariables": {"fontSize": "20px"}}}%%
flowchart TB
    U["Người dùng Gear Shop<br/>Khách hàng và quản trị viên"]

    subgraph EXP["Bốn vai trò của trải nghiệm thông minh"]
        direction LR
        R1["1. Thể hiện trí thông minh<br/>Hiển thị kết quả và các<br/>ràng buộc đã hiểu. Chọn nguồn<br/>gợi ý theo dữ liệu sẵn có."]
        R2["2. Đạt mục tiêu hệ thống<br/>Lọc theo thuộc tính,<br/>hỗ trợ thêm vào giỏ và<br/>mời khai báo sở thích."]
        R3["3. Giảm thiểu sai sót<br/>Cho phép chỉnh truy vấn,<br/>xử lý khi thiếu lịch sử<br/>hoặc dùng phương án dự phòng."]
        R4["4. Tạo dữ liệu phát triển<br/>Ghi nhận tương tác tự nhiên<br/>và phản hồi chủ động<br/>của người dùng."]

        R1 --> R2 --> R3 --> R4
    end

    subgraph DATA["Ba khía cạnh của dữ liệu tương tác"]
        direction LR
        D1["1. Ngữ cảnh tương tác<br/>Sản phẩm đang xem,<br/>truy vấn tìm kiếm và<br/>trạng thái giỏ hàng"]
        D2["2. Hành động người dùng<br/>Xem, thêm vào giỏ, đặt hàng,<br/>đánh giá và khai báo sở thích"]
        D3["3. Kết quả<br/>Đơn hoàn tất hay đã hủy.<br/>Thao tác sửa truy vấn<br/>và chọn gợi ý khi dùng thử."]

        D1 --> D2 --> D3
    end

    ML["Dịch vụ học máy<br/>Năm mô hình và<br/>các mẫu do quản trị viên bổ sung"]

    U -->|"Tìm kiếm, xem và mua hàng"| R1
    R4 --> D1
    D3 -->|"Đồng bộ dữ liệu đã thu thập<br/>và tái huấn luyện"| ML
    ML -->|"Kết quả mô hình hoặc<br/>báo thiếu lịch sử xem"| R1
```

*Hình 3.1. Mô hình kết nối 4 vai trò trải nghiệm thông minh và 3 khía cạnh sinh dữ liệu trên Gear Shop.*

---

## 3.2. Chiến lược thu thập và chuẩn hóa dữ liệu

Thiết kế dữ liệu của Gear Shop kết hợp dữ liệu khởi động với dữ liệu phát sinh trong quá trình sử dụng [1]. Dữ liệu được kiểm tra và chuẩn hóa trước khi huấn luyện để hạn chế ảnh hưởng của mẫu không phù hợp.

### Dữ liệu khởi động (Bootstrap)

Dữ liệu ban đầu của Gear Shop gồm **936 sản phẩm thuộc 9 danh mục** và **736 câu tiếng Việt đã gán nhãn** cho bài toán phân loại ý định. Bảng 4.1 ghi riêng các kết quả thu được trên những tập mẫu dùng trong đợt thử nghiệm sơ bộ.

- **Dữ liệu danh mục sản phẩm.** Thông số kỹ thuật được chuẩn hóa theo từng nhóm thiết bị để hỗ trợ lọc và so sánh sản phẩm.
- **Dữ liệu truy vấn tìm kiếm.** Mỗi câu thuộc một trong hai nhãn. Nhãn *tìm kiếm sản phẩm* bao gồm các truy vấn theo giá, thương hiệu, loại công tắc, bố cục phím, trọng lượng hoặc chuẩn kết nối. Nhãn *ngoài phạm vi* bao gồm lời chào, câu hỏi về thời tiết hoặc các nội dung ngoài tác vụ tìm kiếm sản phẩm.

### Dữ liệu thu thập trong quá trình sử dụng (Usage Data)

Dữ liệu sử dụng đến từ hai nguồn gồm tương tác mua sắm thông thường và thông tin được chủ động khai báo hoặc bổ sung [1].

- **Thu thập gắn với tác vụ tự nhiên của người dùng:** Hệ thống ghi nhận lượt xem chi tiết sản phẩm, giỏ hàng và đơn hàng, đồng thời lưu giá tại thời điểm đặt. Khách chỉ được chấm sao hoặc viết nhận xét khi có đơn đã giao chứa sản phẩm đó. Mỗi cặp khách hàng–sản phẩm có tối đa một điểm sao. Tập huấn luyện cá nhân hóa lấy dữ liệu lượt xem. Nội dung nhận xét được lưu để hiển thị cho người mua.
- **Tạo trải nghiệm chủ động thu thập dữ liệu:** Đối với khách hàng mới, trang khai báo sở thích cho phép chọn trực tiếp nhóm sản phẩm quan tâm và ngân sách — dữ liệu này được dùng trực tiếp ở nhánh tạo gợi ý khi thiếu lịch sử xem, tách biệt với tập huấn luyện cá nhân hóa từ lượt xem. Đối với quản trị viên phi kỹ thuật, giao diện *Dạy gợi ý* cung cấp 3 thẻ chức năng trực quan để bổ sung cặp mua kèm, điều chỉnh quy tắc hoặc ghim sản phẩm nổi bật và thêm câu mẫu tìm kiếm.
- **Mở rộng dữ liệu đánh giá.** Nhóm dự kiến bổ sung các cách diễn đạt chưa có trong tập khởi tạo để xây dựng tập đánh giá độc lập cho bộ phân loại. Với cá nhân hóa, nhóm cần thu thập thêm lịch sử xem để kiểm thử cấu hình phân cụm toàn cục.

### Đối chiếu 4 tiêu chuẩn dữ liệu tốt và Kiểm soát thành kiến (Bias)

Gear Shop đối chiếu dữ liệu huấn luyện với bốn tiêu chuẩn về ngữ cảnh và kết quả, ý định người dùng, tương tác thực tế và thiên kiến [1].

1. **Chứa ngữ cảnh và kết quả:** Thuộc tính sản phẩm, lượt xem và truy vấn cung cấp ngữ cảnh. Các sản phẩm xuất hiện cùng nhau trong đơn chưa hủy cung cấp dữ liệu cho luật mua kèm. Điểm sao của khách đã nhận hàng cung cấp tín hiệu cho xếp hạng sản phẩm nổi bật.
2. **Bao hàm ý định người dùng:** Tập mẫu câu tìm kiếm phản ánh trực tiếp cách diễn đạt tiếng Việt có dấu, không dấu và ràng buộc kỹ thuật của người mua phụ kiện; dữ liệu sở thích khai báo ghi nhận trực tiếp nhu cầu ban đầu.
3. **Phản ánh tương tác thực tế:** Khi đồng bộ dữ liệu mua kèm, hệ thống giữ sản phẩm đang kinh doanh trong các đơn chưa hủy. Số lượng bán dùng trong dữ liệu nổi bật chỉ được tính từ đơn đã giao.
4. **Ít thành kiến chủ quan (*Bias control*):** Hệ thống đã cài đặt các cơ chế giảm thiên kiến quan trọng:
   - *Giảm ảnh hưởng của lượt xem lặp:* Khi đồng bộ, trọng số huấn luyện bị giới hạn ở mức tương đương **3 lượt xem** cho mỗi cặp khách hàng–sản phẩm. Hồ sơ giữ tối đa **100 sản phẩm trong 30 ngày gần nhất**.
   - *Chống lệch lớp khi dữ liệu nhãn thật còn ít:* Với tập *Sản phẩm nổi bật*, nếu dữ liệu đồng bộ từ cơ sở dữ liệu chưa có đủ cả 2 nhãn `0` và `1`, hệ thống giữ lại bộ dữ liệu 2 nhãn hợp lệ thay vì huấn luyện trên tập một lớp gây suy biến cây quyết định.

Khi có thêm đơn đã giao, nhóm cần đánh giá lại mức đóng góp của số lượng bán vào xếp hạng nổi bật. Với sản phẩm tương tự, báo cáo kết quả và số mẫu riêng theo từng danh mục để phát hiện chênh lệch chất lượng.

Trong quy trình ở **Hình 3.2**, lượt xem đi vào tập huấn luyện mô hình cá nhân hóa, còn sở thích khai báo đi theo nhánh riêng để tạo gợi ý khi khách chưa có lịch sử xem.

```mermaid
%%{init: {"themeVariables": {"fontSize": "20px"}}}%%
flowchart LR
    subgraph BOOT["1. Dữ liệu khởi động"]
        B1["Bộ dữ liệu ban đầu<br/>936 sản phẩm thuộc 9 danh mục.<br/>736 câu tiếng Việt đã gán nhãn."]
    end

    subgraph USAGE["2. Dữ liệu trong quá trình sử dụng"]
        direction TB
        U1["Tương tác tự nhiên<br/>Lượt xem, đơn hàng và đánh giá"]
        U2["Mẫu do quản trị viên bổ sung<br/>Cặp mua kèm, quy tắc xếp hạng<br/>và mẫu câu tìm kiếm"]
        U3["Sở thích khách hàng khai báo<br/>Danh mục quan tâm và ngân sách"]
        U4["Quan sát khi dùng thử<br/>Lượt hiển thị, lượt nhấp<br/>và thêm vào giỏ"]
    end

    subgraph SYNC["3. Đồng bộ và làm sạch"]
        direction TB
        S1["Lọc dữ liệu hợp lệ<br/>Giữ sản phẩm đang bán.<br/>Loại bỏ đơn đã hủy<br/>trong dữ liệu mua kèm."]
        S2["Tách dữ liệu theo mô hình<br/>Cá nhân hóa dùng lượt xem.<br/>Các mô hình khác dùng dữ liệu<br/>sản phẩm, đơn hàng, đánh giá<br/>hoặc mẫu biên tập tương ứng."]
        S3["Kho dữ liệu chuẩn hóa<br/>Giữ bộ dữ liệu có đủ hai lớp<br/>cho mô hình xếp hạng nổi bật."]

        S1 --> S2 --> S3
    end

    subgraph TRAIN["4. Huấn luyện và kiểm soát"]
        direction TB
        T1["Huấn luyện trên CPU<br/>Lưu mô hình và thông tin phiên bản"]
        T2["Kiểm tra thiên kiến<br/>Đánh giá lại vai trò của số lượng bán<br/>và theo dõi lỗi ở danh mục có ít mẫu."]

        T1 -.-> T2
    end

    PREF["Tạo gợi ý theo sở thích<br/>Dùng thông tin khai báo khi<br/>khách chưa có lịch sử xem."]

    B1 --> S1
    U1 --> S1
    U2 --> S1
    U3 --> PREF
    U4 -.-> S1
    S3 --> T1
```

*Hình 3.2. Quy trình thu thập dữ liệu khởi động, dữ liệu sử dụng, đồng bộ sạch và kiểm soát thành kiến.*

---

## 3.3. Thiết kế mô hình trí tuệ

### Thuật toán và dữ liệu đầu vào, đầu ra

Gear Shop xử lý năm bài toán tìm kiếm và gợi ý trên CPU. Đầu vào và đầu ra của từng bài toán được xác định theo tác vụ người dùng [1].

1. **Xếp hạng Sản phẩm nổi bật:**
   - *Dạng bài toán:* Phân loại nhị phân kết hợp ước tính xác suất tại nút lá.
   - *Đầu vào và thuật toán:* Cây quyết định học từ các sản phẩm có nhãn nổi bật do quy tắc biên tập tạo. Đặc trưng gồm điểm sao trung bình, số lượt chấm sao, tỷ lệ đánh giá tích cực và số lượng đã bán. Cây dùng tiêu chí entropy, có độ sâu tối đa 3 và cần ít nhất 5 mẫu tại mỗi nút lá.
   - *Đầu ra:* Danh sách sản phẩm kèm điểm nổi bật. Cây của PoC chỉ chọn ba đặc trưng đánh giá để phân nhánh.
2. **Gợi ý Sản phẩm tương tự:**
   - *Dạng bài toán:* Tìm kiếm sự phù hợp (*Matching / Nearest Neighbors*).
   - *Đầu vào và thuật toán:* Dùng thông số văn bản của sản phẩm, biểu diễn bằng TF-IDF trên từ đơn và cụm hai từ liên tiếp. Giá bán, trọng lượng, tần số phản hồi và tải trọng tối đa được chuẩn hóa Min-Max về đoạn [0, 1], với trọng số 0,25 cho nhóm thuộc tính số. Từ biểu diễn này, k-NN dùng khoảng cách Cosine để tìm láng giềng theo danh mục. Có mô hình toàn cục dự phòng.
   - *Đầu ra:* Danh sách sản phẩm gần nhất với sản phẩm đang xem theo thông số có trong danh mục.
3. **Gợi ý Thường mua kèm:**
   - *Dạng bài toán:* Khai phá mẫu kết hợp (*Association Rule Mining*).
   - *Đầu vào và thuật toán:* FP-Growth khai phá tập sản phẩm thường xuất hiện cùng nhau trong các đơn chưa hủy và cặp mẫu do quản trị viên bổ sung. Hệ thống dùng sản phẩm đang xem hoặc các sản phẩm trong giỏ để tra luật.
   - *Đầu ra:* Danh sách sản phẩm mua kèm từ các luật đạt ngưỡng độ hỗ trợ, độ tin cậy và độ nâng. Dữ liệu PoC tạo được hai luật. Việc xác nhận tính tương thích cần đối chiếu riêng với thông số kỹ thuật.
4. **Gợi ý cá nhân hóa:**
   - *Dạng bài toán:* Xếp hạng theo hồ sơ xem, có thể bổ sung tín hiệu phân cụm.
   - *Đầu vào và thuật toán:* Độ tương đồng Cosine giữa hồ sơ lượt xem đã chuẩn hóa và thông số sản phẩm là căn cứ xếp hạng chính. K-Means toàn cục với 4 cụm cần ít nhất 4 hồ sơ xem hợp lệ. PoC có 3 người dùng nên hệ thống có thể xếp hạng theo Cosine khi chưa có cụm toàn cục.
   - *Đầu ra:* Danh sách sản phẩm phù hợp với hồ sơ xem cá nhân, hoặc tín hiệu báo thiếu lịch sử xem nếu người dùng chưa có tương tác.
5. **Tìm kiếm thông minh tiếng Việt:**
   - *Dạng bài toán:* Phân loại văn bản ngắn và trích xuất ràng buộc theo quy tắc.
   - *Đầu vào và thuật toán:* Bài toán dùng câu tiếng Việt đã gán nhãn ý định. TF-IDF biểu diễn từ đơn và cụm hai từ để Multinomial Naive Bayes, với hệ số làm mượt 1,0, phân loại ý định *tìm kiếm sản phẩm* hoặc *ngoài phạm vi*. Regex nhận diện các ràng buộc như danh mục, giá và chuẩn kết nối.
   - *Đầu ra:* Nhãn ý định và các ràng buộc đã nhận diện. Khi quy tắc nhận ra thuộc tính sản phẩm, hệ thống ưu tiên tín hiệu đó để lọc danh mục. Bộ phân loại hỗ trợ xác định ý định khi có mô hình đã nạp.

Trong lần kiểm tra bộ phân tích với câu “chuột không dây dưới một triệu”, Regex nhận diện danh mục chuột và kết nối không dây. Hai điều kiện này đủ để hệ thống chọn nhánh tìm sản phẩm. Mức giá viết bằng chữ chưa được trích xuất. Khi nhập “chuột không dây dưới 1 triệu”, Regex nhận thêm giới hạn 1.000.000 đồng để dịch vụ nghiệp vụ lọc theo cả ba điều kiện.

### Kỹ thuật hỗ trợ và phương án dự phòng

- **Xếp hạng sản phẩm nổi bật.** Quản trị viên có thể điều chỉnh ngưỡng và ghim hoặc ẩn sản phẩm. Khi mô hình thiếu kết quả, dịch vụ nghiệp vụ có thể xếp theo điểm sao.
- **Gợi ý sản phẩm tương tự.** Khi mô hình thiếu kết quả, dịch vụ nghiệp vụ lấy sản phẩm đang bán cùng danh mục hoặc cùng hãng và ưu tiên điểm sao cao.
- **Gợi ý mua kèm.** Hệ thống giữ các luật có độ hỗ trợ từ 1%, độ tin cậy từ 10% và độ nâng từ 1,0. Cách đếm cặp đồng xuất hiện là phương án dự phòng trong bước khai phá tập phổ biến. Khi tra cứu thiếu luật phù hợp, dịch vụ nghiệp vụ có danh sách dự phòng cho giỏ hàng, còn trang chi tiết có thể hiển thị khối gợi ý thay thế.
- **Cá nhân hóa.** Điểm xếp hạng có thể cộng 0,35 cho sản phẩm cùng danh mục quan tâm và 0,05 theo độ phổ biến trong cụm khi có dữ liệu phân cụm. Khi chưa có lịch sử xem, hệ thống ưu tiên sở thích đã khai báo. Phương án tiếp theo là gợi ý theo điểm sao.
- **Tìm kiếm.** Dịch vụ nghiệp vụ có thể tìm theo từ khóa trong tên sản phẩm hoặc tên hãng khi dịch vụ học máy gián đoạn hoặc khi phân tích ý định không xác nhận truy vấn tìm sản phẩm.

### Lý do lựa chọn thuật toán

Gear Shop hướng tới cấu hình 4 vCPU, 8 GB RAM. Bảng 3.2 giải thích cách mỗi phương pháp phù hợp với dữ liệu và tác vụ hiện có.

**Bảng 3.2. Lý do lựa chọn phương pháp cho từng bài toán Gear Shop**

| Bài toán | Phương pháp | Lý do lựa chọn |
| :--- | :--- | :--- |
| Sản phẩm nổi bật | Cây quyết định | Các nhánh của cây giúp nhóm kiểm tra cách điểm sao và số lượt đánh giá dẫn đến nhãn nổi bật. Giới hạn độ sâu giữ số điều kiện cần rà soát ở mức nhỏ. |
| Sản phẩm tương tự | TF-IDF, Min-Max và k-NN với khoảng cách Cosine | So sánh được thông số văn bản và thuộc tính số từ danh mục hiện có mà không cần gán nhãn từng cặp sản phẩm. |
| Thường mua kèm | FP-Growth và đếm cặp đồng xuất hiện dự phòng | Có thể kiểm tra từng luật dựa trên giao dịch ủng hộ luật, độ tin cậy và độ nâng. Quản trị viên có thể bổ sung cặp mẫu khi dữ liệu còn ít. |
| Gợi ý cá nhân hóa | Độ tương đồng Cosine, bổ sung K-Means khi đủ hồ sơ | Có thể xếp hạng theo lịch sử xem của từng khách ngay trong giai đoạn chưa đủ dữ liệu phân cụm toàn cục. |
| Tìm kiếm thông minh | TF-IDF, Multinomial Naive Bayes và Regex | Phân loại ý định từ các câu gán nhãn, đồng thời trích xuất các điều kiện có cấu trúc như giá và chuẩn kết nối để lọc danh mục. |

### Xác định ngưỡng độ chính xác mục tiêu ("đủ thông minh")

Mức *“đủ thông minh”* được xác định theo mức độ ảnh hưởng của sai sót ở từng tính năng [1].

Nhóm sẽ xác định ngưỡng chấp nhận sau lần đo đầu tiên trên tập đánh giá độc lập. Với tìm kiếm, cần xem riêng truy vấn hợp lệ bị bỏ sót và điều kiện giá hoặc thông số bị trích sai. Với gợi ý, cần kiểm tra mức độ phù hợp với ngữ cảnh và rà riêng trường hợp mua kèm không tương thích. Thời gian chờ mặc định 1.200 ms áp dụng cho lời gọi học máy. Độ trễ đến khi người dùng thấy kết quả được đo riêng.

---

## 3.4. Xác định độ đo và giám sát tiêu chí thành công

Đánh giá chất lượng hệ thống gồm đo lường ngoại tuyến trước khi đưa mô hình vào sử dụng và đo lường trực tuyến khi người dùng tương tác với hệ thống [1].

### Độ đo ngoại tuyến (Offline Metrics)

- **Kết quả PoC.** Cây quyết định khớp với nhãn biên tập trên cả 81 mẫu giữ lại. Đây là phép đo mức độ tái hiện quy tắc gán nhãn. Độ hỗ trợ, độ tin cậy và độ nâng được dùng để xét từng luật mua kèm.
- **Kế hoạch đánh giá.** Dùng tập đánh giá độc lập. Với tìm kiếm, đo Macro-F1, đọc ma trận nhầm lẫn và kiểm tra riêng các điều kiện đã trích xuất. Với gợi ý, dùng Precision@K để đo mức độ phù hợp của các vị trí đầu danh sách. Mục 4.1 trình bày cách đánh giá từng nhóm lỗi.

### Độ đo khi dùng thử

Nhóm dự kiến quan sát người dùng tìm chuột theo ngân sách, xem sản phẩm thay thế và thêm phụ kiện mua kèm vào giỏ. Khi người dùng phải sửa truy vấn hoặc bỏ qua gợi ý, nhóm có thể hỏi lý do để xác định điểm cần cải thiện [1].

**Bảng 3.3. Chỉ số sử dụng trong đợt dùng thử**

| Chỉ số | Cách đo |
| --- | --- |
| Tỷ lệ tìm được sản phẩm | Số tác vụ tìm được ít nhất một sản phẩm thỏa điều kiện, chia cho tổng số tác vụ tìm kiếm. |
| Tỷ lệ nhấp gợi ý | Số lượt hiển thị khối gợi ý dẫn tới ít nhất một lượt nhấp, chia cho tổng số lượt hiển thị khối. |
| Tỷ lệ thêm vào giỏ sau khi nhấp gợi ý | Số lượt nhấp dẫn đến việc thêm chính sản phẩm đó vào giỏ trong cùng phiên, chia cho tổng số lượt nhấp vào sản phẩm gợi ý. |
| Độ trễ tìm kiếm | Thời gian từ khi gửi truy vấn đến khi giao diện hiển thị kết quả. |

---

## 3.5. Tổ chức hệ thống, bảo trì và khắc phục lỗi

### Phối hợp các thành phần hệ thống

Thiết kế vận hành xác định cách điều phối yêu cầu, xử lý sự cố và cập nhật mô hình sau khi triển khai [1]. Trong Gear Shop, dịch vụ nghiệp vụ điều phối yêu cầu giữa giao diện, cơ sở dữ liệu và dịch vụ học máy. Cơ sở dữ liệu cung cấp giá, tồn kho và đơn hàng. Dịch vụ học máy trả danh sách sản phẩm kèm điểm gợi ý hoặc kết quả phân tích truy vấn.

Gear Shop cần điều phối giữa các thành phần để ứng phó với sáu tình huống vận hành [1].
1. **Mục tiêu thay đổi:** Có thời điểm cửa hàng ưu tiên đẩy mạnh bán chéo phụ kiện (*Thường mua kèm*), có thời điểm cần ưu tiên độ chính xác tìm kiếm hoặc xử lý hàng tồn.
2. **Người dùng thay đổi:** Tỷ lệ khách vãng lai, khách hàng mới qua trang khai báo sở thích và khách hàng có lịch sử xem biến động liên tục.
3. **Vấn đề thay đổi:** Danh mục mở rộng từ chuột, bàn phím sang thiết bị góc làm việc mới với bộ thông số kỹ thuật động theo từng danh mục.
4. **Mô hình thay đổi.** Khi bật học tự động, hệ thống kiểm tra điều kiện huấn luyện lại khi đến kỳ và dữ liệu thay đổi.
5. **Chi phí vận hành thay đổi:** Cần giữ hệ thống chạy ổn định trong giới hạn CPU/RAM mà không gọi dịch vụ học máy dư thừa khi dữ liệu đầu vào chưa đủ điều kiện (ví dụ giỏ hàng rỗng).
6. **Nguy cơ lạm dụng hệ thống:** Cần ngăn người dùng hoặc bot xem lặp một sản phẩm để thao túng xếp hạng và gợi ý cá nhân hóa.

Bốn mục tiêu điều phối của Gear Shop là duy trì các tính năng có phương án dự phòng khi dịch vụ học máy gián đoạn, giới hạn thời gian chờ, dùng tài nguyên huấn luyện khi có dữ liệu thay đổi và hỗ trợ quản trị viên cập nhật mẫu qua công cụ *Dạy gợi ý* [1].

### Tích hợp vào môi trường sử dụng

Việc tích hợp Gear Shop vào môi trường sử dụng bao gồm năm nhóm công việc [1]. Các cơ chế đang vận hành và phần giám sát dự kiến được trình bày trong từng nhóm.

1. **Theo dõi trạng thái mô hình:** Trang quản trị hiển thị trạng thái sẵn sàng và tiến độ huấn luyện để quản trị viên biết khi nào cần kiểm tra lại mô hình.
2. **Kiểm tra tương tác người dùng.** Hệ thống lưu lượt xem, đơn hàng, điểm sao và nhận xét. Đợt dùng thử dự kiến ghi thêm lượt hiển thị, nhấp và thêm giỏ theo Bảng 3.3.
3. **Cân bằng trải nghiệm:** Khi thiếu lịch sử xem, hệ thống ưu tiên sở thích đã khai báo. Khi dịch vụ học máy quá thời gian chờ, cách xử lý phụ thuộc vào từng tính năng.
4. **Điều chỉnh tri thức.** Qua giao diện quản trị, quản trị viên có thể ghim hoặc ẩn sản phẩm nổi bật, bổ sung cặp mua kèm và thêm câu tìm kiếm mẫu. Nhóm phát triển cập nhật quy tắc Regex khi cần hỗ trợ cách diễn đạt mới.
5. **Tạo tri thức mới:** Khi bật chế độ tự động học, quản trị viên có thể chọn chu kỳ 6, 12 hoặc 24 giờ. Chu kỳ mặc định là 12 giờ. Khi đến kỳ và phát hiện thay đổi dữ liệu, hệ thống chuẩn hóa dữ liệu, huấn luyện lại và đưa mô hình mới vào phục vụ. Tín hiệu thêm giỏ và mua hàng thuộc phương án mở rộng của cá nhân hóa.

### Phân tích nguyên nhân lỗi và suy giảm trí thông minh

Sai sót khi vận hành có thể phát sinh từ hạ tầng, từ việc tự động hóa sai ý định của người dùng hoặc từ cách xử lý sự cố [1]. Ở Gear Shop, những sai sót này được xem xét theo bốn nhóm nguyên nhân dưới đây [1].

1. **Hệ thống ngừng hoạt động (*System Down*):** Xảy ra khi dịch vụ học máy chưa khởi động, nghẽn mạng nội bộ, truy vấn mất thời gian vượt ngưỡng chờ tối đa `1.200 ms`, hoặc dữ liệu đầu vào chứa trường hợp ngoại lệ.
2. **Mô hình ngừng hoạt động (*Model Down*):** Khó phát hiện hơn vì dịch vụ vẫn chạy nhưng tệp mô hình bị thiếu, hư hỏng hoặc không tương thích phiên bản thư viện khi nạp vào bộ nhớ.
3. **Lỗi về vấn đề thông minh (*Intelligence Bugs*):** Dữ liệu thử nghiệm ban đầu còn thưa. Cây quyết định học từ nhãn sinh theo quy tắc và chưa dùng số lượng bán để phân nhánh. Dữ liệu *Thường mua kèm* cho 2 luật kết hợp. Dữ liệu cá nhân hóa có 3 người dùng nên chưa huấn luyện K-Means toàn cục. Bộ phân loại tìm kiếm cũng có thể nhầm với tiếng lóng hoặc cách viết tắt chưa gặp trong tập huấn luyện.
4. **Suy giảm trí thông minh (*Data / Concept Drift*):** Xuất hiện theo thời gian vì bài toán thương mại điện tử là bài toán mở: cửa hàng ra mắt công nghệ mới (ví dụ *Rapid Trigger*, *8KHz polling*, công tắc từ tính) hoặc thị hiếu mua sắm thay đổi theo mùa giảm giá khiến từ vựng tìm kiếm và cặp mua kèm cũ dần lỗi thời.

### 4 cách giảm thiểu sai lầm và Vòng đời điều phối phục hồi

**Bảng 3.4** đối chiếu bốn nhóm nguyên nhân với các biện pháp giảm thiểu sai lầm [1]. Như thể hiện ở **Hình 3.3**, khi lời gọi học máy gặp sự cố, dịch vụ nghiệp vụ xử lý dự phòng theo từng tính năng. Việc kiểm tra trạng thái và huấn luyện lại nằm ở nhánh vận hành riêng.

**Bảng 3.4.** Ánh xạ 4 nguyên nhân gây lỗi với 4 biện pháp giảm thiểu sai lầm trên Gear Shop

| Nguyên nhân gây lỗi [1] | Kịch bản cụ thể trên Gear Shop | Biện pháp giảm thiểu áp dụng | Cơ chế thực thi |
| :--- | :--- | :--- | :--- |
| **1. Hệ thống ngừng hoạt động** | Dịch vụ học máy tắt, sập mạng nội bộ, hoặc thời gian gọi dịch vụ vượt `1.200 ms`. | **Cân bằng trải nghiệm** + **Điều chỉnh thông số quản lý** | Dịch vụ nghiệp vụ ngắt kết nối tại ngưỡng chờ `1.200 ms` và xử lý theo tính năng: dùng danh sách dự phòng từ cơ sở dữ liệu hoặc trả danh sách rỗng để giao diện chuyển sang khối gợi ý thay thế ở trang chi tiết. |
| **2. Mô hình ngừng hoạt động** | Một mô hình không sẵn sàng phục vụ. | **Điều chỉnh thông số quản lý** + **Cân bằng trải nghiệm** | Hệ thống kiểm tra tình trạng mô hình để quản trị viên theo dõi. Dịch vụ nghiệp vụ xử lý dự phòng tùy theo tính năng. Tự động khôi phục về phiên bản mô hình trước thuộc phương án mở rộng. |
| **3. Lỗi về vấn đề thông minh** | Dữ liệu thưa (`5` dòng mua kèm, `3` người dùng cá nhân hóa), thiếu dữ liệu bán thật, câu tìm kiếm lạ. | **Đầu tư vào tri thức** + **Ghi đè lỗi** | Dùng sở thích đã khai báo khi thiếu lịch sử xem, dùng phương án đếm cặp đồng xuất hiện cho mua kèm, quản trị viên bổ sung cặp mua kèm và mẫu câu tại giao diện *Dạy gợi ý*; ở giai đoạn mở rộng sẽ bổ sung tín hiệu giỏ hàng/mua hàng và tăng mẫu huấn luyện. |
| **4. Suy giảm trí thông minh (Drift)** | Xuất hiện công nghệ hoặc từ khóa mới (*Rapid Trigger*, *8KHz*) hoặc đổi mùa mua sắm. | **Đầu tư vào tri thức** + **Điều chỉnh thông số** + **Ghi đè lỗi** | Bộ lập lịch tự động học lại theo chu kỳ khi phát hiện dữ liệu thay đổi; quản trị viên cập nhật quy tắc và mẫu mới. |

```mermaid
%%{init: {"themeVariables": {"fontSize": "20px"}}}%%
flowchart TD
    subgraph REQUEST["Xử lý yêu cầu và trả kết quả"]
        REQ["Yêu cầu của khách hàng<br/>Tìm kiếm hoặc một trong<br/>bốn tính năng gợi ý"]
        BUS["Dịch vụ nghiệp vụ<br/>Chờ dịch vụ học máy tối đa 1.200 ms"]
        CALL["Gọi mô hình tương ứng<br/>Mỗi yêu cầu gọi theo một tính năng"]
        SVC_ERR["Lỗi dịch vụ<br/>Quá thời gian chờ, lỗi mạng"]
        MODEL_ERR["Lỗi mô hình<br/>Thiếu mô hình hoặc lỗi nạp"]
        CHECK{"Đủ dữ liệu<br/>và phù hợp?"}
        OK["Trả kết quả học máy<br/>Hiển thị kết quả phù hợp<br/>với tính năng đã gọi."]
        CONTEXT["Xử lý theo ngữ cảnh<br/>Dùng sở thích, dò từ khóa,<br/>trả dự phòng hoặc trả rỗng."]
        RECOVER["Xử lý theo tính năng<br/>Trả danh sách dự phòng hoặc<br/>trả rỗng để giao diện xử lý tiếp."]

        REQ --> BUS --> CALL
        CALL --> SVC_ERR --> RECOVER
        CALL --> MODEL_ERR --> RECOVER
        CALL -->|"Phản hồi hợp lệ"| CHECK
        CHECK -->|"Có"| OK
        CHECK -->|"Thiếu dữ liệu hoặc không phù hợp"| CONTEXT
    end

    subgraph OPS["Vận hành, giám sát và bảo trì"]
        direction LR
        TEL["Rà soát kết quả dùng thử<br/>và ghi nhận lỗi"]
        SCHED["Bộ lập lịch hoặc quản trị viên<br/>Tự học lại khi đến kỳ và có<br/>thay đổi, hoặc chạy thủ công"]
        UPDATE["Cập nhật mô hình<br/>Đồng bộ dữ liệu, huấn luyện<br/>và nạp mô hình mới"]
        READY["Kiểm tra trạng thái sẵn sàng<br/>Phát hiện mô hình còn thiếu"]
        ADMIN["Thông báo cho quản trị viên<br/>Hiển thị trạng thái để kiểm tra"]

        TEL -.-> SCHED
        SCHED --> UPDATE
        READY --> ADMIN
    end

    OK -.-> TEL
    CONTEXT -.-> TEL
    RECOVER -.-> TEL
```

*Hình 3.3. Vòng đời điều phối, phát hiện 4 nhóm sự cố và chuyển trạng thái phục hồi/dự phòng của Gear Shop.*
