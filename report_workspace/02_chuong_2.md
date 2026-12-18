# CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

Chương này trình bày yêu cầu và thiết kế của phiên bản Gear Shop mà nhóm hướng tới. Tiến độ giữa kỳ được nêu ở mục 1.1 và kết quả kiểm thử ở mục 4.1. Chương 3 tiếp tục phân tích thiết kế trải nghiệm thông minh, mô hình và quy trình vận hành tri thức.

## 2.1. Xác định mục tiêu hệ thống

Gear Shop hướng đến người mua phụ kiện máy tính cần chọn sản phẩm theo ngân sách, thông số và mục đích sử dụng. Chẳng hạn, với câu “chuột không dây dưới 1 triệu”, hệ thống cần xác định ba điều kiện gồm danh mục chuột, kết nối không dây và giá tối đa. Người mua có thể xem các điều kiện đã nhận diện để sửa truy vấn, sau đó đối chiếu thông số và tình trạng hàng trước khi mua.

Hệ thống hỗ trợ người mua ở ba thời điểm. Khi duyệt cửa hàng, khách có thể xem sản phẩm nổi bật hoặc gợi ý theo sở thích. Khi xem chi tiết, khách có thể so sánh sản phẩm tương tự. Khi cân nhắc mua, khách có thể xem phụ kiện thường mua kèm với sản phẩm đang xem hoặc với các món đã chọn trong giỏ. Quy trình mua hàng gồm kiểm tra giỏ, chọn giao nhận và thanh toán, rồi theo dõi đơn hàng.

Với quản trị viên, mục tiêu là duy trì danh mục và cập nhật dữ liệu phục vụ tìm kiếm, gợi ý khi có sản phẩm hoặc cách diễn đạt mới. Quản trị viên có thể bổ sung mẫu, điều chỉnh quy tắc và theo dõi trạng thái cập nhật qua màn hình quản trị.

Mỗi mục tiêu gắn với một kết quả có thể kiểm tra [1]. Bảng 2.1 nêu cách nhóm dự kiến kiểm chứng các mục tiêu trên.

**Bảng 2.1. Mục tiêu của Gear Shop và cách kiểm chứng**

| Mục tiêu | Kết quả mong muốn | Cách kiểm chứng |
| --- | --- | --- |
| Tìm đúng thiết bị | Kết quả đáp ứng các điều kiện về giá và thông số trong yêu cầu của khách. | Dùng một nhóm truy vấn có điều kiện đã biết. So sánh điều kiện hệ thống nhận diện và sản phẩm trả về với đáp án. |
| Hỗ trợ chọn sản phẩm và phụ kiện | Khách có thể xem lựa chọn tương tự, nhận gợi ý theo sở thích và phát hiện sản phẩm thường mua kèm. | Dùng tình huống có và thiếu lịch sử xem. Kiểm tra mức độ phù hợp của gợi ý và kiểm tra khối mua kèm theo giỏ có loại các món đã chọn. |
| Hoàn tất mua hàng | Khách thấy tổng tiền, trạng thái thanh toán và tiến độ giao hàng của đơn đã đặt. | Kiểm tra từng phương thức thanh toán theo thiết kế. Đối chiếu giá, phí giao hàng, tồn kho và trạng thái đơn. |
| Duy trì mua sắm khi dịch vụ học máy gián đoạn | Khách tiếp tục duyệt danh mục, tìm theo tên hoặc thương hiệu và đặt hàng. | Mô phỏng dịch vụ học máy hết thời gian chờ. Kiểm tra kết quả dự phòng và khả năng đặt hàng. |
| Cho phép quản trị viên cập nhật dữ liệu | Quản trị viên có thể thêm mẫu, sửa quy tắc, yêu cầu cập nhật và xem kết quả. | Thực hiện các thao tác trên với tài khoản quản trị và kiểm tra thông báo sau mỗi thao tác. |

## 2.2. Đặc tả yêu cầu hệ thống

Yêu cầu dưới đây mô tả phiên bản Gear Shop mà nhóm hướng tới. Khách vãng lai có thể duyệt và tìm kiếm sản phẩm. Khách đăng nhập có thể thực hiện các thao tác gắn với tài khoản như lưu sở thích, đặt hàng và đánh giá. Quản trị viên quản lý dữ liệu cửa hàng và điều chỉnh cách hệ thống tìm kiếm, gợi ý.

**Yêu cầu chức năng**

| Mã | Nhóm | Yêu cầu và phản hồi của hệ thống |
| --- | --- | --- |
| FR-01 | Tài khoản | Người dùng có thể đăng ký, xác thực email, đăng nhập, cập nhật hồ sơ, đổi hoặc đặt lại mật khẩu. Hệ thống kiểm tra quyền và trạng thái tài khoản khi người dùng thực hiện thao tác cần đăng nhập. |
| FR-02 | Sở thích | Khách đăng nhập có thể lưu danh mục quan tâm, khoảng ngân sách và thuộc tính mong muốn. Hệ thống dùng các tiêu chí này để lọc sản phẩm hoặc tạo gợi ý khi chưa có đủ lịch sử xem. |
| FR-03 | Danh mục và thông số | Khách có thể duyệt theo danh mục, lọc theo thương hiệu và thông số, xem giá và tình trạng hàng. Quản trị viên có thể định nghĩa các thông số riêng cho từng danh mục. |
| FR-04 | Giỏ hàng | Khách có thể thêm, bỏ hoặc đổi số lượng sản phẩm. Hệ thống cập nhật tổng tiền hàng và đồng bộ các món đã chọn khi khách đăng nhập. |
| FR-05 | Đặt hàng và thanh toán | Khách đăng nhập cung cấp thông tin giao nhận, chọn vận chuyển và thanh toán bằng COD, MoMo hoặc chuyển khoản qua VietQR. Sau khi kiểm tra giỏ và tồn kho, hệ thống lưu đơn giá, phí vận chuyển và tổng tiền của đơn. Trạng thái thanh toán được theo dõi riêng với tiến độ giao hàng. |
| FR-06 | Theo dõi và hủy đơn | Khách có thể theo dõi đơn qua các trạng thái chờ xác nhận, đã xác nhận, đang giao và đã giao. Khách được hủy đơn của mình khi đơn chờ xác nhận. Quản trị viên có thể hủy đơn chờ xác nhận hoặc đã xác nhận. Khi hủy thành công, hệ thống hoàn tồn kho. |
| FR-07 | Chấm sao và nhận xét | Khách có đơn đã giao chứa sản phẩm được chấm từ 1 đến 5 sao hoặc gửi nhận xét kèm điểm. Mỗi khách có tối đa một điểm sao và một nhận xét cho mỗi sản phẩm. Hệ thống cập nhật điểm tổng hợp khi điểm thay đổi. |
| FR-08 | Ghi nhận lượt xem | Hệ thống ghi nhận lượt xem chi tiết của khách đã đăng nhập, gộp theo từng cặp khách và sản phẩm. Lịch sử lưu tối đa 100 sản phẩm đã xem gần nhất trong 30 ngày. |
| FR-09 | Tìm kiếm tiếng Việt | Khách có thể tìm theo từ khóa hoặc nhập câu tiếng Việt. Hệ thống nhận diện ý định và điều kiện như danh mục, giá, kết nối, rồi lọc sản phẩm đang bán. Giao diện hiển thị các điều kiện đã nhận diện. Khi cần tìm dự phòng, hệ thống thử theo tên hoặc thương hiệu và báo khi không tìm thấy sản phẩm phù hợp. |
| FR-10 | Gợi ý tương tự và thường mua kèm | Trang chi tiết hiển thị sản phẩm tương tự và phụ kiện thường mua kèm khi có kết quả phù hợp. Với khách đã đăng nhập, trang giỏ hiển thị gợi ý dựa trên các món đã chọn và loại các món hiện có trong giỏ. |
| FR-11 | Nổi bật và cá nhân hóa | Trang chủ hiển thị sản phẩm nổi bật. Với khách đăng nhập, hệ thống ưu tiên gợi ý theo lịch sử xem. Khi thiếu lịch sử, hệ thống dùng sở thích đã khai báo nếu có, sau đó dùng danh sách dự phòng. |
| FR-12 | Quản trị | Quản trị viên quản lý hàng hóa, danh mục, thương hiệu, đơn hàng, khách hàng, nhận xét và vận chuyển. Trong phân hệ gợi ý, quản trị viên có thể bổ sung mẫu mua kèm hoặc câu tìm kiếm, sửa quy tắc nổi bật, đặt chu kỳ học lại và xem trạng thái cập nhật. |

**Yêu cầu phi chức năng**

- **NFR-01 · Tính sẵn sàng.** Dịch vụ nghiệp vụ chờ dịch vụ học máy tối đa 1.200 ms theo cấu hình mặc định. Khi hết thời gian chờ hoặc thiếu kết quả, từng luồng có cách xử lý phù hợp như tìm theo từ khóa, dùng danh sách dự phòng hoặc ẩn khối gợi ý. Độ trễ từ lúc khách thao tác đến khi thấy kết quả được đo riêng.
- **NFR-02 · Xác thực và phân quyền.** Hệ thống bảo vệ thông tin đăng nhập và kiểm tra quyền khi truy cập chức năng quản trị. Dịch vụ học máy chỉ cần quyền đọc dữ liệu nghiệp vụ phục vụ huấn luyện.
- **NFR-03 · Toàn vẹn đơn hàng và dữ liệu.** Khi đặt hoặc hủy đơn, trạng thái đơn và tồn kho được cập nhật nhất quán. Đơn giữ giá tại thời điểm khách đặt. Nhiều lượt chấm sao đồng thời vẫn phải cho điểm tổng hợp chính xác.
- **NFR-04 · Khả năng sử dụng.** Người mua có thể xem lại điều kiện đã lọc, sửa truy vấn hoặc quay về bộ lọc danh mục. Quản trị viên thao tác qua biểu mẫu và thấy trạng thái sau khi lưu hoặc yêu cầu cập nhật.

**Ràng buộc vận hành**

Bảng 2.2 áp dụng các ràng buộc vận hành trong tài liệu [1] vào thiết kế Gear Shop.

**Bảng 2.2. Ràng buộc vận hành của Gear Shop**

| Ràng buộc | Cách xử lý trong thiết kế |
| --- | --- |
| Tài nguyên xử lý và bộ nhớ | Chọn mô hình chạy trên CPU. Đo độ trễ và bộ nhớ khi hệ thống vừa phục vụ khách vừa huấn luyện lại. |
| Lưu trữ và cập nhật mô hình | Lưu riêng từng mô hình cùng phiên bản để cập nhật theo từng tính năng. |
| Dữ liệu đầu vào khi phục vụ | Dùng câu truy vấn, sản phẩm đang xem, các món trong giỏ hoặc lịch sử xem tùy tác vụ. Khi thiếu dữ liệu, chuyển sang cách xử lý tương ứng của từng tính năng. |
| Chi phí vận hành | Dùng cơ sở dữ liệu nghiệp vụ làm nguồn dữ liệu, chuẩn hóa tập huấn luyện theo từng bài toán và huấn luyện trên CPU. |
| Khả năng tiếp quản | Cho phép quản trị viên bổ sung mẫu, sửa quy tắc và xem trạng thái qua giao diện. |
| Thời gian cập nhật mô hình | Chạy huấn luyện ở nền theo lịch khi dữ liệu thay đổi hoặc khi quản trị viên yêu cầu. |
| Chất lượng theo tác vụ | Kiểm tra độ khớp điều kiện cho tìm kiếm, mức độ phù hợp cho gợi ý và khả năng xử lý khi kết quả thiếu hoặc sai. |

## 2.3. Phân tích chức năng và luồng nghiệp vụ

**Tác nhân và ca sử dụng**

Hình 2.1 mô tả ba nhóm người dùng. Khách vãng lai có thể duyệt, tìm kiếm và xem gợi ý công khai. Khách đăng nhập có thêm các thao tác gắn với tài khoản như lưu sở thích, đồng bộ giỏ, đặt hàng và đánh giá. Quản trị viên vận hành cửa hàng và quản lý dữ liệu tìm kiếm, gợi ý. Dịch vụ học máy hỗ trợ xử lý ở phía hệ thống.

**Hình 2.1. Use Case tổng quát của Gear Shop** — [Sơ đồ Mermaid](diagrams/fig2_1_usecase_overview.mmd).

**Bảng 2.3a. UC1 — Tìm kiếm sản phẩm thông minh**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách vãng lai hoặc khách đăng nhập. |
| Tiền điều kiện | Danh mục sản phẩm có thể truy vấn và khách đã nhập nội dung tìm. |
| Luồng chính | 1. Khách nhập câu tiếng Việt. 2. Dịch vụ học máy xác định ý định và trích các điều kiện như danh mục, giá và kết nối. 3. Dịch vụ nghiệp vụ áp dụng điều kiện vào danh mục hàng đang bán. 4. Giao diện hiển thị danh sách và các điều kiện đã nhận diện. |
| Luồng rẽ nhánh | Nếu dịch vụ học máy hết thời gian chờ, gặp lỗi hoặc phân loại câu ngoài phạm vi, hệ thống thử tìm theo tên sản phẩm hoặc thương hiệu. Nếu vẫn không có sản phẩm phù hợp, giao diện báo không có kết quả. |
| Hậu điều kiện | Khách có thể mở một sản phẩm từ kết quả, sửa truy vấn hoặc dùng bộ lọc danh mục. |

**Bảng 2.3b. UC2 — Xem sản phẩm nổi bật và các nhóm gợi ý**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách vãng lai hoặc khách đăng nhập. Gợi ý cá nhân hóa và gợi ý theo giỏ dùng thông tin của khách đăng nhập. |
| Tiền điều kiện | Hệ thống nhận được ngữ cảnh phù hợp, như sản phẩm đang xem, danh mục, các món trong giỏ hoặc lịch sử xem. Nếu thiếu dữ liệu, hệ thống chuyển sang luồng dự phòng. |
| Luồng chính | 1. Khách mở trang chủ, trang chi tiết hoặc giỏ hàng. 2. Hệ thống xếp hạng theo ngữ cảnh và loại các ứng viên không còn hợp lệ. 3. Giao diện hiển thị sản phẩm cùng giá, ảnh và trạng thái còn hàng từ danh mục hiện hành. |
| Luồng rẽ nhánh | Gợi ý tương tự có thể lấy sản phẩm cùng danh mục hoặc thương hiệu. Gợi ý cá nhân hóa dùng sở thích đã khai báo hoặc danh sách dự phòng khi thiếu lịch sử hay kết quả. Gợi ý theo giỏ loại các món đã chọn. Nếu thiếu luật mua kèm, trang chi tiết có thể hiển thị gợi ý thay thế hoặc ẩn khối khi không có sản phẩm phù hợp. |
| Hậu điều kiện | Khách có thể xem, so sánh hoặc thêm sản phẩm từ danh sách hiển thị. |

**Bảng 2.3c. UC3 — Đặt hàng và đánh giá sản phẩm**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách đăng nhập. Quản trị viên quản lý trạng thái giao và đối soát thanh toán. |
| Tiền điều kiện | Giỏ có mặt hàng. Khách cung cấp thông tin giao nhận và chọn phương thức vận chuyển đang hoạt động. |
| Luồng chính | 1. Khách kiểm tra giỏ, cung cấp thông tin giao nhận, chọn phương thức thanh toán rồi đặt đơn. 2. Dịch vụ nghiệp vụ kiểm tra dữ liệu và trừ kho trong cùng giao dịch với việc lưu đơn, giữ giá từng dòng tại thời điểm đặt và xóa các mặt hàng khỏi giỏ. 3. Khách theo dõi đơn hàng. Khi đơn đã giao, khách có thể chấm sao hoặc gửi nhận xét kèm điểm cho sản phẩm đã mua. |
| Luồng rẽ nhánh | Nếu giỏ rỗng, phương thức giao hàng ngừng hoạt động hoặc sản phẩm thiếu hàng, hệ thống báo lý do và giữ nguyên giỏ để khách điều chỉnh. Với MoMo hoặc VietQR, đơn chờ xác nhận thanh toán theo quy trình của từng phương thức. Khi hủy đơn hợp lệ, hệ thống hoàn tồn kho. Khách cần có đơn đã giao chứa sản phẩm để chấm sao hoặc nhận xét. |
| Hậu điều kiện | Đơn và tồn kho nhất quán sau giao dịch thành công. Sau khi cập nhật đánh giá, số lượt và điểm tổng hợp phản ánh phiếu hiện tại. |

**Bảng 2.3d. UC4 — Dạy gợi ý và kích hoạt Tự động học**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Quản trị viên. Hệ thống cũng có thể tự bắt đầu cập nhật theo lịch đã cấu hình. |
| Tiền điều kiện | Quản trị viên đã đăng nhập và có quyền chỉnh dữ liệu hoặc cập nhật mô hình. |
| Luồng chính | 1. Quản trị viên bổ sung mẫu mua kèm, sửa quy tắc nổi bật hoặc thêm câu tìm kiếm đã gán nhãn. 2. Hệ thống kiểm tra và lưu thay đổi. 3. Quản trị viên cấu hình lịch hoặc chọn “Cập nhật gợi ý ngay”. 4. Hệ thống chuẩn bị dữ liệu, huấn luyện và nạp mô hình. Giao diện hiển thị tiến độ và kết quả. |
| Luồng rẽ nhánh | Nếu mẫu không hợp lệ, giao diện báo lỗi. Nếu dịch vụ học máy gián đoạn hoặc đang cập nhật, giao diện hiển thị trạng thái để quản trị viên biết. Khi huấn luyện hoặc nạp mô hình gặp lỗi, hệ thống ghi nhận bước chưa hoàn tất. |
| Hậu điều kiện | Mẫu hoặc quy tắc đã lưu được dùng ở lần cập nhật phù hợp. Mô hình được đưa vào phục vụ khi huấn luyện và nạp thành công. |

**Luồng tìm kiếm và xử lý kết quả rỗng**

Hình 2.2 cho thấy cách hệ thống chuyển câu tiếng Việt thành bộ lọc và khi nào dùng tìm kiếm dự phòng. Danh mục chỉ trả sản phẩm đang bán. Kết quả hiển thị tình trạng còn hàng, còn luồng dùng sở thích đã khai báo giới hạn ở sản phẩm còn hàng. Chương 3 trình bày các kỹ thuật phân tích câu.

**Hình 2.2. Hoạt động tìm kiếm thông minh** — [Sơ đồ Mermaid](diagrams/fig2_2_activity_smart_search.mmd).

**Luồng giỏ hàng, thanh toán và nguồn dữ liệu mua kèm**

Hình 2.3 thể hiện luồng từ giỏ hàng đến đặt đơn. Khách nhập thông tin giao nhận, chọn vận chuyển và phương thức thanh toán. Khi tạo đơn, dịch vụ nghiệp vụ kiểm tra giỏ và tồn kho, sau đó lưu đơn cùng đơn giá tại thời điểm đặt. Dữ liệu mua kèm lấy từ các dòng đơn chưa hủy có sản phẩm đang bán, kết hợp với mẫu do quản trị viên bổ sung.

**Hình 2.3. Hoạt động từ giỏ hàng đến đặt đơn** — [Sơ đồ Mermaid](diagrams/fig2_3_activity_checkout_order.mmd).

**Thiết kế thanh toán trực tuyến**

- **MoMo.** Dịch vụ nghiệp vụ tạo yêu cầu gắn với mã đơn và số tiền đã lưu, sau đó chuyển khách sang trang thanh toán MoMo [9]. Hệ thống đối chiếu thông báo kết quả với đơn hàng trước khi cập nhật trạng thái thanh toán [10].
- **VietQR.** Giao diện hiển thị mã chuyển khoản theo đơn để khách quét bằng ứng dụng ngân hàng [11]. Quản trị viên đối chiếu mã đơn và số tiền thực nhận trước khi xác nhận thanh toán.

Khách theo dõi trạng thái thanh toán trên trang đơn hàng. Nếu chưa nhận được xác nhận thành công, đơn vẫn hiển thị trạng thái chưa thanh toán.

**Tích hợp gợi ý và làm mới mô hình**

Hình 2.4 minh họa gợi ý theo giỏ. Hệ thống dùng danh sách sản phẩm trong giỏ, loại các món khách đã chọn và lấy thông tin hiển thị từ danh mục. Khi giỏ trống, dịch vụ có thể trả danh sách nổi bật. Khi giỏ có món nhưng không có luật mua kèm phù hợp, dịch vụ dùng sản phẩm từ danh mục liên quan làm dự phòng.

Hình 2.5 minh họa hai cách cập nhật mô hình. Quản trị viên có thể yêu cầu cập nhật ngay. Khi chế độ tự động được bật, hệ thống kiểm tra lịch và dấu hiệu dữ liệu thay đổi trước khi chạy. Dịch vụ học máy chuẩn bị dữ liệu, huấn luyện và nạp lần lượt từng mô hình. Nếu bước đồng bộ lỗi, dịch vụ có thể thử dùng dữ liệu sẵn có.

**Hình 2.4. Tuần tự xử lý gợi ý theo giỏ** — [Sơ đồ Mermaid](diagrams/fig2_4_sequence_recommendation.mmd).

**Hình 2.5. Tuần tự cập nhật mô hình thủ công và tự động** — [Sơ đồ Mermaid](diagrams/fig2_5_sequence_autolearn.mmd).

## 2.4. Thiết kế dữ liệu

**Mô hình thực thể và quan hệ**

Hình 2.6 mô tả 19 thực thể của thiết kế dữ liệu trên PostgreSQL. Nhóm giao dịch gồm tài khoản, giỏ, đơn hàng và vận chuyển. Nhóm danh mục gồm sản phẩm, thương hiệu, danh mục và thông số kỹ thuật. Nhóm tương tác ghi nhận lượt xem, điểm sao và nhận xét. Câu tìm kiếm mẫu có nhãn ý định riêng để phục vụ huấn luyện.

Mỗi tài khoản có tối đa một giỏ và có thể có nhiều đơn hàng. Giỏ và đơn liên kết với sản phẩm qua các dòng chi tiết. Mỗi sản phẩm thuộc một danh mục và một thương hiệu. Các bảng chi tiết lưu thông số theo loại phụ kiện, chẳng hạn trọng lượng chuột hoặc bố cục bàn phím.

**Hình 2.6. Sơ đồ thực thể và quan hệ của Gear Shop** — [Sơ đồ Mermaid](diagrams/fig2_6_erd_core.mmd).

*Ràng buộc duy nhất theo cặp cột.* `cart_items(cart_id, product_id)`, `category_specs(category_id, key)`, `ratings(user_id, product_id)`, `reviews(user_id, product_id)` và `product_views(user_id, product_id)`. Tính duy nhất áp dụng cho cả cặp cột.

**Bảng 2.4. Từ điển dữ liệu tóm tắt**

| Nhóm | Model và bảng vật lý | Khóa chính | Dữ liệu và ràng buộc chính |
| --- | --- | --- | --- |
| Giao dịch | `User` · `users` | `id` tự tăng | Tên đăng nhập và email duy nhất. Lưu vai trò, trạng thái tài khoản, xác thực email và sở thích. |
| Giao dịch | `Cart` · `carts` | `id` tự tăng | `user_id` duy nhất, tham chiếu `users` với `Cascade`. |
| Giao dịch | `CartItem` · `cart_items` | `id` tự tăng | `cart_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp giỏ–sản phẩm, có chỉ mục trên `cart_id`. |
| Giao dịch | `ShippingMethod` · `shipping_methods` | `id` dạng `VC-XXXX` | Tên, phí, thời gian giao dự kiến và trạng thái hoạt động. Một phương thức có thể được nhiều đơn tham chiếu. |
| Giao dịch | `Order` · `orders` | `id` tự tăng | `code` dạng `DH-XXXX` duy nhất. `user_id` dùng `Cascade`, `shipping_method_id` dùng `Restrict`. Chỉ mục theo người dùng và trạng thái. Lưu tổng tiền, địa chỉ, điện thoại và phương thức và trạng thái thanh toán, cùng trạng thái giao hàng. |
| Giao dịch | `OrderItem` · `order_items` | `id` tự tăng | Thuộc `Order` với `Cascade`, tham chiếu `Product` với `Restrict`. Có chỉ mục `order_id`. Lưu số lượng và giá tại lúc đặt. |
| Danh mục | `Category` · `categories` | `id` tự tăng | `slug` duy nhất. Một danh mục có nhiều sản phẩm và nhiều định nghĩa thông số. |
| Danh mục | `CategorySpec` · `category_specs` | `id` tự tăng | `category_id` dùng `Cascade`. Duy nhất theo cặp danh mục–`key`. Chỉ mục theo danh mục và `sort_order`. Lưu kiểu, tùy chọn, mặc định và bắt buộc. |
| Danh mục | `Brand` · `brands` | `id` tự tăng | `name` duy nhất. Một thương hiệu có thể gắn nhiều sản phẩm. |
| Danh mục | `Product` · `products` | `id` tự tăng | `category_id`, `brand_id` có chỉ mục riêng và dùng `Restrict`. Lưu giá, ảnh, tồn kho, cờ hoạt động, điểm, số phiếu và thông số JSONB. |
| Danh mục | `Mouse` · `mice` | `id` tự tăng | `product_id` duy nhất, dùng `Cascade`. Có kết nối, dáng cầm, trọng lượng, polling rate, switch và cảm biến chuột. |
| Danh mục | `Keyboard` · `keyboards` | `id` tự tăng | `product_id` duy nhất, dùng `Cascade`. Có bố cục, kết nối, hotswap, rapid trigger, macOS, polling rate và switch. |
| Danh mục | `Headphone` · `headphones` | `id` tự tăng | `product_id` duy nhất, dùng `Cascade`. Lưu loại tai nghe hoặc soundcard, kết nối, micro và ANC. |
| Danh mục | `Setup` · `setups` | `id` tự tăng | `product_id` duy nhất, dùng `Cascade`. Lưu nhóm thiết bị setup và tải trọng tối đa nếu có. |
| Danh mục | `Mousepad` · `mousepads` | `id` tự tăng | `product_id` duy nhất, dùng `Cascade`. Lưu loại, đặc tính kiểm soát, tốc độ, bề mặt, đế và kích cỡ. |
| Tương tác | `Rating` · `ratings` | `id` dạng `DG-XXXX` | `user_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp khách–sản phẩm, chỉ mục `product_id`. Mỗi phiếu chứa điểm sao. |
| Tương tác | `Review` · `reviews` | `id` dạng `NX-XXXX` | `user_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp khách–sản phẩm, chỉ mục `product_id`. Lưu nội dung chữ. |
| Tương tác | `ProductView` · `product_views` | `id` tự tăng | `user_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp khách–sản phẩm, chỉ mục `user_id`. Lưu `view_count` và `updated_at`. |
| Tương tác và huấn luyện | `SearchSample` · `search_samples` | `id` tự tăng | `text` duy nhất, lưu nhãn `tim_kiem_san_pham` hoặc `ngoai_pham_vi` và thời điểm tạo. |

**Toàn vẹn và dữ liệu lịch sử**

Đơn giữ số lượng và giá từng mặt hàng tại thời điểm đặt để thay đổi giá trong danh mục chỉ ảnh hưởng giao dịch mới. Phương thức và trạng thái thanh toán được lưu riêng với tiến độ giao hàng. Đơn đã tạo vẫn giữ tham chiếu đến phương thức vận chuyển và sản phẩm liên quan.

`Rating` lưu phiếu sao và `Review` lưu nội dung nhận xét. Cả hai thao tác yêu cầu sản phẩm thuộc đơn đã giao. Khi gửi nhận xét, hệ thống lưu nội dung và cập nhật phiếu sao trong cùng giao dịch. Việc cập nhật điểm tổng hợp được tuần tự hóa theo sản phẩm để hạn chế sai lệch khi nhiều người đánh giá đồng thời.

Mỗi danh mục có thể định nghĩa thông số riêng. Thông số cần lọc thường xuyên được lưu theo loại sản phẩm, còn trường mở rộng được lưu trong hồ sơ sản phẩm. Cách này cho phép định nghĩa bộ lọc phù hợp với từng loại phụ kiện.

**Dữ liệu tương tác và kho dẫn xuất của ML**

Lượt xem được tổng hợp theo khách và sản phẩm, giữ trong 30 ngày và tối đa 100 sản phẩm mỗi khách. Sở thích khai báo bổ sung dữ liệu cho khách chưa có lịch sử. Dòng đơn chưa hủy phục vụ gợi ý mua kèm, còn câu mẫu có nhãn phục vụ phân loại ý định.

Dịch vụ học máy tạo các tập huấn luyện từ dữ liệu nghiệp vụ và các mẫu do quản trị viên bổ sung. Các tập này được lưu riêng theo bài toán để có thể huấn luyện và cập nhật từng mô hình.


## 2.5. Thiết kế kiến trúc hệ thống và môi trường triển khai

**Kiến trúc ba dịch vụ**

| Thành phần | Trách nhiệm | Giao tiếp |
| --- | --- | --- |
| Giao diện · Next.js | Hiển thị cửa hàng và trang quản trị, nhận thao tác của người dùng và trình bày kết quả. | Gửi yêu cầu tìm kiếm, gợi ý và giao dịch tới dịch vụ nghiệp vụ. [8] |
| Dịch vụ nghiệp vụ · Express và Prisma | Xác thực, phân quyền, quản lý danh mục, giá, tồn kho, đơn hàng và điều phối thanh toán. Chuyển kết quả học máy thành dữ liệu sản phẩm để hiển thị. | Đọc, ghi PostgreSQL. Gọi dịch vụ học máy khi cần phân tích truy vấn hoặc xếp hạng. [7], [12] |
| Dịch vụ học máy · FastAPI | Phân tích truy vấn, tạo và xếp hạng gợi ý, huấn luyện lại và nạp mô hình. | Trả điều kiện tìm kiếm hoặc danh sách mã sản phẩm và điểm. Đọc dữ liệu nguồn để chuẩn bị huấn luyện. [6] |

**Hình 2.7. Kiến trúc dịch vụ và quyền truy cập PostgreSQL** — [Sơ đồ Mermaid](diagrams/fig2_7_system_architecture.mmd).

Giá và tồn kho dùng dữ liệu nghiệp vụ tại thời điểm yêu cầu. Nếu học máy trả mã sản phẩm từ dữ liệu huấn luyện cũ, dịch vụ nghiệp vụ vẫn lấy dữ liệu hiện hành và loại sản phẩm đã ngừng bán. Tìm kiếm và gợi ý có phương án dự phòng khi học máy gián đoạn. Luồng đặt hàng dùng trực tiếp dữ liệu nghiệp vụ. Trong thiết kế MoMo, dịch vụ nghiệp vụ trao đổi yêu cầu và kết quả thanh toán với cổng thanh toán [9], [10].

**Môi trường triển khai**

Ba dịch vụ chạy trong các tiến trình riêng. Dịch vụ nghiệp vụ đọc và ghi dữ liệu trong PostgreSQL, còn tài khoản của dịch vụ học máy được giới hạn ở quyền đọc dữ liệu nguồn. Thiết kế dùng mô hình có thể chạy trên CPU. Mức sử dụng bộ nhớ và độ trễ cần được kiểm tra khi vừa phục vụ khách vừa huấn luyện mô hình.

**Triển khai mô hình**

Giao diện thu nhận ngữ cảnh và trình bày kết quả. Dịch vụ nghiệp vụ kiểm tra quy tắc mua hàng và dùng dữ liệu danh mục hiện hành. Dịch vụ học máy giữ mô hình, xử lý suy luận và cập nhật mô hình sau huấn luyện. Việc phân chia giúp từng thành phần đảm nhiệm phần tri thức phù hợp [1].

**Hình 2.8. Đường triển khai tri thức từ dữ liệu đến phục vụ** — [Sơ đồ Mermaid](diagrams/fig2_8_knowledge_deployment.mmd).

Dữ liệu nghiệp vụ và mẫu do quản trị viên bổ sung được chuẩn hóa thành các tập huấn luyện. Dịch vụ học máy lưu phiên bản của từng mô hình và ghi nhận trạng thái sau khi nạp mô hình mới.

Bảng 2.5 gắn năm yếu tố kiểm soát khi thực thi [1] với các tín hiệu và quyết định trong Gear Shop.

**Bảng 2.5. Năm yếu tố kiểm soát khi thực thi**

| Yếu tố | Tín hiệu trong Gear Shop | Quyết định thiết kế |
| --- | --- | --- |
| 1. Trạng thái hệ thống tại một thời điểm | Trạng thái kết nối ML Service, tình trạng tệp mô hình, trạng thái nạp từng mô hình và tồn kho hiện hành. | Kiểm tra khả năng phục vụ và dùng phương án dự phòng nếu suy luận gián đoạn. Lọc sản phẩm ngừng bán, hiển thị tình trạng còn hàng và kiểm tra tồn kho khi đặt đơn. |
| 2. Thuộc tính nội dung tương tác | Danh mục, thương hiệu, năm bảng chi tiết, `specs` JSONB và định nghĩa `CategorySpec`. | Chỉ áp dụng bộ lọc vào thuộc tính có ánh xạ trong nghiệp vụ. Hiển thị thông số giúp người mua tự đối chiếu. |
| 3. Lịch sử tương tác | `product_views`, `order_items`, `ratings` và các trạng thái đơn liên quan. | Dùng lượt xem cho hồ sơ cá nhân, dòng đơn đủ điều kiện cho mua kèm và thống kê đánh giá cho xếp hạng nổi bật. Áp dụng cửa sổ giữ lượt xem. |
| 4. Thuộc tính người dùng | Vai trò, cờ khóa, trạng thái phiên và sở thích nhận từ khai báo. | Kiểm tra quyền từ DB trước thao tác quản trị. Dùng sở thích cho gợi ý khi dữ liệu hành vi còn ít và chỉ ghi lịch sử với danh tính hợp lệ. |
| 5. Ngữ cảnh tương tác | Màn hình khách đang mở, câu truy vấn và các món trong giỏ. | Chọn ngữ cảnh phù hợp cho tìm kiếm và gợi ý, giới hạn thời gian chờ khi gọi dịch vụ học máy. |

## 2.6. Thiết kế giao diện người dùng

**Giao diện khách hàng**

Giá, trạng thái còn hàng và thông số kỹ thuật dễ thấy trên danh sách và trang chi tiết. Mỗi khối gợi ý dùng tên mô tả ngữ cảnh hiển thị, chẳng hạn “Sản phẩm tương tự” hoặc “Thường mua kèm”.

| Màn hình | Nội dung và thao tác chính |
| --- | --- |
| Trang chủ | Mở danh mục, nhập câu tìm kiếm, xem sản phẩm nổi bật và gợi ý riêng nếu có dữ liệu. |
| Danh mục và tìm kiếm | Xem số kết quả, giá, tình trạng hàng và các điều kiện đã lọc. Có thể sửa câu tìm hoặc đặt lại bộ lọc. Khi lỗi tải dữ liệu, giao diện hiển thị thông báo riêng. |
| Sở thích | Chọn danh mục, khoảng ngân sách và thuộc tính mong muốn. Khi lưu thành công, hệ thống dùng các lựa chọn để lọc hoặc tạo gợi ý. |
| Chi tiết sản phẩm | Xem ảnh, thông số, giá, nhận xét, sản phẩm tương tự và sản phẩm mua kèm. Khách đủ điều kiện có thể đánh giá hoặc gửi nhận xét. |
| Giỏ hàng | Xem giá và số lượng từng món, đổi số lượng hoặc bỏ sản phẩm. Khối mua kèm đặt dưới danh sách hàng và chỉ hiện khi có kết quả. |
| Thanh toán | Nhập thông tin giao nhận, chọn vận chuyển, kiểm tra tổng tiền và chọn COD, MoMo hoặc VietQR. Với thanh toán trực tuyến, giao diện mở trang MoMo hoặc hiển thị mã chuyển khoản của đơn. |
| Đơn hàng | Theo dõi trạng thái thanh toán và giao hàng. Hiển thị thao tác hủy khi đơn còn đủ điều kiện. |

Ví dụ, khi khách nhập “chuột không dây dưới 1 triệu”, dòng diễn giải cho biết hệ thống đã nhận diện danh mục chuột, kết nối không dây và mức giá tối đa 1.000.000 đồng. Khách có thể xem lại ba điều kiện trước khi chọn sản phẩm. Nếu kết quả rỗng, khách có thể sửa ngân sách hoặc đặt lại bộ lọc.

**Giao diện quản trị gợi ý**

| Màn hình | Nội dung và phản hồi |
| --- | --- |
| Tự động học | Hiển thị trạng thái dịch vụ, chu kỳ học và tiến độ. Quản trị viên có thể bật tự học, chọn chu kỳ hoặc yêu cầu cập nhật ngay. |
| Dạy gợi ý | Quản trị viên có thể chọn sản phẩm mua kèm, sửa quy tắc nổi bật và thêm câu tìm kiếm có nhãn. Biểu mẫu báo dữ liệu không hợp lệ, lỗi lưu hoặc lưu thành công. |

**Hình 2.9. Bản đồ màn hình Storefront và Admin ML** — [Sơ đồ Mermaid](diagrams/fig2_9_ui_wireframe_map.mmd).
