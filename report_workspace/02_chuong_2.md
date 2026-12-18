# CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

Chương này phân tích yêu cầu và thiết kế hệ thống bán phụ kiện máy tính Gear Shop, từ danh mục, giỏ hàng và đơn hàng đến các điểm tích hợp tìm kiếm thông minh và gợi ý. Chương 3 tiếp tục phân tích thiết kế trải nghiệm thông minh, mô hình và quy trình vận hành tri thức.

## 2.1. Xác định mục tiêu hệ thống

**Mục tiêu nghiệp vụ**

Người mua phụ kiện máy tính thường phải đối chiếu đồng thời khoảng giá, công dụng và thông số kỹ thuật. Chẳng hạn, với nhu cầu tìm chuột không dây dưới một mức giá, danh mục và khoảng giá xác định tập ứng viên, còn kiểu kết nối quyết định sản phẩm có đáp ứng đúng nhu cầu hay không. Gear Shop hỗ trợ chuyển nhu cầu đó thành điều kiện truy vấn danh mục và hiển thị giá, thông số, trạng thái còn hàng để người mua tự kiểm tra.

Cửa hàng cũng cần giúp người mua khám phá sản phẩm thay thế và phụ kiện mua kèm ở đúng thời điểm. Sản phẩm tương tự có ích khi khách đang so sánh hoặc sản phẩm đang xem đã hết hàng. Trang chi tiết có vùng mua kèm. [Phương án thiết kế đề xuất] Kết nối API gợi ý theo giỏ vào trang giỏ hàng để khách cân nhắc cùng các món đã chọn. Tỷ lệ thêm vào giỏ, tỷ lệ chuyển đổi và giá trị đơn hàng là các mục tiêu nghiệp vụ cần đo sau khi có dữ liệu về các lượt hiển thị gợi ý.

**Mục tiêu người dùng và cách kiểm chứng**

Khách mua cần tìm theo từ khóa hoặc câu tiếng Việt, so sánh thông số, xem phương án thay thế và hoàn tất đơn hàng với giá và tồn kho do hệ thống nghiệp vụ xác nhận. Khách đăng nhập có thể khai báo sở thích để nhận gợi ý khi lịch sử xem còn ít. Quản trị viên cần chỉnh thông số danh mục, bổ sung mẫu tìm kiếm hoặc mua kèm, điều chỉnh quy tắc nổi bật và theo dõi lần cập nhật gợi ý qua giao diện vận hành.

Mỗi mục tiêu cần nêu rõ kết quả mong muốn, phù hợp với nguồn lực hiện có và có thể kiểm chứng bằng quan sát hoặc đo lường [1]. Bảng 2.1 trình bày các mục tiêu của Gear Shop và cách kiểm chứng dự kiến.

**Bảng 2.1. Ma trận mục tiêu nghiệp vụ và mục tiêu người dùng**

| Mục tiêu | Kết quả mong muốn | Căn cứ khả thi | Cách kiểm chứng |
| --- | --- | --- | --- |
| Tìm đúng thiết bị với ít thao tác hơn | Khách tìm được ứng viên đáp ứng điều kiện giá và thuộc tính đã nêu. | Danh mục có bộ lọc, API tìm kiếm thông minh phân tích câu và Business Service đối chiếu điều kiện với PostgreSQL. | Dùng cùng bộ tác vụ để so thời gian tìm được sản phẩm phù hợp, số lần sửa truy vấn và tỷ lệ hoàn thành. Nhóm đối chứng chỉ dùng API danh mục, vì màn hình tìm thường hiện có thể tự gọi tìm kiếm thông minh khi không có kết quả. |
| Hỗ trợ so sánh và mua kèm | Khách có lựa chọn thay thế khi xem chi tiết và có thể thêm phụ kiện phù hợp từ giỏ hàng. | Trang chi tiết có các vị trí tương tự và mua kèm. Business Service đã có API cho gợi ý theo giỏ để tích hợp ở bước tiếp theo. | Quan sát tỷ lệ mở sản phẩm từ gợi ý và tỷ lệ thêm vào giỏ trên số lượt khối gợi ý được hiển thị. |
| Tăng hiệu quả kinh doanh từ gợi ý | Cải thiện tỷ lệ đặt hàng và giá trị đơn hàng trung bình trong điều kiện có thể so sánh. | Điểm đặt gợi ý và luồng giao dịch đã có. [Phương án thiết kế đề xuất] Bổ sung sự kiện hiển thị gợi ý và chia nhóm thử nghiệm để đánh giá tác động. | Với mỗi nhóm, tính tỷ lệ phiên có ít nhất một đơn trên tổng số phiên đủ điều kiện. Tính giá trị đơn trung bình bằng tổng giá trị đơn chia cho số đơn. |
| Duy trì chức năng mua sắm khi ML gián đoạn | Khách tiếp tục duyệt, tìm hoặc đặt hàng khi phân hệ thông minh gặp sự cố. | Lệnh gọi suy luận có thời gian chờ mặc định 1.200 ms. Các luồng phù hợp dùng dữ liệu danh mục dự phòng hoặc trả danh sách gợi ý rỗng để giao diện tiếp tục hiển thị. | Tắt ML hoặc mô phỏng tình huống hết thời gian chờ, kiểm tra dữ liệu dự phòng, trạng thái checkout và đo riêng thời gian phản hồi đầu cuối. |
| Cho phép quản trị viên điều chỉnh tri thức | Quản trị viên bổ sung mẫu hoặc quy tắc, lưu cấu hình và quan sát kết quả cập nhật. | Có hai màn hình Tự động học và Dạy gợi ý, có kiểm tra quyền quản trị. | Giao tác vụ thêm mẫu, sửa chu kỳ và chạy cập nhật. Ghi tỷ lệ hoàn thành, số thao tác và phản hồi giao diện. |

Khoảng 1.200 ms là giới hạn chờ mặc định cho một lời gọi suy luận nội bộ. Thời gian khách quan sát còn gồm xác thực, truy vấn Prisma, truyền HTTP và dựng giao diện. Việc đặt mục tiêu độ trễ đầu cuối cần dựa trên phép đo ở môi trường triển khai.

## 2.2. Đặc tả yêu cầu hệ thống

**Yêu cầu chức năng [Đã cài đặt]**

**Bảng phụ · Danh mục yêu cầu chức năng**

| Mã | Nhóm | Yêu cầu và hành vi quan sát được |
| --- | --- | --- |
| FR-01 | Xác thực và tài khoản | Người dùng có thể đăng ký, đăng nhập, quản lý hồ sơ, đổi hoặc đặt lại mật khẩu và xác thực email. Các thao tác yêu cầu đăng nhập kiểm tra vai trò và trạng thái khóa tài khoản. |
| FR-02 | Sở thích | Khách đăng nhập chọn danh mục, ngân sách và thuộc tính được hỗ trợ trong `/so-thich`. Business Service kiểm tra và lưu tiêu chí, phục vụ truy vấn sản phẩm phù hợp và gợi ý khi thiếu lịch sử. |
| FR-03 | Danh mục và thông số | Khách tra cứu theo danh mục, thương hiệu và thuộc tính. Dữ liệu mẫu tổ chức theo chín danh mục. Quản trị viên quản lý định nghĩa `CategorySpec` theo danh mục, trong khi sản phẩm có `specs` JSONB và các bảng chi tiết theo loại phục vụ thông số có cấu trúc. |
| FR-04 | Giỏ hàng | Khách có thể điều chỉnh số lượng hoặc bỏ sản phẩm trước khi checkout. API gợi ý theo giỏ dùng mã sản phẩm trong giỏ và loại các sản phẩm khách đã chọn. Giỏ vãng lai lưu trong `localStorage`. Sau đăng nhập, ứng dụng gửi các dòng giỏ cục bộ lên API giỏ và tải lại dữ liệu máy chủ. |
| FR-05 | Đặt hàng và thanh toán | Khách đăng nhập chọn phương thức giao hàng. Storefront dùng COD, còn Business API hỗ trợ cả COD và chuyển khoản. Giao dịch kiểm tra giỏ, vận chuyển, mặt hàng và tồn kho. Tổng tiền bằng tổng đơn giá nhân số lượng cộng phí vận chuyển. Hệ thống lưu giá lúc đặt và dọn giỏ khi tạo đơn thành công. Trạng thái giao hàng và trạng thái thanh toán được theo dõi riêng. [Phương án thiết kế đề xuất] Bổ sung thanh toán trực tuyến qua MoMo Merchant và chuyển khoản bằng VietQR. |
| FR-06 | Vòng đời đơn | Luồng chính là `pending → confirmed → shipping → delivered`. Chuyển sang `cancelled` chịu quy tắc theo trạng thái và vai trò. Khách chỉ hủy đơn của mình ở trạng thái `pending`. Admin có thể hủy đơn đang `pending` hoặc `confirmed`. Thao tác hủy thành công hoàn lại tồn kho trong giao dịch. |
| FR-07 | Chấm sao và nhận xét | Cả chấm sao và viết nhận xét đều yêu cầu khách có đơn chứa sản phẩm đã `delivered`. Gửi nhận xét cần điểm nguyên từ 1 đến 5 và nội dung chữ. Chấm sao riêng chỉ cần điểm. Chấm sao và nhận xét có khóa duy nhất theo cặp khách–sản phẩm. Cập nhật điểm tổng hợp dùng khóa dòng sản phẩm. |
| FR-08 | Ghi nhận lượt xem | Endpoint lượt xem yêu cầu đăng nhập. Hệ thống gom số lần xem theo cặp người dùng–sản phẩm và duy trì lịch sử trong cửa sổ 30 ngày, tối đa 100 sản phẩm mỗi người. |
| FR-09 | Tìm kiếm thông minh | Nhận câu tiếng Việt, hỏi ML về ý định và ràng buộc, sau đó tìm sản phẩm đang bán bằng Prisma. Khi ML lỗi, Business Service tìm dự phòng theo tên hoặc hãng. Khi ML phân loại ngoài phạm vi, hệ thống thử khớp từng từ trước khi trả rỗng. Tiêu chí sở thích đã cấu trúc được truy vấn trực tiếp. |
| FR-10 | Gợi ý tương tự và mua kèm | Trang chi tiết xem được sản phẩm tương tự và các mục mua kèm. Business Service có API đề xuất theo các mặt hàng trong giỏ cho khách đăng nhập. [Phương án thiết kế đề xuất] Gắn phản hồi của API vào trang giỏ hàng. |
| FR-11 | Nổi bật và cá nhân hóa | Trang chủ hiển thị nhóm nổi bật. Với khách đăng nhập, hệ thống ưu tiên mô hình cá nhân hóa khi có lịch sử đủ điều kiện, sau đó cân nhắc sở thích đã khai báo hoặc danh sách nổi bật dự phòng. |
| FR-12 | Quản trị | Quản trị viên quản lý sản phẩm, danh mục, thông số động, thương hiệu, đơn hàng, khách hàng, nhận xét và vận chuyển. Trong phân hệ ML, admin cấu hình Tự động học, theo dõi tiến độ và biên tập ba nhóm dữ liệu Dạy gợi ý. |

**Yêu cầu phi chức năng**

- **NFR-01 · Tính sẵn sàng và giới hạn chờ [Đã cài đặt].** Business Service giới hạn lời gọi suy luận với thời gian chờ mặc định 1.200 ms. Khi ML không sử dụng được, các luồng tìm kiếm, nổi bật, tương tự, gợi ý theo giỏ và cá nhân hóa có cách trả kết quả từ danh mục phù hợp. Riêng API mua kèm theo sản phẩm có thể trả rỗng, để trang chi tiết hiển thị nhóm sản phẩm thay thế hoặc ẩn khối. Checkout truy cập dữ liệu nghiệp vụ trực tiếp.
- **NFR-02 · Xác thực và phân quyền [Đã cài đặt].** Mật khẩu được băm bằng bcrypt. Phiên đăng nhập dùng cookie HttpOnly. Business Service xác thực người dùng và kiểm tra quyền ở mỗi thao tác quản trị. Thiết kế triển khai giới hạn tài khoản cơ sở dữ liệu của ML Service ở quyền đọc các bảng nguồn cần thiết.
- **NFR-03 · Toàn vẹn [Đã cài đặt].** Checkout và hủy đơn cập nhật dữ liệu liên quan trong giao dịch. Trừ kho có điều kiện theo số lượng còn lại. Giá trong dòng đơn được chụp tại thời điểm đặt. Rating lấy khóa dòng sản phẩm trước khi ghi phiếu và tính lại số phiếu, điểm tổng hợp.
- **NFR-04 · Khả năng sử dụng [Đã cài đặt].** Admin ML có điều khiển theo tác vụ cửa hàng, trạng thái cập nhật và thông báo lưu hoặc lỗi. Trang tìm kiếm trình bày cách hiểu truy vấn và cho phép khách quay lại bộ lọc danh mục. Giá và tồn kho có cùng nguồn nghiệp vụ trên Storefront.
- **NFR-05 · Quan sát và hạn chế lạm dụng [Phương án thiết kế đề xuất].** Ghi nhận thời gian xử lý từng yêu cầu và tính p95/p99 theo endpoint. Để đánh giá trải nghiệm người dùng, đo riêng độ trễ đầu cuối từ lúc người dùng gửi truy vấn đến khi giao diện hiển thị kết quả. Theo dõi tỷ lệ dùng phương án dự phòng và dấu hiệu thay đổi trong phân bố dữ liệu. Giới hạn tần suất ghi lượt xem và theo dõi tương tác bất thường trước khi dùng dữ liệu để huấn luyện. Đặt ngưỡng cảnh báo sau khi có số liệu đường cơ sở.

**Quản lý các ràng buộc vận hành**

Bảng 2.2 áp dụng bảy ràng buộc vận hành [1] vào thiết kế Gear Shop.

**Bảng 2.2. Bảy ràng buộc vận hành của Gear Shop**

| Ràng buộc | Thiết kế Gear Shop | Điều kiện cần theo dõi |
| --- | --- | --- |
| 1. Phù hợp CPU và RAM sẵn có | Các mô hình chạy trên CPU. Năm tệp mô hình của bản mẫu có tổng dung lượng khoảng 11,1 MB trên đĩa. | Đo mức dùng RAM và độ trễ khi phục vụ đồng thời với huấn luyện nền. |
| 2. Tri thức đủ gọn để phân phối | ML Service lưu riêng từng mô hình cùng thông tin phiên bản và có thể nạp lại từng mô hình sau khi huấn luyện. | Kiểm tra phiên bản và trạng thái nạp của từng mô hình. |
| 3. Dữ liệu đầu vào có sẵn khi chạy | `product_id` đến từ trang chi tiết, giỏ hoặc danh mục. `user_id` lấy từ phiên đã xác thực. Câu truy vấn do khách nhập. | Đối chiếu định danh, kiểu dữ liệu và đặc trưng giữa tập huấn luyện và suy luận. Xử lý trường hợp khách chưa đăng nhập, giỏ rỗng, lịch sử ít hoặc ID từ mô hình đã cũ. |
| 4. Chi phí vòng đời hợp lý | Dữ liệu nghiệp vụ ở PostgreSQL. Bộ huấn luyện dùng các CSV dẫn xuất thống nhất theo từng bài toán. Môi trường mẫu sử dụng CPU và ba dịch vụ độc lập. | Tính thêm chi phí vận hành DB, lưu tệp và đối soát dữ liệu khi danh mục mở rộng. |
| 5. Duy trì khi thay đổi nhân sự và hạn chế sai sót | Quản trị viên sửa cấu hình qua biểu mẫu có kiểm tra dữ liệu. Phương án dự phòng duy trì luồng mua sắm khi ML gián đoạn. | Ghi rõ quy trình cập nhật và nơi lưu từng nhóm dữ liệu để người vận hành mới tiếp quản. |
| 6. Tạo tri thức đủ nhanh | Huấn luyện chạy trên luồng nền cùng tiến trình Python. AutoLearn kiểm tra chu kỳ và dấu vân tay dữ liệu (fingerprint) trước khi yêu cầu cập nhật. | Theo dõi thời gian đồng bộ và huấn luyện theo từng mô hình, nhất là khi khối lượng dữ liệu tăng. |
| 7. Độ chính xác phù hợp với tác vụ | Tìm kiếm ưu tiên ràng buộc kỹ thuật. Gợi ý hỗ trợ khám phá. Giá, tồn kho và khả năng đặt hàng lấy từ dữ liệu nghiệp vụ tại thời điểm yêu cầu. | Đánh giá ràng buộc bằng bộ truy vấn có đáp án. [Phương án thiết kế đề xuất] Đo chất lượng gợi ý theo vị trí bằng bộ đánh giá ngoại tuyến và dữ liệu lượt hiển thị. |

## 2.3. Phân tích chức năng và luồng nghiệp vụ

**Ranh giới Use Case**

Hình 2.1 nhóm các chức năng Gear Shop theo bốn mảng: mua sắm và đơn hàng, khám phá và tìm kiếm, tương tác và sở thích, quản trị và dạy gợi ý. Khách vãng lai truy cập danh mục, tìm kiếm và xem gợi ý công khai. Khách đăng nhập thực hiện thêm các thao tác gắn danh tính như đồng bộ giỏ, đặt hàng, chấm sao và khai báo sở thích. Quản trị viên vận hành cửa hàng và điều chỉnh ML. ML Service là tác nhân phụ trợ xét từ biên nghiệp vụ, và AutoLearnScheduler là tiến trình nội bộ khởi phát cập nhật theo thời gian. Thu thập telemetry và phân nhóm A/B nằm trong vùng phương án đề xuất.

**Hình 2.1. Use Case tổng quát của Gear Shop** — [Sơ đồ Mermaid](diagrams/fig2_1_usecase_overview.mmd).

**Bảng 2.3a. UC1 — Tìm kiếm sản phẩm thông minh**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách vãng lai hoặc khách đăng nhập. ML Service hỗ trợ phân tích câu. |
| Tiền điều kiện | Khách có truy vấn hợp lệ. Danh mục có thể truy vấn qua Business Service. |
| Luồng chính | 1. Khách nhập câu tìm kiếm. 2. ML Service dùng TF-IDF và Naive Bayes đa thức để phân loại ý định [2], [3] và trích xuất điều kiện bằng biểu thức chính quy. 3. Business Service áp dụng các điều kiện để lấy sản phẩm đang bán và trả danh sách phân trang. |
| Luồng rẽ nhánh | Khi ML lỗi, hết thời gian chờ hoặc phân loại truy vấn ngoài phạm vi, Business Service thử tìm theo từ khóa trong tên sản phẩm hoặc tên hãng. Với truy vấn ngoài phạm vi và không tìm được sản phẩm phù hợp, hệ thống trả danh sách rỗng. Tiêu chí sở thích đã có cấu trúc được áp dụng trực tiếp. |
| Hậu điều kiện | Khách nhận danh sách và phần diễn giải truy vấn hoặc một trạng thái rỗng. Tìm kiếm chỉ đọc dữ liệu danh mục. |

**Bảng 2.3b. UC2 — Xem gợi ý cá nhân hóa, tương tự và mua kèm**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách xem chi tiết hoặc gợi ý riêng. API gợi ý theo giỏ phục vụ khách có phiên, với tích hợp giao diện ở mức thiết kế đề xuất. |
| Tiền điều kiện | Trang chi tiết có ID sản phẩm. Gợi ý theo giỏ và `for-you` nhận danh tính từ phiên đã xác thực. |
| Luồng chính | 1. Giao diện yêu cầu danh sách gợi ý phù hợp với ngữ cảnh đang xem. API gợi ý theo giỏ đã có, còn khối hiển thị trên trang giỏ là phương án đề xuất. 2. Business Service gửi mã sản phẩm hoặc mã người dùng cho ML Service. 3. ML Service xếp hạng ứng viên. 4. Business Service giữ thứ tự của các sản phẩm còn hợp lệ và lấy giá, ảnh, tồn kho từ danh mục hiện hành. |
| Luồng rẽ nhánh | Tương tự dùng truy vấn theo danh mục hoặc hãng. Nếu giỏ rỗng, API theo giỏ trả danh sách nổi bật. Nếu giỏ có sản phẩm và ML không cho ứng viên dùng được, API chọn từ cùng danh mục của món đã thêm và loại các món đang có trong giỏ. Cá nhân hóa dùng sở thích hoặc nổi bật khi thiếu lịch sử, cold start hoặc lỗi. Mua kèm theo sản phẩm có thể trả rỗng để trang chi tiết cân nhắc khối sản phẩm khác. |
| Hậu điều kiện | Khách có thể tiếp tục xem, so sánh hoặc thêm mặt hàng. Giá, ảnh và tồn kho lấy từ dữ liệu danh mục vào thời điểm yêu cầu. |

**Bảng 2.3c. UC3 — Đặt hàng và đánh giá sản phẩm**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách đăng nhập. Quản trị viên quản lý trạng thái giao và đối soát thanh toán. |
| Tiền điều kiện | Giỏ có mặt hàng. Khách cung cấp thông tin giao nhận và chọn phương thức vận chuyển đang hoạt động. |
| Luồng chính | 1. Khách kiểm tra giỏ, cung cấp thông tin giao nhận và đặt đơn COD trên Storefront. 2. Business Service kiểm tra dữ liệu và trừ kho trong cùng giao dịch với việc lưu đơn, giữ giá từng dòng tại thời điểm đặt và xóa các mặt hàng khỏi giỏ. 3. Khách theo dõi đơn hàng. Khi đơn đã giao, khách có thể chấm sao hoặc gửi nhận xét kèm điểm cho sản phẩm đã mua. |
| Luồng rẽ nhánh | Giỏ rỗng, vận chuyển ngừng hoạt động, sản phẩm ngừng bán hoặc thiếu hàng làm checkout thất bại và giao dịch rollback. Hủy hợp lệ hoàn kho. Cả chấm sao lẫn nhận xét bị từ chối khi khách chưa có đơn đã giao chứa sản phẩm. [Phương án thiết kế đề xuất] Nếu khách chọn MoMo Merchant hoặc VietQR, đơn giữ trạng thái chưa thanh toán cho đến khi hệ thống xác minh giao dịch MoMo hoặc quản trị viên đối soát khoản chuyển VietQR. |
| Hậu điều kiện | Đơn và tồn kho nhất quán sau giao dịch thành công. Sau khi cập nhật đánh giá, số lượt và điểm tổng hợp phản ánh phiếu hiện tại. |

**Bảng 2.3d. UC4 — Dạy gợi ý và kích hoạt Tự động học**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Quản trị viên và AutoLearnScheduler. |
| Tiền điều kiện | Quản trị viên có phiên hợp lệ. Việc chỉnh quy tắc nổi bật, lưu mẫu mua kèm và điều khiển huấn luyện cần ML Service khả dụng. |
| Luồng chính | 1. Quản trị viên mở `/admin/ml/day-goi-y` để quản lý mẫu mua kèm, quy tắc nổi bật và câu tìm kiếm mẫu. 2. Business Service thêm hoặc xóa câu tìm kiếm mẫu trực tiếp trong PostgreSQL và chuyển các thay đổi về mua kèm, quy tắc nổi bật sang ML Service. 3. Trên `/admin/ml`, quản trị viên cấu hình lịch tự động học hoặc chọn “Cập nhật gợi ý ngay”. Business Service chuyển yêu cầu này đến FastAPI. 4. Khi công việc cập nhật bắt đầu, Trainer đồng bộ CSV, huấn luyện và nạp lại từng mô hình. Giao diện định kỳ truy vấn tiến độ. |
| Luồng rẽ nhánh | Nếu ML ngoại tuyến, UI khóa thao tác tương ứng. Hệ thống chỉ chạy một lần cập nhật tại một thời điểm. Scheduler đợi nếu đang tắt, Trainer bận, chưa tới chu kỳ hoặc dấu vân tay đã biết giữ nguyên. Nếu chưa có dấu vân tay và các điều kiện còn lại đã đạt, Scheduler có thể chạy lần đầu. Khi đồng bộ lỗi, Trainer vẫn thử dùng CSV hiện có. Admin nhận trạng thái theo từng bước nếu huấn luyện hoặc nạp mô hình gặp lỗi. |
| Hậu điều kiện | Mẫu tìm kiếm được ghi vào PostgreSQL qua Business Service. Mẫu mua kèm, luật nổi bật và cấu hình chu kỳ nằm trong cấu hình ML. Mô hình nạp thành công được phục vụ từ `ModelStore`. |

**Luồng tìm kiếm và xử lý kết quả rỗng**

Trong Hình 2.2, Business Service lọc danh mục và thông số dựa trên kết quả phân tích. Khoảng giá bao gồm cả các giá trị ở hai đầu. Khi dịch vụ suy luận gián đoạn hoặc đánh giá câu hỏi ngoài phạm vi, hệ thống thử tra cứu theo tên sản phẩm hoặc tên hãng.

Với truy vấn có điều kiện rộng, hệ thống có thể bổ sung từ khóa tên hoặc hãng để thu hẹp kết quả và dùng lại bộ lọc ban đầu nếu cần. Các điều kiện kỹ thuật cụ thể được giữ khi không tìm thấy sản phẩm phù hợp. Hệ thống loại sản phẩm ngừng bán và hiển thị tình trạng còn hàng. Luồng tìm theo sở thích đã khai báo chỉ lấy sản phẩm còn hàng.

**Hình 2.2. Hoạt động tìm kiếm thông minh** — [Sơ đồ Mermaid](diagrams/fig2_2_activity_smart_search.mmd).

**Luồng giỏ hàng, thanh toán và nguồn dữ liệu mua kèm**

Hình 2.3 thể hiện checkout hiện hành và đánh dấu vị trí đề xuất tích hợp gợi ý theo giỏ bằng nét đứt. Người dùng nhập địa chỉ, số điện thoại và chọn phương thức vận chuyển. Storefront đặt đơn theo hình thức thanh toán khi nhận hàng (COD). Business API cũng chấp nhận đơn chuyển khoản và cung cấp thông tin tài khoản ngân hàng nếu đã cấu hình. Quản trị viên có thể cập nhật trạng thái thanh toán khi đối soát. Khi tạo đơn, Business Service dùng một giao dịch để trừ tồn kho, lưu đơn và các dòng đơn, rồi xóa các mặt hàng khỏi giỏ. Tập huấn luyện mua kèm lấy các dòng đơn chưa hủy có sản phẩm đang bán khi đồng bộ dữ liệu, sau đó kết hợp mẫu được admin dạy.

**Hình 2.3. Hoạt động từ giỏ hàng đến đặt đơn** — [Sơ đồ Mermaid](diagrams/fig2_3_activity_checkout_order.mmd).

**Thanh toán trực tuyến qua MoMo Merchant và VietQR [Phương án thiết kế đề xuất]**

Khi khách chọn thanh toán trực tuyến, Business Service tạo đơn ở trạng thái chờ xác nhận (`pending`) và ghi nhận trạng thái chưa thanh toán (`unpaid`). Số tiền phải trả lấy từ tổng tiền đã lưu của đơn, gồm tiền hàng và phí vận chuyển. Hai phương thức có cách xác nhận giao dịch riêng.

- **MoMo Merchant.** Business Service tạo yêu cầu thanh toán gắn với mã đơn và chuyển khách đến trang thanh toán MoMo [9]. Sau khi khách thao tác, Business Service xác minh thông báo kết quả do MoMo gửi về máy chủ (IPN) và đối chiếu mã đơn, số tiền và kết quả giao dịch trước khi ghi nhận `paid` [10]. Nếu nhận lại cùng một thông báo, hệ thống giữ nguyên trạng thái đã ghi nhận.
- **VietQR.** Storefront hiển thị mã VietQR theo đơn, gồm thông tin tài khoản nhận, số tiền và nội dung chuyển khoản có mã đơn. Khách quét mã bằng ứng dụng ngân hàng và xác nhận chuyển khoản [11]. Quản trị viên đối chiếu mã đơn và số tiền với khoản thực nhận trước khi cập nhật `paid`.

Giao diện đơn hàng hiển thị trạng thái thanh toán riêng với tiến độ giao hàng. Khi đang chờ kết quả, khách có thể quay lại trang đơn hàng để theo dõi.

**Tích hợp gợi ý và làm mới mô hình**

Hình 2.4 mô tả API gợi ý theo giỏ cho khách đăng nhập. Business Service giữ thứ tự ứng viên hợp lệ từ ML và lấy giá, ảnh, tồn kho từ PostgreSQL. [Phương án thiết kế đề xuất] Kết nối API hiện có với khối hiển thị gợi ý trên trang giỏ.

- **Nổi bật và tương tự.** Nổi bật thử ML trước, sau đó xếp sản phẩm đang bán theo điểm đánh giá và ID. Tương tự dự phòng theo cùng danh mục hoặc hãng, loại sản phẩm đang xem và dùng cùng thứ tự xếp hạng từ cơ sở dữ liệu.
- **Mua kèm theo sản phẩm và theo giỏ.** API mua kèm theo một sản phẩm có thể trả rỗng. Với giỏ rỗng, API theo giỏ trả danh sách nổi bật dự phòng từ Prisma. Với giỏ có món nhưng thiếu ứng viên ML hợp lệ, API chọn ngẫu nhiên trong tập ứng viên theo danh mục liên quan. Mô hình FP-Growth loại ID đầu vào và truy vấn dự phòng loại mặt hàng đã có trong giỏ.
- **Cá nhân hóa.** Business Service kiểm tra lượt xem trong 30 ngày. Khi thiếu lượt xem gần đây, hệ thống bỏ qua ML và thử tiêu chí sở thích, sau đó dùng danh sách nổi bật nếu không dùng được sở thích. Khi có lịch sử, hệ thống thử ML trước. Cold start (thiếu dữ liệu để cá nhân hóa), lỗi hoặc danh sách ứng viên không dùng được dẫn tới cùng thứ tự dự phòng.

Hình 2.5 trình bày hai cách khởi chạy cập nhật mô hình. Quản trị viên có thể yêu cầu cập nhật ngay. Bộ lập lịch kiểm tra mỗi 60 giây và chỉ yêu cầu cập nhật tự động khi đã bật chế độ này, đến chu kỳ, không có lần cập nhật khác đang chạy và dữ liệu có thay đổi theo dấu vân tay. Lần đầu có thể chạy khi chưa có dấu vân tay để đối chiếu. Phép kiểm tra dựa trên thống kê nguồn và cấu hình biên tập nên một số chỉnh sửa tại chỗ có thể chưa được phát hiện.

Bộ huấn luyện đồng bộ dữ liệu một lần rồi huấn luyện lần lượt từng mô hình. Khi đồng bộ thất bại, hệ thống thử dùng dữ liệu sẵn có. Mỗi mô hình được ghi nhận thành công sau khi hoàn tất cả huấn luyện và nạp lại. Màn hình quản trị hiển thị tiến độ của lần cập nhật.

**Hình 2.4. Tuần tự xử lý API gợi ý theo giỏ và điểm tích hợp UI đề xuất** — [Sơ đồ Mermaid](diagrams/fig2_4_sequence_recommendation.mmd).

**Hình 2.5. Tuần tự cập nhật mô hình thủ công và tự động** — [Sơ đồ Mermaid](diagrams/fig2_5_sequence_autolearn.mmd).

## 2.4. Thiết kế dữ liệu

**Mô hình thực thể và quan hệ [Đã cài đặt]**

PostgreSQL lưu dữ liệu chia thành ba nhóm. Nhóm giao dịch liên kết tài khoản, giỏ, đơn hàng và phương thức vận chuyển. Nhóm danh mục tập trung quanh `Product`, liên kết tới danh mục, thương hiệu và các bảng chi tiết. Nhóm tương tác ghi nhận chấm sao, nhận xét, lượt xem và tập câu tìm kiếm. Hình 2.6 thể hiện toàn bộ 19 thực thể của cơ sở dữ liệu. Hình ưu tiên khóa và lực lượng quan hệ, còn Bảng 2.4 trình bày chỉ mục và ràng buộc chi tiết. `SearchSample` đứng độc lập vì nhãn ý định gắn với nội dung câu mẫu.

Mỗi người dùng có tối đa một giỏ hàng. Mỗi giỏ hàng thuộc về đúng một người dùng. Mỗi giỏ và mỗi đơn có thể chứa nhiều dòng, còn một sản phẩm có thể xuất hiện trong nhiều giỏ và nhiều đơn. Mỗi dòng thuộc về một giỏ hoặc một đơn cụ thể. Trên ERD, phía dòng đơn được biểu diễn theo khả năng của khóa ngoại trong schema. Trong nghiệp vụ, checkout chỉ tạo đơn khi giỏ có ít nhất một mặt hàng. Mỗi sản phẩm bắt buộc có một danh mục và một thương hiệu. Mỗi bảng chi tiết có `product_id` duy nhất, nên sản phẩm có thể có tối đa một bản ghi ở từng bảng chi tiết. Việc chọn đúng bảng chi tiết theo loại hàng thuộc về luồng ghi của ứng dụng.

**Hình 2.6. ERD của 19 model PostgreSQL** — [Sơ đồ Mermaid](diagrams/fig2_6_erd_core.mmd).

*Ràng buộc duy nhất theo cặp cột.* `cart_items(cart_id, product_id)`, `category_specs(category_id, key)`, `ratings(user_id, product_id)`, `reviews(user_id, product_id)` và `product_views(user_id, product_id)`. Tính duy nhất áp dụng cho cả cặp cột.

**Bảng 2.4. Từ điển dữ liệu tóm tắt**

| Nhóm | Model và bảng vật lý | Khóa chính | Dữ liệu và ràng buộc chính |
| --- | --- | --- | --- |
| Giao dịch | `User` · `users` | `id` tự tăng | `username`, `email` duy nhất. Lưu vai trò, cờ khóa, trạng thái xác thực email và băm token nghiệp vụ và sở thích JSONB. |
| Giao dịch | `Cart` · `carts` | `id` tự tăng | `user_id` duy nhất, tham chiếu `users` với `Cascade`. |
| Giao dịch | `CartItem` · `cart_items` | `id` tự tăng | `cart_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp giỏ–sản phẩm, có chỉ mục trên `cart_id`. |
| Giao dịch | `ShippingMethod` · `shipping_methods` | `id` dạng `VC-XXXX` | Tên, phí, thời gian giao dự kiến và trạng thái hoạt động. Một phương thức có thể được nhiều đơn tham chiếu. |
| Giao dịch | `Order` · `orders` | `id` tự tăng | `code` dạng `DH-XXXX` duy nhất. `user_id` dùng `Cascade`, `shipping_method_id` dùng `Restrict`. Chỉ mục theo người dùng và trạng thái. Lưu tổng tiền, địa chỉ, điện thoại và hai nhóm trạng thái. |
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

Các mã `DH`, `DG`, `NX` và `VC` lấy từ sequence PostgreSQL. Với đơn hàng, phục vụ tra cứu nghiệp vụ bằng `code` và liên kết các dòng bằng khóa chính nội bộ `id`. Đơn giữ giá trên từng dòng để việc cập nhật giá sản phẩm sau này không làm đổi giá đã ghi nhận. Ràng buộc `Restrict` bảo vệ tham chiếu từ dòng đơn tới sản phẩm và từ đơn tới phương thức vận chuyển. Cờ hoạt động giúp ẩn mặt hàng khỏi Storefront hoặc ngừng cho chọn phương thức vận chuyển trong các đơn mới.

`Rating` lưu phiếu sao và `Review` lưu nội dung nhận xét. Cả hai thao tác yêu cầu sản phẩm thuộc đơn đã giao. Khi gửi nhận xét, hệ thống lưu nội dung và cập nhật phiếu sao trong cùng giao dịch. Việc cập nhật điểm tổng hợp được tuần tự hóa theo sản phẩm để hạn chế sai lệch khi nhiều người đánh giá đồng thời.

Thiết kế thông số tách định nghĩa trường ở `CategorySpec` khỏi giá trị của từng sản phẩm. Định nghĩa cung cấp nhãn, kiểu dữ liệu, tùy chọn và thứ tự hiển thị cho màn hình quản trị. `Product.specs` hỗ trợ các giá trị mở rộng. Năm bảng chi tiết giữ các thuộc tính ổn định cần truy vấn bằng cột cụ thể, chẳng hạn `mice.weight_g` hoặc `keyboards.has_hotswap`. Hợp đồng truy vấn và luồng ghi phải kiểm tra cách một thuộc tính được ánh xạ trước khi dùng nó làm điều kiện tìm kiếm.

**Dữ liệu tương tác và kho dẫn xuất của ML**

`ProductView` là dữ liệu tổng hợp theo khách và sản phẩm, thích hợp để tìm các mặt hàng được quan tâm gần đây. Chính sách dọn dữ liệu dùng `updated_at`, giới hạn 30 ngày và tối đa 100 sản phẩm mỗi khách. Sở thích khai báo được lưu ở `users.recommendation_preferences` cùng `preferences_completed_at` để hỗ trợ khách mới. Dòng đơn là nguồn của bài toán mua kèm, còn câu mẫu có nhãn là nguồn của bộ phân loại ý định. Chương 3 trình bày cách các nguồn này được chuyển thành đặc trưng.

Ngoài dữ liệu nghiệp vụ trong PostgreSQL, ML Service lưu các tập dữ liệu dẫn xuất dạng CSV và cấu hình gồm lịch tự học, luật nổi bật, mẫu mua kèm và dấu vân tay dữ liệu. Một số tác vụ huấn luyện có thể dùng lại dữ liệu CSV sẵn có khi nguồn cơ sở dữ liệu tạm thời gián đoạn.

**[Phương án thiết kế đề xuất]** Có thể bổ sung `ml_telemetry_logs` cho mã yêu cầu, endpoint, phiên bản mô hình, nguồn trả kết quả và thời gian xử lý. Bảng `recommendation_impressions` có thể ghi ngữ cảnh hiển thị, danh sách ID được gợi ý và biến thể thử nghiệm. Sự kiện mở hoặc thêm vào giỏ liên kết với lần hiển thị để tính chỉ số theo đúng mẫu số. Lược đồ đề xuất nằm ngoài 19 model hiện hành.

## 2.5. Thiết kế kiến trúc hệ thống và môi trường triển khai

**Kiến trúc ba dịch vụ [Đã cài đặt]**

**Bảng phụ · Trách nhiệm của ba dịch vụ**

| Thành phần | Trách nhiệm | Giao tiếp |
| --- | --- | --- |
| Frontend · Next.js App Router | Dựng Storefront và Admin, xử lý phiên và hiển thị sản phẩm, trạng thái gợi ý, tác vụ vận hành. | Gọi Business Service để đọc danh mục và thực hiện các thao tác gắn với phiên đăng nhập. |
| Business Service · Express và Prisma | Xác thực, phân quyền, giao dịch, giá, tồn kho, đơn hàng, quản lý danh mục. Ánh xạ kết quả ML về đối tượng sản phẩm nghiệp vụ. | Đọc và ghi PostgreSQL. Gọi ML qua HTTP nội bộ. Truy vấn danh mục dự phòng theo chức năng. |
| ML Service · FastAPI | Phân tích truy vấn, tạo ứng viên và điểm xếp hạng, huấn luyện nền và nạp mô hình. | Trong thiết kế triển khai, đọc PostgreSQL bằng vai trò được cấp quyền `SELECT`. Ghi CSV, cấu hình ML và tệp mô hình tại kho tệp của dịch vụ. |

**Hình 2.7. Kiến trúc dịch vụ và quyền truy cập PostgreSQL** — [Sơ đồ Mermaid](diagrams/fig2_7_system_architecture.mmd).

Business Service phân quyền và chịu trách nhiệm về tính nhất quán của dữ liệu hiển thị. Với gợi ý, giao diện nhận sản phẩm sau khi service dùng ID từ ML để truy vấn lại danh mục. Với tìm kiếm, FastAPI trả ý định và ràng buộc, còn Express dựng truy vấn Prisma. Sự tách biệt này giúp giá, ảnh và tồn kho vẫn có thể được cập nhật ngay cả khi mô hình dùng một ảnh chụp dữ liệu cũ hơn. Khi suy luận không khả dụng, Express có thể chuyển sang dữ liệu danh mục phù hợp với luồng, trong khi API giao dịch giữ đường truy cập PostgreSQL riêng.

**Môi trường triển khai cục bộ**

Ba dịch vụ chạy trong các tiến trình độc lập. Frontend sử dụng Next.js, Business Service sử dụng Express và Prisma, còn dịch vụ mô hình chạy FastAPI [6]–[8]. Cơ sở dữ liệu PostgreSQL có thể đặt cùng máy chủ hoặc sử dụng dịch vụ được quản lý.

Business Service đọc và ghi dữ liệu nghiệp vụ. ML Service sử dụng tài khoản chỉ đọc để lấy dữ liệu cho huấn luyện. Trong môi trường cục bộ, ML Service lắng nghe trên địa chỉ nội bộ và nhận yêu cầu qua Business Service.

**Triển khai tri thức**

Bảng dưới đây đối chiếu ba hướng triển khai tri thức [1] với cách phân chia trách nhiệm giữa trình duyệt, dịch vụ nghiệp vụ và dịch vụ mô hình trong Gear Shop.

**Bảng phụ · Ba hướng triển khai tri thức**

| Hướng triển khai | Đối chiếu với Gear Shop |
| --- | --- |
| Đóng gói tri thức lên máy khách | **Không áp dụng cho mô hình.** Trình duyệt nhận danh sách sản phẩm, phản hồi diễn giải và trạng thái qua HTTP. Mô hình và dữ liệu huấn luyện được giữ ở ML Service. |
| Sao chép tri thức lên máy chủ và khởi động lại | **Áp dụng một phần.** Lúc khởi động, ML Service nạp tệp đang có. Các lần cập nhật nền về sau có thể nạp lại từng mô hình ngay trong tiến trình. |
| Phân vùng giữa máy khách, dịch vụ và back-end | **Áp dụng.** Frontend thu nhận ngữ cảnh và trình bày kết quả. Business Service nắm quy tắc giao dịch và truy vấn dữ liệu hiện hành. ML Service quản lý vòng đời mô hình và suy luận. Đây là cách tổ chức hiện hành. |

**Hình 2.8. Đường triển khai tri thức từ dữ liệu đến phục vụ** — [Sơ đồ Mermaid](diagrams/fig2_8_knowledge_deployment.mmd).

Dữ liệu nghiệp vụ và cấu hình do quản trị viên biên tập được đồng bộ thành các tập dữ liệu huấn luyện. Mỗi mô hình có tệp riêng và thông tin phiên bản, nguồn dữ liệu, thời điểm cập nhật hoặc chỉ số liên quan. Khi huấn luyện thành công, ML Service nạp lại từng mô hình và ghi nhận trạng thái. [Phương án thiết kế đề xuất] Bổ sung bước đánh giá chất lượng trước khi phát hành và cơ chế khôi phục phiên bản ổn định.

Bảng 2.5 gắn năm yếu tố kiểm soát khi thực thi [1] với các tín hiệu và quyết định trong Gear Shop.

**Bảng 2.5. Năm yếu tố kiểm soát khi thực thi**

| Yếu tố | Tín hiệu trong Gear Shop | Quyết định thiết kế |
| --- | --- | --- |
| 1. Trạng thái hệ thống tại một thời điểm | Trạng thái kết nối ML Service, tình trạng tệp mô hình, trạng thái nạp từng mô hình và tồn kho hiện hành. | Kiểm tra khả năng phục vụ và dùng phương án dự phòng nếu suy luận gián đoạn. Lọc sản phẩm ngừng bán, hiển thị tình trạng còn hàng và kiểm tra tồn kho khi đặt đơn. |
| 2. Thuộc tính nội dung tương tác | Danh mục, thương hiệu, năm bảng chi tiết, `specs` JSONB và định nghĩa `CategorySpec`. | Chỉ áp dụng bộ lọc vào thuộc tính có ánh xạ trong nghiệp vụ. Hiển thị thông số giúp người mua tự đối chiếu. |
| 3. Lịch sử tương tác | `product_views`, `order_items`, `ratings` và các trạng thái đơn liên quan. | Dùng lượt xem cho hồ sơ cá nhân, dòng đơn đủ điều kiện cho mua kèm và thống kê đánh giá cho xếp hạng nổi bật. Áp dụng cửa sổ giữ lượt xem. |
| 4. Thuộc tính người dùng | Vai trò, cờ khóa, trạng thái phiên và sở thích nhận từ khai báo. | Kiểm tra quyền từ DB trước thao tác quản trị. Dùng sở thích cho gợi ý khi dữ liệu hành vi còn ít và chỉ ghi lịch sử với danh tính hợp lệ. |
| 5. Chỉ số cảm biến hoặc tín hiệu ngữ cảnh | Ứng dụng web dùng slug danh mục, ID trong giỏ, tham số lọc và trạng thái phản hồi HTTP. | Các tín hiệu này cho biết ngữ cảnh thao tác mà không cần thiết bị đo vật lý. Hệ thống chọn phạm vi gợi ý theo màn hình và giỏ hiện hành. Giới hạn thời gian chờ lời gọi nội bộ để tránh giữ yêu cầu mua sắm quá lâu vì suy luận. |

## 2.6. Thiết kế giao diện người dùng

**Nguyên tắc bố cục**

Storefront dùng nền sáng, điểm nhấn xanh và các bề mặt tối có chủ đích cho Hero hoặc dải tìm kiếm. Nội dung ưu tiên ảnh thật của danh mục, tên, giá, tình trạng hàng và thông số. Giao diện quản trị dùng tên tác vụ tiếng Việt theo nghiệp vụ cửa hàng. Các màn hình ML diễn đạt hành động bằng “Tự động học”, “Dạy gợi ý” và “Cập nhật gợi ý ngay” để quản trị viên làm việc qua biểu mẫu và trạng thái trên màn hình.

**Wireframe Storefront [Đã cài đặt]**

**Bảng phụ · Wireframe Storefront**

| Màn hình | Bố cục và điểm hiển thị | Hành động và phản hồi |
| --- | --- | --- |
| Trang chủ `/` | Header, Hero, điều hướng danh mục, khối Gear nổi bật, dải tìm kiếm thông minh và khối gợi ý theo người dùng khi phù hợp. | Mở danh mục, nhập câu tìm kiếm hoặc mở thẻ sản phẩm. Hero ưu tiên danh sách gợi ý và bổ sung ứng viên nổi bật khi thiếu. Các khối sản phẩm bên dưới loại ID đã hiển thị ở khối trước. Luồng khai báo sở thích bắt đầu sau xác thực với tài khoản chưa hoàn tất onboarding hoặc từ hồ sơ khi hiện lời mời. |
| Danh mục `/danh-muc/[slug]` và tìm kiếm `/san-pham` | Bộ lọc danh mục và thuộc tính, số kết quả, sắp xếp, lưới thẻ, gợi ý trên banner và khối nổi bật theo phạm vi danh mục. Khi dùng tìm kiếm thông minh, dòng diễn giải gần đầu vùng kết quả tóm tắt các điều kiện đã trích. | Khách sửa truy vấn, thay tiêu chí hoặc đặt lại bộ lọc. Kết quả rỗng có liên kết đặt lại. Lỗi tải dữ liệu có thông báo riêng. |
| Sở thích `/so-thich` | Biểu mẫu cho danh mục quan tâm, ngân sách và thuộc tính phù hợp với lựa chọn. | Khách lưu thông tin để dùng cho gợi ý và tìm sản phẩm theo nhu cầu. |
| Chi tiết `/san-pham/[id]` | Ảnh, giá, trạng thái hàng và thao tác mua ở vùng chính. Phần nội dung có thông số và nhận xét. Khối tương tự đặt bên cạnh trên màn hình rộng, khối mua kèm hoặc sản phẩm khác nằm về cuối trang khi có dữ liệu. | Khách đọc thông số, mở sản phẩm tương tự hoặc thêm vào giỏ. Nếu mua kèm rỗng, trang thử lấy gợi ý khác, bỏ sản phẩm đang xem và các ID đã có ở khối tương tự, rồi đổi tiêu đề khi có kết quả. Cả chấm sao và nhận xét cần đơn đã giao. |
| Giỏ `/gio-hang` | Danh sách mặt hàng, điều chỉnh số lượng và tóm tắt tiền. | Đổi số lượng, bỏ món và tiếp tục thanh toán. Trạng thái giỏ rỗng cho phép trở lại danh mục. |
| Thanh toán `/thanh-toan` | Khối địa chỉ, số điện thoại, phương thức vận chuyển, thanh toán COD và tóm tắt đơn. | Khách đăng nhập gửi đơn và được chuyển tới `/don-hang` khi thành công. Lỗi đặt hàng hiển thị cạnh biểu mẫu. [Phương án thiết kế đề xuất] Thêm lựa chọn MoMo Merchant và VietQR. Tùy lựa chọn, giao diện mở trang thanh toán MoMo hoặc hiển thị mã VietQR và số tiền của đơn. |

Để tìm chuột không dây dưới một triệu đồng, khách có thể nhập “chuột không dây dưới 1 triệu”. Khi hệ thống nhận diện đủ điều kiện, dòng diễn giải phía trên lưới kết quả hiển thị danh mục chuột, kết nối không dây và mức giá tối đa 1.000.000 đồng. Nếu thấy mức giá quá thấp, khách có thể sửa truy vấn thành “chuột không dây dưới 1,2 triệu” và tìm lại. Khi không có sản phẩm phù hợp, giao diện hiển thị 0 sản phẩm và đưa ra liên kết đặt lại bộ lọc. [Phương án thiết kế đề xuất] Hiển thị từng điều kiện dưới dạng nút để khách có thể bỏ riêng điều kiện về giá hoặc kết nối. Giao diện cũng có thể bổ sung thông báo riêng cho truy vấn ngoài phạm vi.

**Wireframe Admin ML [Đã cài đặt]**

**Bảng phụ · Wireframe Admin ML**

| Vùng màn hình | Thành phần | Thao tác và trạng thái |
| --- | --- | --- |
| `/admin/ml` · Tự động học | Trạng thái kết nối, công tắc tự học, chọn chu kỳ, nút cập nhật và thẻ tiến độ. | Chu kỳ UI có các lựa chọn 6, 12 và 24 giờ, đồng thời hiển thị chu kỳ khác đang lưu nếu có. Nút cập nhật bị khóa khi ngoại tuyến hoặc khi đang thực thi. Giao diện tải lại trạng thái công việc khoảng 2,5 giây một lần trong lúc cập nhật. |
| `/admin/ml/day-goi-y` · Mua kèm | Bộ tìm và chọn sản phẩm, danh sách mẫu đã lưu. | Chọn ít nhất hai sản phẩm, lưu mẫu hoặc xóa mẫu cũ. |
| `/admin/ml/day-goi-y` · Nổi bật | Các trường ngưỡng đánh giá, ngưỡng số lượng bán và phần điều chỉnh theo sản phẩm. | Lưu ngưỡng hoặc thêm, bỏ lựa chọn ưu tiên cho mặt hàng. |
| `/admin/ml/day-goi-y` · Tìm kiếm | Trường nhập câu mẫu, chọn nhãn ý định và danh sách các mẫu. | Quản trị viên thêm hoặc xóa ví dụ tiếng Việt. Biểu mẫu hiển thị lỗi khi dữ liệu không hợp lệ hoặc thao tác không thành công. |

Khu vực quản trị yêu cầu quyền quản trị. Hai màn hình ML cho phép quản trị viên chỉnh dữ liệu mẫu và theo dõi các lần cập nhật mô hình.

**[Phương án thiết kế đề xuất]** Trang giỏ hàng có thể đặt khối mua kèm dưới danh sách mặt hàng và dùng API gợi ý theo giỏ hiện có cho khách đã đăng nhập. Khối này có thể ẩn khi API trả rỗng. Trong `/admin/ml`, có thể đặt một vùng giám sát bên dưới trạng thái cập nhật. Hàng trên của wireframe hiển thị tình trạng gần nhất và thời điểm tổng hợp. Phần chính lọc theo chức năng và khoảng thời gian, trình bày tỷ lệ dự phòng, số sự kiện hiển thị gợi ý và độ trễ p95. Khi chưa thu thập đủ dữ liệu, khung hiển thị trạng thái thiếu dữ liệu để quản trị viên biết giới hạn của chỉ số. Hình 2.9 dùng liên kết nét đứt cho hai vùng đề xuất.

**Hình 2.9. Bản đồ màn hình Storefront và Admin ML** — [Sơ đồ Mermaid](diagrams/fig2_9_ui_wireframe_map.mmd).
