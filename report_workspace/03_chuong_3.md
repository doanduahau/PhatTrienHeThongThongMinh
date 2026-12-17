# CHƯƠNG 3: THIẾT KẾ CHO SỰ THÔNG MINH VÀ TỔ CHỨC VẬN HÀNH

Chương 3 trình bày cách Gear Shop thu thập dữ liệu, xây dựng mô hình và đưa kết quả học máy vào trải nghiệm mua sắm. Chương cũng mô tả cách đánh giá chất lượng, xử lý sự cố và các phương án mở rộng ở giai đoạn tiếp theo.

---

## 3.1. Thiết kế trải nghiệm thông minh

Theo khung lý thuyết thiết kế hệ thống thông minh [1], giá trị của hệ thống nằm ở trải nghiệm thông minh — cách kết quả dự đoán được chuyển thành tương tác hữu ích cho người dùng. Trên Gear Shop, trải nghiệm thông minh được thiết kế xoay quanh 4 vai trò cốt lõi.

### Thể hiện trí thông minh cho người dùng

Hệ thống điều chỉnh kết quả hiển thị và giao diện theo độ tin cậy cũng như loại dự đoán nhận được:

- **Tìm kiếm thông minh:** Khi người dùng nhập câu tiếng Việt tự nhiên, giao diện tìm kiếm thông minh không chỉ trả về danh sách sản phẩm mà còn tiếp nhận thông tin phân tích ý định và các điều kiện lọc đã bóc tách. Hệ thống tự động hiển thị các ràng buộc đã hiểu (danh mục, khoảng giá tối thiểu/tối đa, thương hiệu, chuẩn kết nối, loại công tắc, bố cục phím, trọng lượng) để người dùng nhận biết hệ thống đã hiểu đúng ý định hay chưa.
- **Gợi ý cá nhân hóa (*Gợi ý cho bạn*):** Dịch vụ nghiệp vụ điều chỉnh nguồn dữ liệu trả về tùy theo mức độ sẵn có của tín hiệu người dùng: ưu tiên nguồn từ mô hình học máy (dựa trên lịch sử xem sản phẩm trong 30 ngày gần nhất); khi khách hàng chưa có lịch sử xem, hệ thống chuyển sang dùng sở thích đã khai báo tại trang khai báo sở thích để gợi ý ngay; và cuối cùng dùng phương án dự phòng theo đánh giá cao nhất khi chưa có cả lịch sử lẫn sở thích.
- **Gợi ý theo ngữ cảnh sản phẩm và giỏ hàng:** Khối *Sản phẩm tương tự* và *Gợi ý tại giỏ hàng* tự động phân biệt kết quả đến từ mô hình học máy hay từ phương án dự phòng. Riêng đối với *Thường mua kèm* tại trang chi tiết sản phẩm, khi danh sách trả về rỗng (dù do chưa có luật phù hợp hay do dịch vụ học máy gặp sự cố), giao diện trang chi tiết sẽ thử hiển thị một khối gợi ý thay thế và đổi tiêu đề sang *Gợi ý cho bạn* hoặc *Gợi ý sản phẩm* nếu có sản phẩm phù hợp; trong khi tại trang giỏ hàng, dịch vụ nghiệp vụ tự động tạo danh sách dự phòng khi chưa có luật hoặc khi dịch vụ học máy lỗi.

### Đạt được các mục tiêu của hệ thống

Trải nghiệm thông minh trên Gear Shop được thiết kế để thúc đẩy người dùng thực hiện các hành động đúng hướng mục tiêu kinh doanh và trải nghiệm mua sắm:

- **Rút ngắn hành trình chọn đúng phụ kiện:** Thay vì buộc khách hàng tự mở nhiều bộ lọc phức tạp, thanh tìm kiếm thông minh ở trang chủ và trang sản phẩm cho phép nhập thẳng nhu cầu tự nhiên để hệ thống tự chuyển thành điều kiện lọc thông số kỹ thuật.
- **Thúc đẩy bán chéo tự nhiên:** Khối *Thường mua kèm* tại trang chi tiết sản phẩm và trang giỏ hàng đặt nút thêm nhanh vào giỏ cạnh các phụ kiện bổ trợ, giúp tăng số lượng sản phẩm trên mỗi đơn hàng.
- **Chủ động giải quyết bài toán người dùng mới qua hai thời điểm:** (a) Sau khi đăng nhập, nếu khách hàng chưa hoàn tất khai báo sở thích, giao diện chủ động mời người dùng chọn nhanh danh mục quan tâm và ngân sách tại trang khai báo sở thích; (b) Tại thời điểm tạo gợi ý, nếu khách hàng chưa có lịch sử xem, dịch vụ nghiệp vụ dùng ngay sở thích đã khai báo để cá nhân hóa kết quả.

### Giảm thiểu mọi sai sót thông minh và Thiết kế trạng thái giao diện

Để giảm thiểu sai sót, nhóm xem xét ba vấn đề: hệ thống có thể sai ở đâu, sai thường xuyên đến mức nào và người dùng có tự nhận ra được không [1].

1. **Những loại sai lầm hệ thống có thể mắc phải:** Bao gồm: (i) hiểu thiếu hoặc hiểu sai ràng buộc kỹ thuật trong câu tìm kiếm; (ii) phân loại nhầm câu tìm kiếm hợp lệ thành ngoài phạm vi hoặc ngược lại; (iii) gợi ý sản phẩm tương tự hoặc nổi bật chưa khớp thị hiếu hiện tại; (iv) gợi ý mua kèm thưa thớt hoặc kém liên quan khi dữ liệu giao dịch còn ít; và (v) dịch vụ học máy phản hồi chậm vượt thời gian chờ tối đa `1.200 ms` hoặc tạm ngừng.
2. **Tần suất sai sót kỳ vọng theo từng tính năng:** Sai sót xuất hiện thường xuyên hơn ở các tính năng phụ thuộc ngữ nghĩa tự nhiên (*Tìm kiếm thông minh* với tiếng lóng, viết tắt mới) và dữ liệu hành vi thưa (*Thường mua kèm* với `5` dòng mẫu khởi tạo, *Gợi ý cho bạn* với người dùng mới), trong khi *Sản phẩm tương tự* (dựa trên thông số kỹ thuật cố định của `405` sản phẩm) và *Sản phẩm nổi bật* (dựa trên cây quyết định kết hợp quy tắc xếp hạng) có độ ổn định cao hơn.
3. **Phân biệt theo khả năng nhận biết và tự sửa của người dùng:**
   - **Lỗi người dùng nhận ra và tự sửa được:** Ví dụ tìm kiếm thông minh bỏ sót một ràng buộc giá hoặc loại công tắc khiến danh sách rộng hơn mong muốn — người dùng nhìn thấy các tiêu chí đã lọc hoặc kết quả trả về và có thể sửa lại từ khóa hoặc dùng bộ lọc danh mục, mức giá thủ công. Tương tự, nếu *Sản phẩm tương tự* hoặc *Gợi ý cho bạn* chưa đúng ý, người dùng có thể bỏ qua và chọn trực tiếp danh mục trên thanh điều hướng.
   - **Lỗi người dùng không thể nhận ra (hoặc trả giá cao):** Ví dụ bộ phân loại ý định nhận nhầm một câu tìm mua sản phẩm hợp lệ thành ngoài phạm vi. Nếu bước dò từ khóa cũng không tìm thấy sản phẩm, khách hàng có thể hiểu nhầm rằng cửa hàng không bán mặt hàng đó. Tương tự, khối *Thường mua kèm* có thể đề xuất phụ kiện không tương thích nếu thiếu kiểm tra chéo danh mục hoặc luật cứng.

Để xử lý minh bạch các tình huống trên và đáp ứng tiêu chí giao diện thể hiện trạng thái dự đoán đúng/sai, **Bảng 3.1** tổng hợp ma trận trạng thái giao diện tương ứng với từng điều kiện kích hoạt và sự cố của mô hình.

**Bảng 3.1.** Ma trận trạng thái giao diện tương ứng với kết quả và trạng thái xử lý của Gear Shop

| Tình huống / Mức độ dự đoán | Trạng thái xử lý của hệ thống | Trạng thái hiển thị trên giao diện | Cơ chế để người dùng tự sửa / Hệ thống phục hồi |
| :--- | :--- | :--- | :--- |
| **Có kết quả từ mô hình** | Dịch vụ học máy trả về danh sách gợi ý hợp lệ, hoặc xác nhận truy vấn tìm kiếm hợp lệ kèm ràng buộc kỹ thuật | Hiển thị đầy đủ danh sách sản phẩm khớp; khối *Tìm kiếm thông minh* hiển thị ngữ cảnh và ràng buộc đã trích xuất; khối *Gợi ý* hiển thị bình thường | Cho phép người dùng tinh chỉnh thêm bộ lọc danh mục, giá hoặc nhấn thêm giỏ hàng trực tiếp. |
| **Thiếu lịch sử cá nhân / Chưa có luật** | Người dùng chưa có lịch sử xem hoặc mô hình mua kèm chưa tìm được luật phù hợp | *Gợi ý cho bạn* chuyển sang sở thích đã khai báo; *Gợi ý tại giỏ hàng* dùng sản phẩm dự phòng; *Thường mua kèm* trang chi tiết thử hiển thị khối gợi ý thay thế (*Gợi ý cho bạn* hoặc *Gợi ý sản phẩm*) | Cung cấp lối tắt tới trang khai báo sở thích để người dùng cập nhật nhu cầu; giữ nguyên trải nghiệm mua sắm liền mạch. |
| **Truy vấn bị từ chối ý định** | Bộ phân loại ý định xác định câu nhập nằm ngoài phạm vi tìm mua phụ kiện | Hệ thống vẫn thử dò từ khóa trong danh mục để trả sản phẩm khớp tên hoặc hãng nếu có; nếu không khớp, hiển thị thông báo thân thiện thay vì ép sản phẩm vô nghĩa | Cho phép dò từ khóa danh mục hoặc chuyển sang tìm kiếm thường; ở giai đoạn mở rộng có thể bổ sung nút *"Tìm theo từ khóa thô"* rõ ràng hơn để cứu các trường hợp từ chối nhầm (*False Negative*). |
| **Dịch vụ học máy lỗi / Quá thời gian (`> 1.200 ms`)** | Dịch vụ nghiệp vụ bắt lỗi quá thời gian chờ hoặc mất kết nối và xử lý theo từng tính năng | *Nổi bật*, *Tương tự*, *Cho bạn*, *Giỏ hàng* hiển thị danh sách dự phòng từ cơ sở dữ liệu (hoặc sở thích); *Thường mua kèm* trang chi tiết trả rỗng để giao diện chuyển sang khối gợi ý thay thế; trang quản trị báo ngừng kết nối | Không làm gián đoạn việc mua sắm của khách hàng; quản trị viên kiểm tra trạng thái trên trang quản trị và khởi động lại hoặc huấn luyện lại. |

### Tạo dữ liệu để phát triển hệ thống

Theo quy trình thiết kế [1], mỗi tương tác cần được ghi nhận đầy đủ theo 3 khía cạnh để cải thiện hệ thống theo thời gian:

1. **Ngữ cảnh tương tác:** Trang chi tiết sản phẩm đang xem (mã sản phẩm, danh mục), câu truy vấn tiếng Việt người dùng nhập, trạng thái giỏ hàng hiện tại và hồ sơ sở thích người dùng.
2. **Hành động của người dùng:** Nhấp xem sản phẩm, thêm vào giỏ hàng, đặt hàng, chấm điểm sao và viết nhận xét.
3. **Kết quả:** Đơn hàng được giao thành công hay bị hủy (đơn hủy được lọc bỏ khi đồng bộ); người dùng có nhấp vào khối gợi ý hay bỏ qua, có giữ nguyên bộ lọc thông minh hay phải xóa để tìm lại (phương án mở rộng sẽ ghi nhận thêm lượt hiển thị, lượt nhấp và tỷ lệ chỉnh sửa truy vấn).

Mối liên kết giữa 4 vai trò trải nghiệm thông minh và 3 khía cạnh sinh dữ liệu trên Gear Shop được minh họa tại **Hình 3.1**.

```mermaid
flowchart LR
    U["Người dùng Gear Shop<br/>(Khách hàng / Quản trị viên)"]

    subgraph EXP["4 Vai trò Trải nghiệm Thông minh [1]"]
        direction TB
        R1["1. Thể hiện trí thông minh<br/>Hiển thị kết quả kèm ràng buộc đã hiểu;<br/>chọn nguồn học máy, sở thích hoặc dự phòng"]
        R2["2. Đạt mục tiêu hệ thống<br/>Thúc đẩy thêm giỏ hàng, lọc thuộc tính,<br/>mời chọn sở thích khi chưa khai báo"]
        R3["3. Giảm thiểu sai sót thông minh<br/>Phân tách lỗi tự sửa vs khó nhận ra;<br/>xử lý khi thiếu lịch sử và phương án dự phòng"]
        R4["4. Tạo dữ liệu phát triển<br/>Ghi nhận phản hồi tự nhiên & chủ động"]
    end

    subgraph DATA["3 Khía cạnh Sinh dữ liệu [1]"]
        direction TB
        D1["1. Ngữ cảnh tương tác<br/>Sản phẩm đang xem, câu truy vấn,<br/>trạng thái giỏ hàng"]
        D2["2. Hành động người dùng<br/>Xem sản phẩm, thêm giỏ, đặt hàng,<br/>chấm sao, nhận xét, khai báo sở thích"]
        D3["3. Kết quả<br/>Đơn hoàn tất hay hủy, giữ hay sửa lọc;<br/>lượt hiển thị & nhấp chuột mở rộng"]
    end

    ML["Dịch vụ học máy & Kho tri thức<br/>(5 mô hình & dữ liệu biên tập)"]

    U -->|"Truy vấn, nhấp xem,<br/>chỉnh lọc, mua hàng"| R1
    R1 --> R2 --> R3 --> R4
    R4 --> D1 --> D2 --> D3
    D3 -->|"Đồng bộ dữ liệu sạch &<br/>tái huấn luyện định kỳ"| ML
    ML -->|"Kết quả mô hình hoặc<br/>báo thiếu lịch sử xem"| R1
```

*Hình 3.1. Mô hình kết nối 4 vai trò trải nghiệm thông minh và 3 khía cạnh sinh dữ liệu trên Gear Shop.*

---

## 3.2. Chiến lược thu thập và chuẩn hóa dữ liệu

Chất lượng của Hệ thống thông minh phụ thuộc trực tiếp vào nguồn dữ liệu đầu vào. Theo nguyên tắc thu thập dữ liệu [1], chiến lược của Gear Shop kết hợp giữa dữ liệu khởi động (*Bootstrap*), dữ liệu thu thập trong quá trình sử dụng (*Usage Data*) và quy trình làm sạch, giảm thành kiến.

### Dữ liệu khởi động (Bootstrap)

Ở giai đoạn khởi động khi cửa hàng chưa có nhiều giao dịch thực tế, hệ thống sử dụng bộ dữ liệu khởi tạo được chuẩn hóa sẵn:

- **Dữ liệu danh mục sản phẩm:** Gồm **405 sản phẩm** phân bổ trên **9 danh mục** (Chuột: `154`, Bàn phím: `100`, Tai nghe: `63`, Arm màn hình: `20`, Ghế: `20`, Lót chuột: `18`, Bàn: `10`, Phụ kiện công thái học: `10`, Soundcard: `10`) với đầy đủ thông số kỹ thuật chuẩn hóa theo từng nhóm thiết bị.
- **Dữ liệu huấn luyện tìm kiếm:** Gồm **250 câu mẫu tiếng Việt** được khởi tạo sẵn, chia thành **150 mẫu tìm kiếm sản phẩm** (bao phủ các mẫu câu hỏi giá, thương hiệu, loại công tắc, bố cục phím, trọng lượng, chuẩn kết nối) và **100 mẫu ngoài phạm vi** (câu chào hỏi, hỏi thời tiết, chính sách ngoài sản phẩm).
- **Dữ liệu khởi tạo cho 3 mô hình gợi ý còn lại:** Tập dữ liệu *Sản phẩm nổi bật* gồm **405 dòng** gắn nhãn nhị phân (`240` mẫu nhãn `0`, `165` mẫu nhãn `1`) theo quy tắc xếp hạng; tập *Thường mua kèm* gồm **`5` dòng sản phẩm thuộc `4` đơn hàng** (trong đó chỉ có `1` đơn hàng chứa `2` sản phẩm mua cùng nhau, giải thích vì sao tập luật hiện mới sinh `2` luật kết hợp); và tập *Gợi ý cá nhân hóa* gồm **22 lượt xem** khởi tạo từ **3 người dùng**.

### Dữ liệu thu thập trong quá trình sử dụng (Usage Data)

Dữ liệu sử dụng được thu thập theo hai hướng song song [1]:

- **Thu thập gắn với tác vụ tự nhiên của người dùng:** Khi khách hàng duyệt web và mua sắm, hệ thống tự động ghi nhận lượt xem chi tiết sản phẩm, giỏ hàng và đơn hàng (với giá lưu tại thời điểm đặt), điểm đánh giá sao duy nhất cho mỗi cặp khách hàng–sản phẩm và nhận xét người mua (chỉ mở cho khách đã có đơn không hủy). Trong đó, chỉ dữ liệu lượt xem được đồng bộ vào tập huấn luyện mô hình cá nhân hóa; nhận xét văn bản không đưa vào luồng huấn luyện gợi ý.
- **Tạo trải nghiệm chủ động thu thập dữ liệu:** Đối với khách hàng mới, trang khai báo sở thích cho phép chọn trực tiếp nhóm sản phẩm quan tâm và ngân sách — dữ liệu này được dùng trực tiếp ở nhánh tạo gợi ý khi thiếu lịch sử xem, tách biệt với tập huấn luyện cá nhân hóa từ lượt xem. Đối với quản trị viên phi kỹ thuật, giao diện *Dạy gợi ý* cung cấp 3 thẻ chức năng trực quan để bổ sung cặp mua kèm, điều chỉnh quy tắc hoặc ghim sản phẩm nổi bật và thêm câu mẫu tìm kiếm.
- **Mở rộng thử nghiệm dung lượng mẫu:** Trong giai đoạn vận hành tiếp theo, hệ thống cần thử nghiệm tăng dần quy mô mẫu ở nhiều ngưỡng (ví dụ nâng tập mẫu câu tìm kiếm từ `250` lên `500` và `1.000` câu; tích lũy lịch sử xem từ nhiều người dùng để kích hoạt đủ `4` cụm hành vi thay vì `0` cụm như hiện tại) nhằm xác định điểm bão hòa chất lượng mô hình.

### Đối chiếu 4 tiêu chuẩn dữ liệu tốt và Kiểm soát thành kiến (Bias)

Quy trình đồng bộ dữ liệu sạch từ cơ sở dữ liệu quan hệ ra các tập dữ liệu huấn luyện đóng vai trò bộ lọc trung tâm, đối chiếu với 4 tiêu chuẩn dữ liệu tốt [1]:

1. **Chứa ngữ cảnh và kết quả:** Dữ liệu kết hợp thuộc tính sản phẩm, ngữ cảnh người dùng (lượt xem, câu tìm kiếm) và kết quả thực tế (đơn hàng không hủy, điểm đánh giá).
2. **Bao hàm ý định người dùng:** Tập mẫu câu tìm kiếm phản ánh trực tiếp cách diễn đạt tiếng Việt có dấu, không dấu và ràng buộc kỹ thuật của người mua phụ kiện; dữ liệu sở thích khai báo ghi nhận trực tiếp nhu cầu ban đầu.
3. **Phản ánh tương tác thực tế:** Quy trình đồng bộ chỉ trích xuất sản phẩm đang kinh doanh và loại bỏ toàn bộ đơn hàng đã hủy để luật mua kèm và sức bán không bị nhiễu bởi đơn ảo.
4. **Ít thành kiến chủ quan (*Bias control*):** Hệ thống đã cài đặt các cơ chế giảm thiên kiến quan trọng:
   - *Chống thiên kiến lặp hành vi:* Khi đồng bộ lượt xem, hệ thống giới hạn tối đa **3 lượt xem** cho mỗi cặp khách hàng–sản phẩm và chỉ giữ tối đa **100 sản phẩm trong 30 ngày gần nhất** cho mỗi người dùng, ngăn việc một người dùng tải lại trang nhiều lần làm méo hồ sơ sở thích.
   - *Chống lệch lớp khi dữ liệu nhãn thật còn ít:* Với tập *Sản phẩm nổi bật*, nếu dữ liệu đồng bộ từ cơ sở dữ liệu chưa có đủ cả 2 nhãn `0` và `1`, hệ thống giữ lại bộ dữ liệu 2 nhãn hợp lệ thay vì huấn luyện trên tập một lớp gây suy biến cây quyết định.

Tuy nhiên, đối chiếu thực tế cho thấy vẫn còn hai rủi ro thiên kiến cần xử lý ở giai đoạn mở rộng: (i) *Thiên kiến theo luật khởi tạo* ở cây quyết định vì nhãn hiện tại sinh theo quy tắc biên tập và dữ liệu giao dịch mới có `8` đơn vị sản phẩm đã giao. Trong mô hình hiện tại, cây quyết định chưa sử dụng số lượng bán để phân nhánh. Khi có thêm dữ liệu đơn giao thành công, nhóm sẽ đánh giá lại mức đóng góp của đặc trưng này; (ii) *Thiên kiến mất cân bằng danh mục* khi nhóm *Chuột* có `154` sản phẩm trong khi *Bàn*, *Soundcard* và *Phụ kiện công thái học* chỉ có `10` sản phẩm mỗi loại, cần áp dụng đánh trọng số cân bằng lớp hoặc đánh giá riêng theo từng danh mục.

Quy trình dữ liệu từ khởi động đến huấn luyện được minh họa ở **Hình 3.2**.

```mermaid
flowchart TD
    subgraph BOOT["1. Dữ liệu khởi động (Bootstrap)"]
        B1["Danh mục sản phẩm chuẩn hóa<br/>(405 sản phẩm, 9 danh mục)"]
        B2["250 mẫu câu tìm kiếm<br/>(150 tìm kiếm, 100 ngoài phạm vi)"]
        B3["Tập mẫu khởi tạo ban đầu<br/>Nổi bật (405), Mua kèm (5 dòng / 4 đơn),<br/>Cá nhân hóa (22 lượt xem)"]
    end

    subgraph USAGE["2. Thu thập trong quá trình sử dụng"]
        U1["Tương tác tự nhiên<br/>Lượt xem sản phẩm, Đơn hàng & Đánh giá"]
        U2["Khai báo & Biên tập<br/>Khách hàng: trang khai báo sở thích (khi thiếu lịch sử)<br/>Quản trị viên: giao diện Dạy gợi ý"]
        U3["Mở rộng thu thập tương tác<br/>Thử nghiệm nhiều mức mẫu 250-1.000;<br/>ghi nhận lượt hiển thị, nhấp chuột & giỏ hàng"]
    end

    subgraph SYNC["3. Đồng bộ sạch & Kiểm soát thành kiến"]
        S1["Lọc dữ liệu hợp lệ<br/>Chỉ lấy sản phẩm đang bán, bỏ đơn đã hủy"]
        S2["Tách luồng dữ liệu theo mô hình<br/>Cá nhân hóa: chỉ dùng lượt xem (tối đa 3 lần/SP, 100 SP/30 ngày)<br/>Nổi bật/Mua kèm/Tìm kiếm: từ đơn hàng, đánh giá, mẫu biên tập"]
        S3["Kho dữ liệu chuẩn hóa & Biên tập<br/>Giữ tập 2 nhãn nếu cơ sở dữ liệu chưa đủ cả 2 lớp"]
    end

    subgraph TRAIN["4. Huấn luyện & Kiểm soát chất lượng"]
        T1["Huấn luyện trực tiếp trên CPU<br/>Lưu nguyên vẹn 5 mô hình kèm siêu dữ liệu"]
        T2["Kiểm soát thiên kiến mở rộng<br/>Đánh giá lại số lượng bán cho Cây quyết định;<br/>giám sát lỗi trên nhóm danh mục ít mẫu"]
    end

    B1 & B2 & B3 --> S1
    U1 --> S1
    U2 -->|"Sở thích -> nhánh gợi ý thiếu lịch sử"| R_PREF["Tạo gợi ý trực tiếp khi thiếu lịch sử"]
    U2 -->|"Mẫu biên tập từ quản trị viên"| S1
    U3 -. "Tín hiệu bổ sung" .-> S1
    S1 --> S2 --> S3 --> T1 --> T2
```

*Hình 3.2. Quy trình thu thập dữ liệu khởi động, dữ liệu sử dụng, đồng bộ sạch và kiểm soát thành kiến.*

---

## 3.3. Thiết kế mô hình trí tuệ

### 5 bài toán dự đoán và dữ liệu đầu vào/đầu ra

Theo hướng dẫn áp dụng học máy [1], bài toán nghiệp vụ được chuyển hóa thành các dạng dự đoán cụ thể. Gear Shop triển khai 5 mô hình độc lập huấn luyện và suy luận hoàn toàn trên CPU:

1. **Xếp hạng Sản phẩm nổi bật:**
   - *Dạng bài toán:* Phân loại nhị phân kết hợp ước tính xác suất tại nút lá.
   - *Đầu vào & Thuật toán:* Sử dụng 4 đặc trưng số (điểm đánh giá trung bình, số lượt đánh giá, tỷ lệ đánh giá tích cực và số lượng đã bán) đưa vào **Cây quyết định (`DecisionTree`)** theo tiêu chí *Entropy*, giới hạn độ sâu tối đa `3` và tối thiểu `5` mẫu ở mỗi nút lá, kết hợp ngưỡng lọc và danh sách ghim hoặc ẩn thủ công do quản trị viên thiết lập.
   - *Đầu ra:* Danh sách mã sản phẩm kèm điểm xếp hạng nổi bật.
2. **Gợi ý Sản phẩm tương tự:**
   - *Dạng bài toán:* Tìm kiếm sự phù hợp (*Matching / Nearest Neighbors*).
   - *Đầu vào & Thuật toán:* Thông số kỹ thuật dạng văn bản được vector hóa bằng trọng số **TF-IDF** (từ đơn và cụm hai từ liên tiếp), kết hợp 4 thuộc tính số (giá bán, trọng lượng, tần số phản hồi, tải trọng tối đa) chuẩn hóa về đoạn `[0, 1]` với trọng số nhánh số `0.25`. Thuật toán **k-láng giềng gần nhất (`k-NN`)** với độ đo khoảng cách Cosine được xây dựng riêng cho từng danh mục cùng một mô hình toàn cục dự phòng.
   - *Đầu ra:* Danh sách các sản phẩm tương đồng nhất với sản phẩm đang xem.
3. **Gợi ý Thường mua kèm:**
   - *Dạng bài toán:* Khai phá mẫu kết hợp (*Association Rule Mining*).
   - *Đầu vào & Thuật toán:* Dữ liệu giỏ và đơn hàng hợp lệ (chưa hủy) gộp với các cặp mua kèm do quản trị viên dạy, khai phá bằng thuật toán **FP-Growth** với ngưỡng `min_support = 0.01`, `min_confidence = 0.1` và `min_lift = 1.0`. Khi không tìm được tập phổ biến hoặc thiếu thư viện hỗ trợ, hệ thống chuyển sang phương án đếm cặp đồng xuất hiện trực tiếp.
   - *Đầu ra:* Danh sách sản phẩm thường mua kèm theo mức độ tin cậy và độ nâng.
4. **Gợi ý cá nhân hóa:**
   - *Dạng bài toán:* Phân cụm hành vi kết hợp xếp hạng tương đồng.
   - *Đầu vào & Thuật toán:* Hồ sơ tương tác tổng hợp từ tối đa `100` sản phẩm người dùng đã xem trong `30` ngày gần nhất (giới hạn tối đa `3` lượt mỗi sản phẩm khi đồng bộ). Hệ thống phân cụm bằng **K-Means** với số cụm mục tiêu `K = 4` và tính **độ tương đồng Cosine** theo từng danh mục lẫn toàn cục (cộng thưởng `0.35` cho sản phẩm cùng danh mục quan tâm và `0.05` cho độ phổ biến trong cụm).
   - *Đầu ra:* Danh sách sản phẩm phù hợp với hồ sơ xem cá nhân, hoặc tín hiệu báo thiếu lịch sử xem nếu người dùng chưa có tương tác.
5. **Tìm kiếm thông minh tiếng Việt:**
   - *Dạng bài toán:* Phân loại văn bản ngắn kết hợp trích xuất ràng buộc luật.
   - *Đầu vào & Thuật toán:* Câu truy vấn tiếng Việt ngắn được biểu diễn bằng **TF-IDF** (từ đơn và cụm hai từ) và phân loại bằng **Multinomial Naive Bayes** (hệ số làm mượt `alpha = 1.0`) thành 2 ý định: *tìm kiếm sản phẩm* hoặc *ngoài phạm vi*. Song song đó, bộ phân tích **Biểu thức chính quy (*Regex*)** bóc tách các ràng buộc cứng đã có quy tắc gồm: giá tối thiểu/tối đa, danh mục, thương hiệu, chuẩn kết nối, trọng lượng, tần số phản hồi, bố cục phím, loại công tắc, thay nóng công tắc, kích hoạt nhanh, tương thích macOS, dạng tai nghe, micro, chống ồn chủ động và phím/chuột yên tĩnh.
   - *Đầu ra:* Quyết định có truy vấn cơ sở dữ liệu hay không cùng tập ràng buộc kỹ thuật đã bóc tách.

### So sánh và lý do lựa chọn thuật toán

Trong bối cảnh triển khai thực tế trên máy chủ cục bộ cấu hình trung bình không có GPU (CPU-only, khoảng `4 vCPU`, `8 GB RAM`), việc lựa chọn nhóm thuật toán học máy cổ điển nhẹ thay cho các mô hình Học sâu (*Deep Learning / Transformer*) là quyết định có chủ đích. **Bảng 3.2** tổng hợp so sánh chi tiết cho từng bài toán.

**Bảng 3.2.** So sánh thuật toán đã chọn với các phương án thay thế trên bối cảnh Gear Shop

| Bài toán | Thuật toán đã chọn | Phương án thay thế | Tài nguyên & Tốc độ trên CPU | Nhu cầu dữ liệu & Khả năng giải thích | Lý do lựa chọn cho Gear Shop |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Sản phẩm nổi bật** | Cây quyết định (`DecisionTree`, tiêu chí Entropy, sâu tối đa `3`) | Hồi quy Logistic hoặc XGBoost / Mạng xếp hạng | Nhẹ, suy luận nhanh trên CPU | Cần ít dữ liệu, giải thích trực quan qua cây 3 tầng và mức độ đóng góp đặc trưng | Dễ kiểm soát quá khớp, kết hợp mượt với quy tắc ngưỡng và danh sách ghim/ẩn của quản trị viên. |
| **2. Sản phẩm tương tự** | `TF-IDF` + Chuẩn hóa `Min-Max` + `k-NN` (Cosine) | Sentence-BERT / Vector nhúng học sâu | Nhẹ, không cần GPU, tính khoảng cách nhanh trên `405` sản phẩm | Không cần dữ liệu nhãn; giải thích được qua từ khóa thông số và thuộc tính số | Phù hợp đặc thù phụ kiện máy tính giàu thông số rời rạc (`8000Hz`, `75%`, `60g`). |
| **3. Thường mua kèm** | `FP-Growth` + đếm cặp đồng xuất hiện dự phòng | Lọc cộng tác (*Collaborative Filtering*) / Phân rã ma trận | Nhẹ, tính toán nhanh trên CPU | Hoạt động ngay với tập giao dịch nhỏ và cặp mẫu do quản trị viên dạy | Luật kết hợp `Support/Confidence/Lift` minh bạch, dễ kiểm duyệt tính tương thích phụ kiện. |
| **4. Gợi ý cá nhân hóa** | `K-Means` (`K = 4`) + Độ tương đồng Cosine | Lọc cộng tác nơ-ron (*NCF*) / LightFM | Nhẹ, huấn luyện và suy luận nhanh trên CPU | Khi lịch sử xem chưa đủ, hệ thống tạo gợi ý từ sở thích đã khai báo nếu có | Mạng nơ-ron đòi hỏi dữ liệu lớn và GPU; K-Means + Cosine dễ mở rộng trọng số theo danh mục. |
| **5. Tìm kiếm thông minh** | `TF-IDF` + `Multinomial Naive Bayes` + `Regex` | PhoBERT / Mô hình ngôn ngữ lớn (*LLM*) | Nhẹ, đáp ứng chặt thời gian chờ tối đa `1.200 ms` | Huấn luyện nhanh trên `250` mẫu câu; Regex trích xuất được các dạng thuộc tính đã có quy tắc | LLM/PhoBERT tốn RAM/GPU và độ trễ cao; Naive Bayes + Regex bóc tách ràng buộc rõ ràng và dễ thêm mẫu từ quản trị viên. |

### Xác định ngưỡng độ chính xác mục tiêu ("đủ thông minh")

Theo tiêu chí thiết kế [1], mức độ *"đủ thông minh"* mang tính linh hoạt tùy theo rủi ro sai sót của từng tính năng:

- **Với 4 khối gợi ý (*Nổi bật*, *Tương tự*, *Mua kèm*, *Cho bạn*):** Sai sót không gây hậu quả nghiêm trọng vì người dùng có quyền bỏ qua. Do đó ngưỡng *"đủ thông minh"* ưu tiên thời gian phản hồi nhanh (thời gian chờ tối đa khi gọi dịch vụ học máy là `1.200 ms`), tính đúng ngữ cảnh danh mục (không gợi ý bàn phím khi đang xem chuột ở khối sản phẩm tương tự) và tính liên tục khi khách hàng chưa có lịch sử xem.
- **Với khối *Tìm kiếm thông minh*:** Sai sót ảnh hưởng trực tiếp đến khả năng tìm thấy hàng để mua. Hệ thống đòi hỏi độ phủ (`Recall`) cao đối với truy vấn tìm kiếm hợp lệ để không từ chối nhầm khách hàng, đồng thời trích xuất đúng các ràng buộc giá và thông số thông qua tập quy tắc `Regex`.

Để chuẩn hóa quy trình phát hành mô hình ở giai đoạn tiếp theo, báo cáo đề xuất bộ ngưỡng kiểm soát chất lượng **Quality Gate**: mô hình phân loại ý định tìm kiếm đạt `Macro-F1 >= 0.85` và `Recall >= 0.90` cho lớp tìm kiếm hợp lệ; các mô hình gợi ý đạt `Precision@5 >= 0.40` (hoặc tỷ lệ cùng phân khúc/danh mục hợp lệ `>= 0.85`) trên tập kiểm thử chuẩn trước khi thay thế mô hình đang phục vụ.

---

## 3.4. Xác định độ đo và giám sát tiêu chí thành công

Theo quy trình xây dựng hệ thống thông minh [1], mục tiêu chỉ có thể tối ưu khi được đo lường đồng thời ở hai tầng: độ đo ngoại tuyến (trước khi đưa mô hình ra phục vụ) và độ đo trực tuyến qua phép đo từ xa (*Telemetry*) trong khi người dùng thật tương tác.

### Độ đo ngoại tuyến (Offline Metrics)

- **Thành phần đã cài đặt:**
  - Mô hình *Sản phẩm nổi bật* tự động tính độ khớp trên tập kiểm tra khi huấn luyện. Tập kiểm tra gồm `81` trong tổng số `405` mẫu; dự đoán của mô hình khớp với nhãn sinh từ quy tắc trên toàn bộ `81` mẫu, đồng thời lưu kèm mức độ đóng góp của từng đặc trưng vào tệp siêu dữ liệu mô hình.
  - Mô hình *Thường mua kèm* tính toán và lưu các chỉ số `Support`, `Confidence` và `Lift` cho từng luật kết hợp.
  - Dịch vụ học máy cung cấp cơ chế kiểm tra trạng thái sẵn sàng của cả `5` mô hình (phát hiện mô hình bị thiếu) và tính toán dấu vân tay dữ liệu để nhận biết khi dữ liệu thay đổi.
- **Phương án mở rộng chuẩn hóa:**
  - Xây dựng tập kiểm thử chuẩn cố định để tự động tính `Precision@K`, `Recall@K`, `NDCG@K` (chất lượng thứ tự xếp hạng) và `Coverage` (độ phủ danh mục, tránh chỉ gợi ý vài sản phẩm bán chạy) cho đủ cả 4 khối gợi ý (*Sản phẩm nổi bật*, *Sản phẩm tương tự*, *Thường mua kèm* và *Gợi ý cho bạn*).
  - Áp dụng kiểm định chéo (*Cross-validation*) tính `Accuracy`, `Macro-F1` và ma trận nhầm lẫn (*Confusion Matrix*) (theo dõi riêng tỷ lệ *False Positive* và *False Negative*) cho bộ phân loại tìm kiếm.

### Độ đo trực tuyến và Phép đo từ xa (Telemetry)

Khung lý thuyết [1] nhấn mạnh việc phối hợp 3 nguồn đo trực tuyến: (1) đo lường từ xa tự động, (2) đánh giá của con người, và (3) phản hồi người dùng. Trên Gear Shop, phản hồi người dùng (điểm sao, nhận xét), hành vi đơn hàng và trạng thái mô hình trên trang quản trị đã hiện hữu; trong khi hệ thống thu thập sự kiện hiển thị/nhấp chuột, đo độ trễ gọi dịch vụ và cảnh báo ngưỡng tự động được thiết kế mở rộng tại **Bảng 3.3**.

**Bảng 3.3.** Hệ thống chỉ số đo lường từ xa và ngưỡng cảnh báo giám sát chất lượng mở rộng

| Nhóm chỉ số | Tên chỉ số | Nguồn thu thập | Ngưỡng mục tiêu | Ngưỡng kích hoạt cảnh báo | Ý nghĩa vận hành |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Tương tác & Chuyển đổi** | **CTR khối gợi ý** (*Click-Through Rate*) | Sự kiện lượt hiển thị và nhấp chuột trên 4 khối gợi ý | `>= 8%` | `< 4%` trong 24 giờ | Đo mức độ hấp dẫn và phù hợp tức thời của sản phẩm được đề xuất. |
| **Tương tác & Chuyển đổi** | **Tỷ lệ thêm giỏ từ gợi ý/tìm kiếm** (*Add-to-Cart Rate*) | Sự kiện thêm giỏ có gắn nguồn khối gợi ý | `>= 3%` | `< 1.5%` trong 48 giờ | Kiểm chứng gợi ý có thực sự thúc đẩy hành vi mua hàng hay không. |
| **Hiệu năng & Độ sẵn sàng** | **Độ trễ gọi dịch vụ học máy (`p95`)** | Đo thời gian chờ gọi từ dịch vụ nghiệp vụ sang dịch vụ học máy | `< 400 ms` | `> 900 ms` (tiệm cận ngưỡng chờ tối đa `1.200 ms`) | Phát hiện sớm tắc nghẽn CPU hoặc không gian tìm kiếm phình to trước khi quá thời gian chờ. |
| **Hiệu năng & Độ sẵn sàng** | **Tỷ lệ dùng phương án dự phòng** | Nhật ký nguồn phản hồi của dịch vụ nghiệp vụ | `< 10%` | `> 25%` trong 15 phút | Cảnh báo dịch vụ học máy gián đoạn, thiếu tệp mô hình hoặc tỷ lệ người dùng mới tăng đột biến. |
| **Chất lượng Tìm kiếm** | **Tỷ lệ từ chối ý định & Tỷ lệ sửa truy vấn** | Nhật ký phân tích tìm kiếm và hành vi gõ lại ngay sau khi tìm | Ngoài phạm vi `< 15%`; sửa lại `< 20%` | Ngoài phạm vi `> 30%` hoặc sửa lại `> 35%` | Là tín hiệu cảnh báo sớm về khả năng từ chối nhầm hoặc thiếu từ khóa mới (để xác định chính xác tỷ lệ *False Negative* cần đối chiếu trên tập truy vấn có ý định hợp lệ). |
| **Phản hồi & Chuyển đổi** | **Điểm đánh giá trung bình, Tỷ lệ bỏ giỏ & Hủy đơn** | Dữ liệu đánh giá, nhận xét, đơn hàng và sự kiện giỏ hàng mở rộng | Đánh giá `>= 4.2/5`; bỏ giỏ `< 45%`; hủy đơn `< 8%` | Đánh giá tụt `< 3.8`, bỏ giỏ `> 65%` hoặc hủy đơn `> 15%` | Phản ánh mức độ hài lòng thực tế sau khi nhận phụ kiện và mức độ phù hợp của gợi ý tại giỏ hàng. |

---

## 3.5. Tổ chức hệ thống, bảo trì và khắc phục lỗi

### Phối hợp các thành phần hệ thống

Theo nguyên tắc tổ chức vận hành [1], xây dựng mô hình học máy và điều phối vận hành chúng là hai hoạt động rất khác nhau, đòi hỏi tư duy khác nhau nhưng đều quyết định thành công. Trong Gear Shop, dịch vụ nghiệp vụ đóng vai trò **thành phần điều phối** giữa người dùng, cơ sở dữ liệu nghiệp vụ (nguồn sự thật về giá, tồn kho, đơn hàng) và dịch vụ học máy (chỉ tính toán và trả danh sách mã sản phẩm kèm điểm số).

Việc tách biệt và phối hợp chặt chẽ này xuất phát từ 6 lý do cần điều phối [1] gắn trực tiếp với thực tiễn cửa hàng:
1. **Mục tiêu thay đổi:** Có thời điểm cửa hàng ưu tiên đẩy mạnh bán chéo phụ kiện (*Thường mua kèm*), có thời điểm cần ưu tiên độ chính xác tìm kiếm hoặc xử lý hàng tồn.
2. **Người dùng thay đổi:** Tỷ lệ khách vãng lai, khách hàng mới qua trang khai báo sở thích và khách hàng có lịch sử xem biến động liên tục.
3. **Vấn đề thay đổi:** Danh mục mở rộng từ chuột, bàn phím sang thiết bị góc làm việc mới với bộ thông số kỹ thuật động theo từng danh mục.
4. **Trí thông minh thay đổi:** 5 mô hình được bộ lập lịch tự động tái huấn luyện định kỳ nên phiên bản tri thức luôn cập nhật.
5. **Chi phí vận hành thay đổi:** Cần giữ hệ thống chạy ổn định trong giới hạn CPU/RAM mà không gọi dịch vụ học máy dư thừa khi dữ liệu đầu vào chưa đủ điều kiện (ví dụ giỏ hàng rỗng).
6. **Nguy cơ lạm dụng hệ thống:** Cần ngăn người dùng hoặc bot xem lặp một sản phẩm để thao túng xếp hạng và gợi ý cá nhân hóa.

Nhờ cơ chế điều phối tập trung tại dịch vụ nghiệp vụ và bộ lập lịch tự động học, hệ thống đạt được 4 lợi ích rõ rệt [1]: (i) đạt mục tiêu đáng tin cậy theo thời gian ngay cả khi dịch vụ học máy tạm ngừng nhờ phương án dự phòng từ cơ sở dữ liệu; (ii) giảm nhẹ sai lầm hiệu quả bằng thời gian chờ tối đa ngắn và lọc sản phẩm đang kinh doanh ở tầng nghiệp vụ; (iii) tăng quy mô với chi phí tối ưu qua tái huấn luyện tự động chỉ khi dấu vân tay dữ liệu thay đổi; và (iv) giảm công sức thủ công khi hệ thống xuống cấp từ từ nhờ giao diện quản trị *Dạy gợi ý* cho phép quản trị viên can thiệp trực tiếp.

### Tích hợp vào môi trường sử dụng

Đối chiếu với 5 yếu tố tích hợp vào môi trường sử dụng [1], Gear Shop đã triển khai phần lớn nền tảng và định hướng hoàn thiện lớp giám sát:

1. **Giám sát tiêu chí thành công dựa trên cảnh báo:** Hiển thị trạng thái 5 mô hình và tiến độ huấn luyện trên trang quản trị tự động học, kết hợp phương án mở rộng bộ cảnh báo tự động theo ngưỡng đo lường từ xa ở Bảng 3.3.
2. **Kiểm tra tương tác người dùng:** Ghi nhận thụ động lượt xem sản phẩm, đơn hàng, điểm đánh giá và nhận xét trong cơ sở dữ liệu; ở giai đoạn mở rộng sẽ thu thập thêm lượt hiển thị, nhấp chuột và tỷ lệ chuyển đổi theo từng khối gợi ý.
3. **Cân bằng trải nghiệm:** Khi thiếu lịch sử xem, hệ thống ưu tiên sở thích đã khai báo. Khi dịch vụ học máy quá thời gian chờ, cách xử lý phụ thuộc vào từng tính năng.
4. **Ghi đè tri thức (*Knowledge Overrides*):** Cho phép quản trị viên điều chỉnh trực tiếp các ngữ cảnh quan trọng thông qua quy tắc ghim hoặc ẩn sản phẩm nổi bật, danh sách cặp mua kèm biên tập tay, bộ mẫu câu tìm kiếm và tập quy tắc biểu thức chính quy.
5. **Tạo tri thức mới:** Bộ lập lịch tự động học kiểm tra định kỳ theo trạng thái bật/tắt và chu kỳ cấu hình (mặc định `12h`, hỗ trợ `6h / 12h / 24h` trên giao diện và `1–168h` ở tầng dịch vụ). Đến kỳ kiểm tra, hệ thống đối chiếu dấu hiệu thay đổi dữ liệu; nếu phát hiện thay đổi, hệ thống đồng bộ dữ liệu sạch, huấn luyện lại các mô hình trên CPU, lưu nguyên vẹn bản mới và nạp nóng vào bộ nhớ phục vụ. Giai đoạn mở rộng sẽ bổ sung thêm nguồn tín hiệu thêm giỏ hàng và mua hàng vào luồng cá nhân hóa.

### Phân tích nguyên nhân lỗi và suy giảm trí thông minh

Trong vận hành thực tế, Hệ thống thông minh có thể gặp 3 loại sai lầm tổng quát [1]: sai lầm do phần cứng/mạng, tự động hóa điều người dùng không muốn (ép kết quả sai khi tìm kiếm ngoài phạm vi), và sai lầm khi xử lý sự cố (để lỗi học máy làm sập toàn bộ trang sản phẩm). Phân tích sâu theo 4 nhóm nguyên nhân gốc rễ [1] trên Gear Shop cho thấy:

1. **Hệ thống ngừng hoạt động (*System Down*):** Xảy ra khi dịch vụ học máy chưa khởi động, nghẽn mạng nội bộ, truy vấn mất thời gian vượt ngưỡng chờ tối đa `1.200 ms`, hoặc dữ liệu đầu vào chứa trường hợp ngoại lệ.
2. **Mô hình ngừng hoạt động (*Model Down*):** Khó phát hiện hơn vì dịch vụ vẫn chạy nhưng tệp mô hình bị thiếu, hư hỏng hoặc không tương thích phiên bản thư viện khi nạp vào bộ nhớ.
3. **Lỗi về vấn đề thông minh (*Intelligence Bugs*):** Dữ liệu huấn luyện chưa khớp thực tế vận hành: cây quyết định *Sản phẩm nổi bật* hiện mới học trên nhãn mô phỏng theo quy tắc và chưa sử dụng số lượng bán; tập *Thường mua kèm* mới có `5` dòng thuộc `4` đơn hàng (`2` luật); tập *Gợi ý cá nhân hóa* mới có `3` người dùng (`0` cụm); hoặc người dùng nhập tiếng lóng, viết tắt mới chưa có trong tập mẫu tìm kiếm.
4. **Suy giảm trí thông minh (*Data / Concept Drift*):** Xuất hiện theo thời gian vì bài toán thương mại điện tử là bài toán mở: cửa hàng ra mắt công nghệ mới (ví dụ *Rapid Trigger*, *8KHz polling*, công tắc từ tính) hoặc thị hiếu mua sắm thay đổi theo mùa giảm giá khiến từ vựng tìm kiếm và cặp mua kèm cũ dần lỗi thời.

### 4 cách giảm thiểu sai lầm và Vòng đời điều phối phục hồi

Để đối phó với 4 nhóm nguyên nhân trên, Gear Shop áp dụng đồng bộ 4 biện pháp giảm thiểu sai lầm [1], được ánh xạ chi tiết tại **Bảng 3.4** và minh họa vòng đời chuyển trạng thái tại **Hình 3.3**.

**Bảng 3.4.** Ánh xạ 4 nguyên nhân gây lỗi với 4 biện pháp giảm thiểu sai lầm trên Gear Shop

| Nguyên nhân gây lỗi [1] | Kịch bản cụ thể trên Gear Shop | Biện pháp giảm thiểu áp dụng | Cơ chế thực thi |
| :--- | :--- | :--- | :--- |
| **1. Hệ thống ngừng hoạt động** | Dịch vụ học máy tắt, sập mạng nội bộ, hoặc thời gian gọi dịch vụ vượt `1.200 ms`. | **Cân bằng trải nghiệm** + **Điều chỉnh thông số quản lý** | Dịch vụ nghiệp vụ ngắt kết nối tại ngưỡng chờ `1.200 ms` và xử lý theo tính năng: dùng danh sách dự phòng từ cơ sở dữ liệu hoặc trả danh sách rỗng để giao diện chuyển sang khối gợi ý thay thế ở trang chi tiết. |
| **2. Mô hình ngừng hoạt động** | Thiếu hoặc hỏng tệp mô hình, lệch phiên bản thư viện khi nạp vào bộ nhớ. | **Điều chỉnh thông số quản lý** + **Cân bằng trải nghiệm** | Lưu nguyên vẹn qua thư mục tạm trước khi thay thế mô hình cũ; kiểm tra sẵn sàng phát hiện thiếu mô hình cho quản trị viên; dịch vụ nghiệp vụ xử lý theo tính năng (dự phòng cơ sở dữ liệu hoặc trả rỗng để giao diện chuyển khối thay thế); ở giai đoạn mở rộng có thể giữ bản mô hình cũ để khôi phục tự động nếu nạp lỗi. |
| **3. Lỗi về vấn đề thông minh** | Dữ liệu thưa (`5` dòng mua kèm, `3` người dùng cá nhân hóa), thiếu dữ liệu bán thật, câu tìm kiếm lạ. | **Đầu tư vào tri thức** + **Ghi đè lỗi** | Dùng sở thích đã khai báo khi thiếu lịch sử xem, dùng phương án đếm cặp đồng xuất hiện cho mua kèm, quản trị viên bổ sung cặp mua kèm và mẫu câu tại giao diện *Dạy gợi ý*; ở giai đoạn mở rộng sẽ bổ sung tín hiệu giỏ hàng/mua hàng và tăng mẫu huấn luyện. |
| **4. Suy giảm trí thông minh (Drift)** | Xuất hiện công nghệ hoặc từ khóa mới (*Rapid Trigger*, *8KHz*) hoặc đổi mùa mua sắm. | **Đầu tư vào tri thức** + **Điều chỉnh thông số** + **Ghi đè lỗi** | Bộ lập lịch tự động học lại theo chu kỳ khi phát hiện dữ liệu thay đổi; quản trị viên cập nhật quy tắc và mẫu mới; phương án mở rộng sẽ kích hoạt tái huấn luyện sớm khi chỉ số đo lường từ xa vượt ngưỡng cảnh báo suy giảm. |

```mermaid
flowchart TD
    REQ["Yêu cầu từ Người dùng / Cửa hàng<br/>(Tìm kiếm, Nổi bật, Tương tự, Mua kèm, Cho bạn)"]
    BUS["Dịch vụ nghiệp vụ (Thành phần điều phối)<br/>Gọi dịch vụ học máy với thời gian chờ tối đa 1.200 ms"]
    CALL["Gọi mô hình của tính năng tương ứng<br/>(1 trong 5 bộ dự đoán chuyên biệt)"]

    REQ --> BUS --> CALL
    CALL -->|"Phản hồi hợp lệ trong 1.200 ms"| RES_CHECK{"Kiểm tra ngữ cảnh kết quả<br/>(đủ lịch sử / có luật / đúng ý định)"}

    CALL -->|"1. Hệ thống ngừng hoạt động<br/>(Quá 1.200 ms, tắt dịch vụ, lỗi mạng)"| FB_SYS["Xử lý theo tính năng tại dịch vụ nghiệp vụ:<br/>dùng phương án dự phòng hoặc trả danh sách rỗng<br/>để giao diện xử lý"]
    CALL -->|"2. Mô hình ngừng hoạt động<br/>(Thiếu hoặc hỏng tệp mô hình, lỗi nạp)"| FB_MOD["Ghi nhận lỗi nạp & xử lý theo tính năng:<br/>dùng phương án dự phòng hoặc trả danh sách rỗng<br/>để giao diện xử lý"]

    RES_CHECK -->|"Đủ dữ liệu & phù hợp"| OK["Trả kết quả từ dịch vụ học máy<br/>kèm ghi đè luật cứng / danh sách ghim"]
    RES_CHECK -->|"3. Lỗi vấn đề thông minh<br/>(Thiếu lịch sử, chưa có luật, từ chối ý định)"| FB_INT["Chuyển sang sở thích đã khai báo,<br/>dò từ khóa danh mục hoặc phương án dự phòng"]

    subgraph OPS["Nhánh vận hành, giám sát và bảo trì độc lập (4. Suy giảm trí thông minh)"]
        direction LR
        READY["Kiểm tra trạng thái sẵn sàng<br/>Phát hiện thiếu mô hình cho quản trị viên"]
        TEL["Đo lường từ xa & Cảnh báo<br/>Theo dõi độ trễ gọi học máy, tỷ lệ dự phòng,<br/>CTR, Add-to-Cart, tỷ lệ bỏ giỏ"]
        SCHED["Bộ lập lịch định kỳ & Quản trị viên<br/>Huấn luyện lại khi dữ liệu thay đổi<br/>hoặc quản trị viên kích hoạt thủ công"]
        RETRAIN["Đồng bộ dữ liệu -> Huấn luyện lại<br/>-> Nạp nóng mô hình mới"]
    end

    OK --> TEL
    FB_SYS & FB_MOD & FB_INT --> TEL
    READY -. "Báo trạng thái lên trang quản trị" .-> SCHED
    TEL -. "Phát hiện suy giảm" .-> SCHED
    SCHED --> RETRAIN
```

*Hình 3.3. Vòng đời điều phối, phát hiện 4 nhóm sự cố và chuyển trạng thái phục hồi/dự phòng của Gear Shop.*

---

*Kết thúc Chương 3: Thiết kế trải nghiệm thông minh, quy trình dữ liệu, 5 mô hình học máy, hệ thống độ đo và cơ chế điều phối khắc phục lỗi của Gear Shop đã được trình bày đầy đủ. Chương 4 tiếp theo sẽ trình bày kế hoạch kiểm thử, kết quả thử nghiệm thực chứng (PoC), phân tích các đánh đổi kỹ thuật (Tradeoffs) và các vấn đề đạo đức, bảo mật hệ thống.*
