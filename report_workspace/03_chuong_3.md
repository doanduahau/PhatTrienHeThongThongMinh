# CHƯƠNG 3: THIẾT KẾ CHO SỰ THÔNG MINH VÀ TỔ CHỨC VẬN HÀNH

Chương 3 trình bày cách Gear Shop thu thập dữ liệu, xây dựng mô hình và đưa kết quả học máy vào trải nghiệm mua sắm. Chương cũng mô tả cách đánh giá chất lượng, xử lý sự cố và các phương án mở rộng ở giai đoạn tiếp theo.

---

## 3.1. Thiết kế trải nghiệm thông minh

Trải nghiệm thông minh có bốn vai trò gồm thể hiện kết quả dự đoán, hỗ trợ mục tiêu hệ thống, giảm tác động của sai sót và tạo dữ liệu cải thiện hệ thống [1]. Gear Shop áp dụng bốn vai trò này vào quá trình tìm kiếm, nhận gợi ý và mua sản phẩm.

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
| **Dịch vụ học máy lỗi hoặc quá thời gian chờ** | Dịch vụ nghiệp vụ xử lý theo từng tính năng khi mất kết nối hoặc hết thời gian chờ mặc định 1.200 ms | Tìm kiếm chuyển sang dò theo từ khóa. Các khối gợi ý có thể dùng danh sách dự phòng hoặc hiển thị khối thay thế ở trang chi tiết. | Khách có thể sửa từ khóa hoặc lọc thủ công. Quản trị viên kiểm tra trạng thái dịch vụ. |

### Tạo dữ liệu để phát triển hệ thống

Dữ liệu tương tác dùng để cải thiện hệ thống cần phản ánh ba khía cạnh gồm ngữ cảnh, hành động và kết quả [1].

1. **Ngữ cảnh tương tác:** Trang chi tiết sản phẩm đang xem (mã sản phẩm, danh mục), câu truy vấn tiếng Việt người dùng nhập, trạng thái giỏ hàng hiện tại và hồ sơ sở thích người dùng.
2. **Hành động của người dùng:** Nhấp xem sản phẩm, thêm vào giỏ hàng, đặt hàng, chấm điểm sao và viết nhận xét.
3. **Kết quả:** Nguyên mẫu lưu trạng thái đơn hàng và loại đơn hủy khi đồng bộ dữ liệu mua kèm. Trong đợt dùng thử, nhóm dự kiến ghi nhận lượt hiển thị và lượt nhấp gợi ý, cùng các lần khách phải sửa truy vấn hoặc đặt lại bộ lọc.

**Hình 3.1** minh họa hai cách dùng dữ liệu tương tác. Lượt xem, đơn hàng và điểm sao đã lưu được đồng bộ theo bài toán để huấn luyện lại. Kết quả mô hình quay trở lại giao diện để phục vụ lượt tương tác tiếp theo. Các tín hiệu dự kiến thu trong đợt dùng thử phục vụ đánh giá ở mục 3.4. Nét đứt biểu thị phần dự kiến.

```mermaid
%%{init: {"theme": "default", "themeVariables": {"fontSize": "18px"}, "flowchart": {"wrappingWidth": 320}}}%%
flowchart LR
    EXP["<b>Bốn vai trò của trải nghiệm thông minh</b><br/>1. Hiển thị kết quả và điều kiện đã hiểu<br/>2. Hỗ trợ tìm đúng sản phẩm và mua kèm<br/>3. Cho phép sửa truy vấn hoặc dùng dự phòng<br/>4. Ghi nhận dữ liệu để cải thiện hệ thống"]
    DATA["<b>Ba khía cạnh của dữ liệu tương tác</b><br/>Ngữ cảnh: sản phẩm, truy vấn, giỏ hàng, sở thích<br/>Hành động: xem, thêm giỏ, đặt hàng, đánh giá<br/>Kết quả: trạng thái đơn, phản hồi dùng thử"]
    TRAIN["<b>Huấn luyện lại</b><br/>Lượt xem, đơn hàng và điểm sao đã lưu<br/>Kết quả mô hình trở lại giao diện"]
    EVAL["<b>Đánh giá khi dùng thử</b><br/>Lượt hiển thị, lượt nhấp và lần sửa truy vấn"]

    EXP --> DATA
    DATA -->|Đã lưu| TRAIN
    DATA -.->|Dự kiến| EVAL
```

*Hình 3.1. Vai trò của trải nghiệm thông minh và cách Gear Shop dùng dữ liệu tương tác.*

---

## 3.2. Chiến lược thu thập và chuẩn hóa dữ liệu

Thiết kế dữ liệu của Gear Shop kết hợp dữ liệu khởi động với dữ liệu phát sinh trong quá trình sử dụng [1]. Dữ liệu được kiểm tra và chuẩn hóa trước khi huấn luyện để hạn chế ảnh hưởng của mẫu không phù hợp.

### Dữ liệu khởi động (Bootstrap)

Bộ dữ liệu khởi động của đề tài gồm **936 sản phẩm thuộc 9 danh mục** và **736 câu tiếng Việt đã gán nhãn** cho bài toán phân loại ý định. Bảng 4.1 trình bày riêng kết quả trên các tập mẫu đã dùng trong thử nghiệm nguyên mẫu.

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
   - *Kiểm tra hai lớp nhãn:* Với *Sản phẩm nổi bật*, nếu dữ liệu từ cơ sở dữ liệu chỉ tạo được một lớp nhãn, hệ thống lấy lại tập mẫu đã lưu và tính lại nhãn theo quy tắc biên tập hiện hành. Bước huấn luyện báo lỗi nếu tập sau khi gán nhãn vẫn thiếu một trong hai lớp.

Khi có thêm đơn đã giao, nhóm cần đánh giá lại mức đóng góp của số lượng bán vào xếp hạng nổi bật. Với sản phẩm tương tự, báo cáo kết quả và số mẫu riêng theo từng danh mục để phát hiện chênh lệch chất lượng.

Trong **Hình 3.2**, lượt xem đi vào tập huấn luyện cá nhân hóa, còn sở thích khai báo được dùng trực tiếp khi khách chưa có lịch sử xem. Nét đứt biểu thị dữ liệu và hoạt động đánh giá dự kiến. Việc dùng các tín hiệu này để huấn luyện sẽ cần xác định cách gán nhãn và mô hình sử dụng chúng.

```mermaid
%%{init: {"theme": "default", "themeVariables": {"fontSize": "18px"}, "flowchart": {"wrappingWidth": 270}}}%%
flowchart TB
    BOOT["Dữ liệu khởi động của đề tài<br/>936 sản phẩm thuộc 9 danh mục<br/>736 câu tiếng Việt đã gán nhãn"]
    USAGE["Dữ liệu sử dụng<br/>Lượt xem, đơn hàng và điểm sao"]
    ADMIN["Mẫu biên tập<br/>Cặp mua kèm, quy tắc nổi bật<br/>và câu mẫu tìm kiếm"]
    CLEAN["Đồng bộ theo mô hình<br/>Giữ sản phẩm đang bán, loại đơn hủy khi lấy dữ liệu mua kèm<br/>Giới hạn trọng số lượt xem, kiểm tra hai lớp nhãn nổi bật"]
    TRAIN["Huấn luyện trên CPU<br/>Lưu mô hình và thông tin phiên bản"]
    PREF["Sở thích khai báo<br/>Danh mục, ngân sách, thuộc tính"]
    SUGGEST["Gợi ý theo sở thích<br/>Khi thiếu lịch sử xem"]
    TRIAL["Dùng thử dự kiến<br/>Hiển thị, nhấp, thêm giỏ, sửa truy vấn"]
    METRICS["Tính chỉ số dùng thử<br/>và rà soát lỗi"]

    BOOT --> CLEAN
    USAGE --> CLEAN
    ADMIN --> CLEAN
    CLEAN --> TRAIN
    PREF --> SUGGEST
    TRIAL -.-> METRICS
```

*Hình 3.2. Luồng dữ liệu cho huấn luyện, gợi ý theo sở thích và đánh giá dự kiến.*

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

Theo quy tắc hiện tại của bộ phân tích, câu “chuột không dây dưới một triệu” cung cấp hai điều kiện nhận diện được gồm danh mục chuột và kết nối không dây. Cụm giá viết bằng chữ chưa khớp mẫu trích xuất số tiền. Với câu “chuột không dây dưới 1 triệu”, quy tắc nhận thêm giới hạn 1.000.000 đồng. Ví dụ minh họa bước trích xuất ràng buộc.

### Kỹ thuật hỗ trợ và phương án dự phòng

- **Xếp hạng sản phẩm nổi bật.** Quản trị viên có thể điều chỉnh ngưỡng và ghim hoặc ẩn sản phẩm. Khi mô hình thiếu kết quả, dịch vụ nghiệp vụ có thể xếp theo điểm sao.
- **Gợi ý sản phẩm tương tự.** Khi mô hình thiếu kết quả, dịch vụ nghiệp vụ lấy sản phẩm đang bán cùng danh mục hoặc cùng hãng và ưu tiên điểm sao cao.
- **Gợi ý mua kèm.** Hệ thống giữ các luật có độ hỗ trợ từ 1%, độ tin cậy từ 10% và độ nâng từ 1,0. Cách đếm cặp đồng xuất hiện là phương án dự phòng trong bước khai phá tập phổ biến. Khi tra cứu thiếu luật phù hợp, dịch vụ nghiệp vụ có danh sách dự phòng cho giỏ hàng, còn trang chi tiết có thể hiển thị khối gợi ý thay thế.
- **Cá nhân hóa.** Hệ thống cộng tối đa 0,35 vào điểm Cosine, theo tỷ lệ giữa trọng số danh mục của sản phẩm và trọng số danh mục cao nhất trong hồ sơ xem. Sản phẩm thuộc danh sách phổ biến của cụm khách hàng được cộng thêm 0,05 khi có thông tin cụm. Khi chưa có lịch sử xem, hệ thống ưu tiên sở thích đã khai báo, sau đó dùng gợi ý theo điểm sao.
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

Nhóm dự kiến đo phương án đang phục vụ và phương án dự phòng để lập mốc so sánh, rồi dùng kết quả cùng mức độ ảnh hưởng của lỗi để chốt ngưỡng trước khi đánh giá mô hình ứng viên. Khi đánh giá ứng viên, dùng cùng tác vụ và cùng tập đánh giá độc lập với huấn luyện. Chỉ đề xuất đưa ứng viên vào phục vụ khi đạt ngưỡng chất lượng và độ trễ đã thống nhất, đồng thời không làm tăng các lỗi có ảnh hưởng lớn như bỏ sót truy vấn hợp lệ, lọc sai giá hoặc gợi ý phụ kiện không tương thích. Nếu ứng viên không đạt, tiếp tục dùng phương án đang phục vụ và rà soát các trường hợp lỗi. Đây là quy trình đánh giá dự kiến. Thời gian chờ mặc định 1.200 ms áp dụng cho lời gọi học máy. Độ trễ đến khi người dùng thấy kết quả được đo riêng.

---

## 3.4. Xác định độ đo và giám sát tiêu chí thành công

Đánh giá chất lượng hệ thống gồm đo lường ngoại tuyến trước khi đưa mô hình vào sử dụng và đo lường trực tuyến khi người dùng tương tác với hệ thống [1].

### Độ đo ngoại tuyến (Offline Metrics)

- **Kết quả PoC.** Cây quyết định khớp với nhãn biên tập trên cả 81 mẫu giữ lại. Đây là phép đo mức độ tái hiện quy tắc gán nhãn. Độ hỗ trợ, độ tin cậy và độ nâng được dùng để xét từng luật mua kèm.
- **Kế hoạch đánh giá.** Với tìm kiếm, đo Macro-F1 cho nhãn ý định, đọc ma trận nhầm lẫn và đối chiếu các ràng buộc trích xuất với ràng buộc đã gán nhãn. Với gợi ý, dự kiến dùng Precision@5 để tính tỷ lệ gợi ý phù hợp trong năm vị trí đầu, tính vị trí thiếu là chưa có gợi ý phù hợp. Nhãn của *Nổi bật* dựa trên đánh giá độc lập về mức độ phù hợp để giới thiệu. Nhãn của *Tương tự* dựa trên danh mục và thông số cần thay thế. Nhãn của *Mua kèm* xét tính tương thích và ích lợi với sản phẩm đang xem hoặc giỏ hiện tại. Nhãn của *Cá nhân hóa* dựa trên nhu cầu do người dùng xác nhận trong tác vụ. Mục 4.1 trình bày cách đánh giá từng nhóm lỗi.

### Độ đo khi dùng thử

Nhóm dự kiến quan sát người dùng tìm chuột theo ngân sách, xem sản phẩm thay thế và thêm phụ kiện mua kèm vào giỏ. Khi người dùng phải sửa truy vấn hoặc bỏ qua gợi ý, nhóm có thể hỏi lý do để xác định điểm cần cải thiện [1].

**Bảng 3.3. Chỉ số sử dụng trong đợt dùng thử**

| Chỉ số | Cách đo |
| --- | --- |
| Tỷ lệ tìm được sản phẩm | Số tác vụ tìm được ít nhất một sản phẩm thỏa điều kiện, chia cho tổng số tác vụ tìm kiếm. |
| Tỷ lệ nhấp gợi ý | Số lượt hiển thị khối gợi ý dẫn tới ít nhất một lượt nhấp, chia cho tổng số lượt hiển thị khối. |
| Tỷ lệ thêm vào giỏ sau khi nhấp gợi ý | Số lượt nhấp dẫn đến việc thêm chính sản phẩm đó vào giỏ trong cùng phiên, chia cho tổng số lượt nhấp vào sản phẩm gợi ý. |
| Tỷ lệ sửa truy vấn hoặc bộ lọc | Số tác vụ tìm kiếm phải đổi truy vấn hoặc đặt lại bộ lọc sau khi xem kết quả đầu tiên, chia cho tổng số tác vụ tìm kiếm. |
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

1. **Theo dõi trạng thái dịch vụ và mô hình.** Trang quản trị hiển thị trạng thái kết nối và tiến độ huấn luyện. Phép kiểm tra sẵn sàng của dịch vụ học máy phát hiện tệp mô hình còn thiếu. Kết quả từng lần huấn luyện ghi lỗi nếu nạp mô hình mới thất bại.
2. **Kiểm tra tương tác người dùng.** Hệ thống lưu lượt xem, đơn hàng, điểm sao và nhận xét. Đợt dùng thử dự kiến ghi thêm lượt hiển thị, nhấp và thêm giỏ theo Bảng 3.3.
3. **Cân bằng trải nghiệm:** Khi thiếu lịch sử xem, hệ thống ưu tiên sở thích đã khai báo. Khi dịch vụ học máy quá thời gian chờ, cách xử lý phụ thuộc vào từng tính năng.
4. **Điều chỉnh tri thức.** Qua giao diện quản trị, quản trị viên có thể ghim hoặc ẩn sản phẩm nổi bật, bổ sung cặp mua kèm và thêm câu tìm kiếm mẫu. Nhóm phát triển cập nhật quy tắc Regex khi cần hỗ trợ cách diễn đạt mới.
5. **Tạo tri thức mới.** Khi bật tự động học, quản trị viên có thể chọn chu kỳ 6, 12 hoặc 24 giờ. Chu kỳ mặc định là 12 giờ. Khi đến kỳ, bộ lập lịch đối chiếu dấu vân tay từ một số thống kê dữ liệu và mẫu biên tập để quyết định có kích hoạt huấn luyện hay không. Quản trị viên cũng có thể chạy thủ công. Mô hình mới được đưa vào phục vụ sau khi huấn luyện và nạp thành công. Nếu nạp lỗi, mô hình cũ còn trong bộ nhớ có thể tiếp tục phục vụ. Khi tính năng không có mô hình dùng được, hệ thống xử lý theo phương án dự phòng tương ứng.

Để theo dõi chất lượng, nhóm dự kiến rà Bảng 3.3 và tỷ lệ dùng phương án dự phòng theo từng tính năng sau mỗi đợt dùng thử. Khi một chỉ số suy giảm so với mốc so sánh, nhóm sẽ kiểm tra các truy vấn hoặc nhóm sản phẩm có nhiều lỗi, điều chỉnh dữ liệu hay quy tắc rồi đánh giá lại. Phát hiện suy giảm tự động và chặn phát hành theo tiêu chí chất lượng thuộc phương án mở rộng.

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
| **1. Hệ thống ngừng hoạt động** | Dịch vụ học máy tắt, mất kết nối hoặc quá thời gian chờ. | **Cân bằng trải nghiệm** + **Điều chỉnh thông số quản lý** | Dịch vụ nghiệp vụ hủy lời gọi khi hết thời gian chờ, mặc định là 1.200 ms. Tìm kiếm chuyển sang dò từ khóa. Gợi ý dùng danh sách dự phòng hoặc trả rỗng để giao diện xử lý. |
| **2. Mô hình ngừng hoạt động** | Một mô hình bị thiếu hoặc không nạp được. | **Điều chỉnh thông số quản lý** + **Cân bằng trải nghiệm** | Kiểm tra tệp mô hình và kết quả nạp. Dùng mô hình cũ nếu còn trong bộ nhớ hoặc xử lý dự phòng theo tính năng khi cần. Quay về phiên bản trước theo tiêu chí chất lượng thuộc phương án mở rộng. |
| **3. Lỗi về vấn đề thông minh** | Dữ liệu thưa (`5` dòng mua kèm, `3` người dùng cá nhân hóa), thiếu dữ liệu bán thật, câu tìm kiếm lạ. | **Đầu tư vào tri thức** + **Ghi đè lỗi** | Dùng sở thích đã khai báo khi thiếu lịch sử xem, dùng phương án đếm cặp đồng xuất hiện cho mua kèm, quản trị viên bổ sung cặp mua kèm và mẫu câu tại giao diện *Dạy gợi ý*; ở giai đoạn mở rộng sẽ bổ sung tín hiệu giỏ hàng/mua hàng và tăng mẫu huấn luyện. |
| **4. Suy giảm trí thông minh (Drift)** | Xuất hiện công nghệ hoặc từ khóa mới (*Rapid Trigger*, *8KHz*) hoặc đổi mùa mua sắm. | **Đầu tư vào tri thức** + **Điều chỉnh thông số** + **Ghi đè lỗi** | Nhóm dự kiến theo dõi chỉ số dùng thử để xác định nhóm lỗi cần xử lý. Quản trị viên có thể bổ sung mẫu và kích hoạt huấn luyện lại. Bộ lập lịch hiện dựa trên chu kỳ và dấu vân tay dữ liệu. |

```mermaid
%%{init: {"theme": "default", "themeVariables": {"fontSize": "18px"}, "flowchart": {"wrappingWidth": 250}}}%%
flowchart LR
    subgraph REQUEST["Phục vụ yêu cầu"]
        direction TB
        REQ["Dịch vụ nghiệp vụ nhận yêu cầu"]
        SKIP{"Giỏ trống hoặc thiếu lượt xem<br/>để cá nhân hóa?"}
        CALL["Gọi dịch vụ học máy<br/>Chờ tối đa 1.200 ms theo mặc định"]
        RESP{"Phản hồi có thể<br/>dùng cho tác vụ?"}
        OK["Lọc danh mục hoặc hiển thị gợi ý"]
        FALLBACK["Xử lý theo tính năng<br/>Dò từ khóa, dùng sở thích,<br/>trả danh sách dự phòng hoặc trả rỗng"]

        REQ --> SKIP
        SKIP -->|Có| FALLBACK
        SKIP -->|Không| CALL
        CALL -->|Có phản hồi| RESP
        CALL -->|Lỗi dịch vụ, mô hình hoặc hết thời gian| FALLBACK
        RESP -->|Có| OK
        RESP -->|Không| FALLBACK
    end

    subgraph OPS["Huấn luyện và khôi phục"]
        direction TB
        START["Chạy thủ công hoặc tự động<br/>khi đến kỳ và dấu vân tay thay đổi"]
        TRAIN["Đồng bộ và huấn luyện"]
        LOAD{"Huấn luyện và<br/>nạp thành công?"}
        ACTIVE["Mô hình mới phục vụ"]
        KEEP["Ghi lỗi<br/>Dùng mô hình cũ nếu còn trong bộ nhớ<br/>hoặc dùng dự phòng"]
        STATUS["Hiển thị kết quả huấn luyện<br/>trên trang quản trị"]

        START --> TRAIN --> LOAD
        LOAD -->|Có| ACTIVE
        LOAD -->|Không| KEEP
        ACTIVE --> STATUS
        KEEP --> STATUS
    end

    REQUEST ~~~ OPS
```

*Hình 3.3. Xử lý yêu cầu, huấn luyện lại và phục hồi khi gặp lỗi.*
