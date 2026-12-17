# CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

Chương này phân tích yêu cầu và thiết kế hệ thống bán phụ kiện máy tính Gear Shop, từ danh mục, giỏ hàng và đơn hàng đến các điểm tích hợp tìm kiếm thông minh và gợi ý. Các chức năng hiện hành được đối chiếu với mã nguồn trên nhánh `docs/report`. Chương 3 tiếp tục phân tích thiết kế trải nghiệm thông minh, mô hình và quy trình vận hành tri thức.

## 2.1. Xác định mục tiêu hệ thống

**Mục tiêu nghiệp vụ**

Người mua phụ kiện máy tính thường phải đối chiếu đồng thời khoảng giá, công dụng và thông số kỹ thuật. Chẳng hạn, với nhu cầu tìm chuột không dây dưới một mức giá, danh mục và khoảng giá xác định tập ứng viên, còn kiểu kết nối quyết định sản phẩm có đáp ứng đúng nhu cầu hay không. Gear Shop hỗ trợ chuyển nhu cầu đó thành điều kiện truy vấn danh mục và hiển thị giá, thông số, trạng thái còn hàng để người mua tự kiểm tra.

Cửa hàng cũng cần giúp người mua khám phá sản phẩm thay thế và phụ kiện mua kèm ở đúng thời điểm. Sản phẩm tương tự có ích khi khách đang so sánh hoặc sản phẩm đang xem đã hết hàng. Trang chi tiết có vùng mua kèm. [Phương án thiết kế đề xuất] Kết nối API gợi ý theo giỏ vào trang giỏ hàng để khách cân nhắc cùng các món đã chọn. Tỷ lệ thêm vào giỏ, tỷ lệ chuyển đổi và giá trị đơn hàng là các mục tiêu nghiệp vụ cần đo sau khi có dữ liệu phơi nhiễm gợi ý. Báo cáo chưa có số đo chứng minh các chỉ số này đã cải thiện.

**Mục tiêu người dùng và cách kiểm chứng**

Khách mua cần tìm theo từ khóa hoặc câu tiếng Việt, so sánh thông số, xem phương án thay thế và hoàn tất đơn hàng với giá và tồn kho do hệ thống nghiệp vụ xác nhận. Khách đăng nhập có thể khai báo sở thích để nhận gợi ý khi lịch sử xem còn ít. Quản trị viên cần chỉnh thông số danh mục, bổ sung mẫu tìm kiếm hoặc mua kèm, điều chỉnh quy tắc nổi bật và theo dõi lần cập nhật gợi ý qua giao diện vận hành.

Theo C3 Phần 1, slide 6–7, một mục tiêu hiệu quả cần nêu rõ kết quả mong muốn, khả thi với nguồn lực hiện có và cho phép kiểm tra bằng quan sát hoặc đo lường. Bảng 2.1 gắn từng mục tiêu với chức năng và cách đánh giá. Các phép đo so sánh, đo chuyển đổi và đo độ trễ dưới tải là kế hoạch đánh giá.

**Bảng 2.1. Ma trận mục tiêu nghiệp vụ và mục tiêu người dùng**

| Mục tiêu | Kết quả mong muốn | Căn cứ khả thi | Cách kiểm chứng |
| --- | --- | --- | --- |
| Tìm đúng thiết bị với ít thao tác hơn | Khách tìm được ứng viên đáp ứng điều kiện giá và thuộc tính đã nêu. | Danh mục có bộ lọc, API tìm kiếm thông minh phân tích câu và Business Service đối chiếu điều kiện với PostgreSQL. | Dùng cùng bộ tác vụ để so thời gian tìm được sản phẩm phù hợp, số lần sửa truy vấn và tỷ lệ hoàn thành. Nhóm đối chứng chỉ dùng API danh mục, vì màn hình tìm thường hiện có thể tự gọi tìm kiếm thông minh khi không có kết quả. |
| Hỗ trợ so sánh và mua kèm | Khách có lựa chọn thay thế khi xem chi tiết và có thể thêm phụ kiện phù hợp từ giỏ hàng. | Trang chi tiết có các vị trí tương tự và mua kèm. Business Service đã có API cho gợi ý theo giỏ để tích hợp ở bước tiếp theo. | Quan sát tỷ lệ mở sản phẩm từ gợi ý và tỷ lệ thêm vào giỏ trên số lượt khối gợi ý được hiển thị. |
| Tăng hiệu quả kinh doanh từ gợi ý | Cải thiện tỷ lệ đặt hàng và giá trị đơn hàng trung bình trong điều kiện có thể so sánh. | Điểm đặt gợi ý và luồng giao dịch đã có. [Phương án thiết kế đề xuất] Bổ sung sự kiện phơi nhiễm và chia nhóm thử nghiệm để đánh giá tác động. | Đo số đơn chia số phiên đủ điều kiện và tổng giá trị đơn chia số đơn theo từng nhóm. |
| Duy trì chức năng mua sắm khi ML gián đoạn | Khách tiếp tục duyệt, tìm hoặc đặt hàng khi phân hệ thông minh gặp sự cố. | Lệnh gọi suy luận có timeout mặc định 1.200 ms. Các luồng phù hợp dùng dữ liệu danh mục dự phòng hoặc trả danh sách gợi ý rỗng để giao diện tiếp tục hiển thị. | Tắt ML hoặc mô phỏng timeout, kiểm tra dữ liệu dự phòng, trạng thái checkout và đo riêng thời gian phản hồi đầu cuối. |
| Cho phép quản trị viên điều chỉnh tri thức | Quản trị viên bổ sung mẫu hoặc quy tắc, lưu cấu hình và quan sát kết quả cập nhật. | Có hai màn hình Tự động học và Dạy gợi ý, có kiểm tra quyền quản trị. | Giao tác vụ thêm mẫu, sửa chu kỳ và chạy cập nhật. Ghi tỷ lệ hoàn thành, số thao tác và phản hồi giao diện. |

Khoảng 1.200 ms là giới hạn chờ mặc định cho một lời gọi suy luận nội bộ. Thời gian khách quan sát còn gồm xác thực, truy vấn Prisma, truyền HTTP và dựng giao diện. Việc đặt mục tiêu độ trễ đầu cuối cần dựa trên phép đo ở môi trường triển khai.

## 2.2. Đặc tả yêu cầu hệ thống

**Yêu cầu chức năng [Đã cài đặt]**

**Bảng phụ · Danh mục yêu cầu chức năng**

| Mã | Nhóm | Yêu cầu và hành vi quan sát được |
| --- | --- | --- |
| FR-01 | Xác thực và tài khoản | Người dùng có thể đăng ký, đăng nhập, quản lý hồ sơ, đổi hoặc đặt lại mật khẩu và xác thực email. Frontend duy trì phiên bằng cookie `gear_token` dạng `HttpOnly`. Route yêu cầu xác thực kiểm tra lại vai trò và cờ khóa tài khoản trong DB. |
| FR-02 | Sở thích | Khách đăng nhập chọn danh mục, ngân sách và thuộc tính được hỗ trợ trong `/so-thich`. Business Service kiểm tra và lưu tiêu chí, phục vụ truy vấn sản phẩm phù hợp và gợi ý khi thiếu lịch sử. |
| FR-03 | Danh mục và thông số | Khách tra cứu theo danh mục, thương hiệu và thuộc tính. Dữ liệu mẫu tổ chức theo chín danh mục. Admin quản lý định nghĩa `CategorySpec` theo danh mục, trong khi sản phẩm có `specs` JSONB và các bảng chi tiết theo loại phục vụ thông số có cấu trúc. |
| FR-04 | Giỏ hàng | Khách có thể điều chỉnh số lượng hoặc bỏ sản phẩm trước khi checkout. API gợi ý theo giỏ dùng mã sản phẩm trong giỏ và loại các sản phẩm khách đã chọn. Giỏ vãng lai lưu trong `localStorage`. Sau đăng nhập, ứng dụng gửi các dòng giỏ cục bộ lên API giỏ và tải lại dữ liệu máy chủ. |
| FR-05 | Đặt hàng và thanh toán | Khách đăng nhập chọn phương thức giao hàng. Storefront dùng COD, còn Business API hỗ trợ cả COD và chuyển khoản. Giao dịch kiểm tra giỏ, vận chuyển, mặt hàng và tồn kho. Tổng tiền bằng tổng đơn giá nhân số lượng cộng phí vận chuyển. Hệ thống lưu giá lúc đặt và dọn giỏ khi tạo đơn thành công. Trạng thái giao hàng và trạng thái thanh toán được theo dõi riêng. [Phương án thiết kế đề xuất] Bổ sung thanh toán trực tuyến qua MoMo Merchant và chuyển khoản bằng VietQR. |
| FR-06 | Vòng đời đơn | Luồng chính là `pending → confirmed → shipping → delivered`. Chuyển sang `cancelled` chịu quy tắc theo trạng thái và vai trò. Khách chỉ hủy đơn của mình ở trạng thái `pending`. Admin có thể hủy đơn đang `pending` hoặc `confirmed`. Thao tác hủy thành công hoàn lại tồn kho trong giao dịch. |
| FR-07 | Chấm sao và nhận xét | Cả chấm sao và viết nhận xét đều yêu cầu khách có đơn chứa sản phẩm đã `delivered`. Gửi nhận xét cần điểm nguyên từ 1 đến 5 và nội dung chữ. Chấm sao riêng chỉ cần điểm. Chấm sao và nhận xét có khóa duy nhất theo cặp khách–sản phẩm. Cập nhật điểm tổng hợp dùng khóa dòng sản phẩm. |
| FR-08 | Ghi nhận lượt xem | Endpoint lượt xem yêu cầu đăng nhập. Hệ thống gom số lần xem theo cặp người dùng–sản phẩm và duy trì lịch sử trong cửa sổ 30 ngày, tối đa 100 sản phẩm mỗi người. |
| FR-09 | Tìm kiếm thông minh | Nhận câu tiếng Việt, hỏi ML về ý định và ràng buộc, sau đó tìm sản phẩm đang bán bằng Prisma. Khi ML lỗi, Business Service tìm dự phòng theo tên hoặc hãng. Khi ML phân loại ngoài phạm vi, hệ thống thử khớp từng từ trước khi trả rỗng. Tiêu chí sở thích đã cấu trúc được truy vấn trực tiếp. |
| FR-10 | Gợi ý tương tự và mua kèm | Trang chi tiết xem được sản phẩm tương tự và các mục mua kèm. Business Service có API đề xuất theo các mặt hàng trong giỏ cho khách đăng nhập. [Phương án thiết kế đề xuất] Gắn phản hồi của API vào trang giỏ hàng. |
| FR-11 | Nổi bật và cá nhân hóa | Trang chủ hiển thị nhóm nổi bật. Với khách đăng nhập, hệ thống ưu tiên mô hình cá nhân hóa khi có lịch sử đủ điều kiện, sau đó cân nhắc sở thích đã khai báo hoặc danh sách nổi bật dự phòng. |
| FR-12 | Quản trị | Admin quản lý sản phẩm, danh mục, thông số động, thương hiệu, đơn hàng, khách hàng, nhận xét và vận chuyển. Trong phân hệ ML, admin cấu hình Tự động học, theo dõi tiến độ và biên tập ba nhóm dữ liệu Dạy gợi ý. |

**Yêu cầu phi chức năng**

- **NFR-01 · Tính sẵn sàng và giới hạn chờ [Đã cài đặt].** Business Service giới hạn lời gọi suy luận bằng `ML_TIMEOUT_MS`, mặc định 1.200 ms. Khi ML không sử dụng được, các luồng tìm kiếm, nổi bật, tương tự, gợi ý theo giỏ và cá nhân hóa có cách trả kết quả từ danh mục phù hợp. Riêng API mua kèm theo sản phẩm có thể trả rỗng, để trang chi tiết hiển thị nhóm sản phẩm thay thế hoặc ẩn khối. Checkout truy cập dữ liệu nghiệp vụ trực tiếp.
- **NFR-02 · Xác thực và phân quyền [Đã cài đặt].** Mật khẩu được băm bằng bcrypt với cấu hình mặc định 10 vòng bcrypt. Next.js giữ JWT trong cookie `HttpOnly` và chuyển tiếp Bearer token từ phía máy chủ. Express xác minh JWT, đọc lại vai trò và cờ khóa từ PostgreSQL, rồi kiểm tra quyền trên endpoint quản trị. Các route quản trị FastAPI kiểm tra header `X-Internal-Token` khi cấu hình token nội bộ. Thiết kế triển khai yêu cầu cấp vai trò chỉ đọc cho ML. Các truy vấn nguồn dùng `commit=False`. Quyền `SELECT` thực tế cần xác nhận tại cơ sở dữ liệu triển khai.
- **NFR-03 · Toàn vẹn [Đã cài đặt].** Checkout và hủy đơn cập nhật dữ liệu liên quan trong giao dịch. Trừ kho có điều kiện theo số lượng còn lại. Giá trong dòng đơn được chụp tại thời điểm đặt. Rating lấy khóa dòng sản phẩm trước khi ghi phiếu và tính lại số phiếu, điểm tổng hợp.
- **NFR-04 · Khả năng sử dụng [Đã cài đặt].** Admin ML có điều khiển theo tác vụ cửa hàng, trạng thái cập nhật và thông báo lưu hoặc lỗi. Trang tìm kiếm trình bày cách hiểu truy vấn và cho phép khách quay lại bộ lọc danh mục. Giá và tồn kho có cùng nguồn nghiệp vụ trên Storefront.
- **NFR-05 · Quan sát và hạn chế lạm dụng [Phương án thiết kế đề xuất].** Ghi nhận thời gian xử lý từng yêu cầu và tính p95/p99 theo endpoint. Để đánh giá trải nghiệm người dùng, đo riêng độ trễ đầu cuối từ lúc người dùng gửi truy vấn đến khi giao diện hiển thị kết quả. Theo dõi tỷ lệ dùng phương án dự phòng và dấu hiệu thay đổi trong phân bố dữ liệu. Giới hạn tần suất ghi lượt xem và theo dõi tương tác bất thường trước khi dùng dữ liệu để huấn luyện. Đặt ngưỡng cảnh báo sau khi có số liệu đường cơ sở.

**Quản lý các ràng buộc vận hành**

**Bảng 2.2. Đối chiếu bảy ràng buộc trong C3 Phần 1, slide 21–22**

| Ràng buộc | Thiết kế Gear Shop | Điều kiện cần theo dõi |
| --- | --- | --- |
| 1. Phù hợp CPU và RAM sẵn có | Mô hình cổ điển chạy CPU. Năm tệp `.joblib` của bản mẫu có tổng dung lượng 11.125.271 byte (khoảng 11,1 MB) theo kích thước tệp trên nhánh `docs/report`. | Kích thước tệp chỉ phản ánh dung lượng trên đĩa. Đo RAM của tiến trình và độ trễ khi huấn luyện nền trùng thời điểm phục vụ. |
| 2. Tri thức đủ gọn để phân phối | Mỗi mô hình có tệp `.joblib` và manifest, lưu tại ML Service. Từng tệp được thay thế nguyên tử, sau đó `ModelStore` nạp lại mô hình tương ứng. | Kiểm tra phiên bản thư viện, tình trạng tệp và kết quả nạp của từng mô hình. |
| 3. Dữ liệu đầu vào có sẵn khi chạy | `product_id` đến từ trang chi tiết, giỏ hoặc danh mục. `user_id` lấy từ phiên đã xác thực. Câu truy vấn do khách nhập. | Đối chiếu định danh, kiểu dữ liệu và đặc trưng giữa tập huấn luyện và suy luận. Xử lý trường hợp khách chưa đăng nhập, giỏ rỗng, lịch sử ít hoặc ID từ mô hình đã cũ. |
| 4. Chi phí vòng đời hợp lý | Dữ liệu nghiệp vụ ở PostgreSQL. Bộ huấn luyện dùng các CSV dẫn xuất thống nhất theo từng bài toán. Môi trường mẫu sử dụng CPU và ba dịch vụ độc lập. | Tính thêm chi phí vận hành DB, lưu tệp và đối soát dữ liệu khi danh mục mở rộng. |
| 5. Duy trì khi thay đổi nhân sự và hạn chế sai sót | Cấu hình quản trị được nhập qua biểu mẫu. Các lớp Zod và Pydantic kiểm tra dữ liệu ở biên dịch vụ theo hợp đồng. Đường dự phòng giữ luồng mua sắm khi ML lỗi. | Ghi rõ cách cập nhật và nơi lưu dữ liệu để người vận hành mới tiếp quản. Câu tìm kiếm mẫu ở PostgreSQL, còn luật nổi bật và mẫu mua kèm ở `ml_curation.json`. |
| 6. Tạo tri thức đủ nhanh | Huấn luyện chạy trên luồng nền cùng tiến trình Python. AutoLearn kiểm tra chu kỳ và dấu vân tay dữ liệu (fingerprint) trước khi yêu cầu cập nhật. | Theo dõi thời gian đồng bộ và huấn luyện theo từng mô hình, nhất là khi khối lượng dữ liệu tăng. |
| 7. Độ chính xác phù hợp với tác vụ | Tìm kiếm ưu tiên ràng buộc kỹ thuật. Gợi ý hỗ trợ khám phá. Giá, tồn kho và khả năng đặt hàng lấy từ dữ liệu nghiệp vụ tại thời điểm yêu cầu. | Đánh giá ràng buộc bằng bộ truy vấn có đáp án. [Phương án thiết kế đề xuất] Đo chất lượng gợi ý theo vị trí bằng bộ đánh giá ngoại tuyến và dữ liệu phơi nhiễm. |

## 2.3. Phân tích chức năng và luồng nghiệp vụ

**Ranh giới Use Case**

Hình 2.1 nhóm các chức năng Gear Shop theo bốn mảng: mua sắm và đơn hàng, khám phá và tìm kiếm, tương tác và sở thích, quản trị và dạy gợi ý. Khách vãng lai truy cập danh mục, tìm kiếm và xem gợi ý công khai. Khách đăng nhập thực hiện thêm các thao tác gắn danh tính như đồng bộ giỏ, đặt hàng, chấm sao và khai báo sở thích. Quản trị viên vận hành cửa hàng và điều chỉnh ML. ML Service là tác nhân phụ trợ xét từ biên nghiệp vụ, và AutoLearnScheduler là tiến trình nội bộ khởi phát cập nhật theo thời gian. Thu thập telemetry và phân nhóm A/B nằm trong vùng phương án đề xuất.

**Hình 2.1. Use Case tổng quát của Gear Shop** — [Sơ đồ Mermaid](diagrams/fig2_1_usecase_overview.mmd).

**Bảng 2.3a. UC1 — Tìm kiếm sản phẩm thông minh**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách vãng lai hoặc khách đăng nhập. ML Service hỗ trợ phân tích câu. |
| Tiền điều kiện | Khách có truy vấn hợp lệ. Danh mục có thể truy vấn qua Business Service. |
| Luồng chính | 1. Khách nhập câu và mở danh sách kết quả. 2. Frontend gọi `GET /api/products/search/smart`. 3. Express gọi `POST /search/parse`. 4. TF-IDF và MultinomialNB phân loại ý định, Regex trích ràng buộc. 5. Business Service dựng `where`, truy vấn sản phẩm đang bán và trả phân trang. |
| Luồng rẽ nhánh | ML timeout hoặc lỗi thì tìm theo tên/hãng, có thể thử lọc theo từng token (từ tách từ truy vấn) trước khi dùng nguyên cụm từ. Khi ML xác định ngoài phạm vi, service thử khớp các token với tên hoặc hãng. Nếu khớp, phản hồi dùng `source: "catalog"`. Nếu không khớp, phản hồi giữ kết quả phân tích và danh sách rỗng. Với tiêu chí sở thích đã cấu trúc, service dựng bộ lọc trực tiếp. |
| Hậu điều kiện | Khách nhận danh sách và phần diễn giải truy vấn hoặc một trạng thái rỗng. Tìm kiếm chỉ đọc dữ liệu danh mục. |

**Bảng 2.3b. UC2 — Xem gợi ý cá nhân hóa, tương tự và mua kèm**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách xem chi tiết hoặc gợi ý riêng. API gợi ý theo giỏ phục vụ khách có phiên, với tích hợp giao diện ở mức thiết kế đề xuất. |
| Tiền điều kiện | Trang chi tiết có ID sản phẩm. Gợi ý theo giỏ và `for-you` nhận danh tính từ phiên đã xác thực. |
| Luồng chính | 1. Ứng dụng gọi `/api/products/:id/similar`, `/api/products/:id/bundles` hoặc `/api/recommendations/for-you` theo vị trí hiển thị. Endpoint `/api/cart/suggestions` có sẵn cho tích hợp giỏ hàng. 2. Business Service gửi ID phù hợp tới ML. 3. ML trả ứng viên và điểm. 4. Prisma lấy dữ liệu sản phẩm đang bán. 5. API giữ thứ tự ứng viên còn hợp lệ và trả thẻ sản phẩm. |
| Luồng rẽ nhánh | Tương tự dùng truy vấn theo danh mục hoặc hãng. Nếu giỏ rỗng, API theo giỏ trả danh sách nổi bật. Nếu giỏ có sản phẩm và ML không cho ứng viên dùng được, API chọn từ cùng danh mục của món đã thêm và loại các món đang có trong giỏ. Cá nhân hóa dùng sở thích hoặc nổi bật khi thiếu lịch sử, cold start hoặc lỗi. Mua kèm theo sản phẩm có thể trả rỗng để trang chi tiết cân nhắc khối sản phẩm khác. |
| Hậu điều kiện | Khách có thể tiếp tục xem, so sánh hoặc thêm mặt hàng. Giá, ảnh và tồn kho lấy từ dữ liệu danh mục vào thời điểm yêu cầu. |

**Bảng 2.3c. UC3 — Đặt hàng và đánh giá sản phẩm**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Khách đăng nhập. Admin quản lý trạng thái giao và đối soát thanh toán. |
| Tiền điều kiện | Giỏ có mặt hàng. Khách cung cấp thông tin giao nhận và chọn phương thức vận chuyển đang hoạt động. |
| Luồng chính | 1. Khách rà giỏ và dùng COD trên Storefront. Hợp đồng Business API cũng chấp nhận chuyển khoản. 2. Frontend gửi `POST /api/orders`. 3. Service kiểm tra dữ liệu và trừ kho có điều kiện trong giao dịch. 4. Hệ thống tạo đơn `pending`, lưu dòng đơn với giá lúc đặt và xóa dòng giỏ. 5. Khách theo dõi đơn. Khi có đơn chứa mặt hàng đã giao, khách có thể chấm sao qua `POST /api/products/:id/rating` hoặc gửi cả điểm và nội dung qua `POST /api/products/:id/reviews`. |
| Luồng rẽ nhánh | Giỏ rỗng, vận chuyển ngừng hoạt động, sản phẩm ngừng bán hoặc thiếu hàng làm checkout thất bại và giao dịch rollback. Hủy hợp lệ hoàn kho. Cả chấm sao lẫn nhận xét bị từ chối khi khách chưa có đơn đã giao chứa sản phẩm. [Phương án thiết kế đề xuất] Nếu khách chọn MoMo Merchant hoặc VietQR, đơn giữ trạng thái chưa thanh toán cho đến khi hệ thống xác minh giao dịch MoMo hoặc quản trị viên đối soát khoản chuyển VietQR. |
| Hậu điều kiện | Đơn và tồn kho nhất quán sau giao dịch thành công. Sau khi cập nhật đánh giá, số lượt và điểm tổng hợp phản ánh phiếu hiện tại. |

**Bảng 2.3d. UC4 — Dạy gợi ý và kích hoạt Tự động học**

| Thành phần | Đặc tả |
| --- | --- |
| Tác nhân | Quản trị viên và AutoLearnScheduler. |
| Tiền điều kiện | Quản trị viên có phiên hợp lệ. Việc chỉnh quy tắc nổi bật, lưu mẫu mua kèm và điều khiển huấn luyện cần ML Service khả dụng. |
| Luồng chính | 1. Quản trị viên mở `/admin/ml/day-goi-y` để quản lý mẫu mua kèm, quy tắc nổi bật và câu tìm kiếm mẫu. 2. Business Service thêm hoặc xóa câu tìm kiếm mẫu trực tiếp trong PostgreSQL và chuyển các thay đổi về mua kèm, quy tắc nổi bật sang ML Service. 3. Trên `/admin/ml`, quản trị viên cấu hình lịch tự động học hoặc chọn “Cập nhật gợi ý ngay”. Business Service chuyển yêu cầu này đến FastAPI. 4. Khi công việc cập nhật bắt đầu, Trainer đồng bộ CSV, huấn luyện và nạp lại từng mô hình. Giao diện định kỳ truy vấn tiến độ. |
| Luồng rẽ nhánh | Nếu ML ngoại tuyến, UI khóa thao tác tương ứng. Trainer từ chối job chồng lấn. Scheduler đợi nếu đang tắt, Trainer bận, chưa tới chu kỳ hoặc dấu vân tay đã biết giữ nguyên. Nếu chưa có dấu vân tay và các điều kiện còn lại đã đạt, Scheduler có thể chạy lần đầu. Khi đồng bộ lỗi, Trainer vẫn thử dùng CSV hiện có. Admin nhận trạng thái theo từng bước nếu huấn luyện hoặc nạp mô hình gặp lỗi. |
| Hậu điều kiện | Mẫu tìm kiếm được ghi vào PostgreSQL qua Business Service. Mẫu mua kèm, luật nổi bật và cấu hình chu kỳ nằm trong cấu hình ML. Mô hình nạp thành công được phục vụ từ `ModelStore`. |

**Luồng tìm kiếm và xử lý kết quả rỗng**

Trong Hình 2.2, Prisma dùng điều kiện từ bộ phân tích để lọc danh mục và thông số. Giá tối thiểu dùng `gte` (lớn hơn hoặc bằng), giá tối đa dùng `lte` (nhỏ hơn hoặc bằng). Nếu ML lỗi hoặc hết thời gian chờ, hệ thống tìm dự phòng theo tên hoặc hãng. Nếu ML trả ngoài phạm vi, hệ thống thử khớp từng token. Nếu khớp được sản phẩm đang bán, API trả `source: "catalog"`. Nếu không khớp, API giữ kết quả phân tích và trả danh sách rỗng.

Với ràng buộc rộng và truy vấn có từ hai token, hệ thống có thể kết hợp bộ lọc hiện tại với điều kiện tên hoặc hãng, rồi dùng lại bộ lọc ban đầu nếu cách thu hẹp không khớp. Với ràng buộc kỹ thuật cụ thể, hệ thống giữ điều kiện lọc khi không tìm được sản phẩm. `isActive` loại hàng ngừng bán. Tìm kiếm thông thường gắn cờ còn hàng, còn luồng theo sở thích thêm điều kiện `stockQuantity > 0` và bỏ qua phân tích ML.

**Hình 2.2. Hoạt động tìm kiếm thông minh** — [Sơ đồ Mermaid](diagrams/fig2_2_activity_smart_search.mmd).

**Luồng giỏ hàng, thanh toán và nguồn dữ liệu mua kèm**

Hình 2.3 thể hiện checkout hiện hành và đánh dấu vị trí đề xuất tích hợp gợi ý theo giỏ bằng nét đứt. Người dùng nhập địa chỉ, số điện thoại và chọn phương thức vận chuyển. Storefront đặt đơn theo hình thức thanh toán khi nhận hàng (COD). Business API cũng chấp nhận đơn chuyển khoản và cung cấp thông tin tài khoản ngân hàng nếu đã cấu hình. Quản trị viên có thể cập nhật trạng thái thanh toán khi đối soát. Khi tạo đơn, Business Service dùng một giao dịch để trừ tồn kho, lưu đơn và các dòng đơn, rồi xóa các mặt hàng khỏi giỏ. Tập huấn luyện mua kèm lấy các dòng đơn chưa hủy có sản phẩm đang bán khi đồng bộ dữ liệu, sau đó kết hợp mẫu được admin dạy.

**Hình 2.3. Hoạt động từ giỏ hàng đến đặt đơn** — [Sơ đồ Mermaid](diagrams/fig2_3_activity_checkout_order.mmd).

**Thanh toán trực tuyến qua MoMo Merchant và VietQR [Phương án thiết kế đề xuất]**

Khi khách chọn thanh toán trực tuyến, Business Service tạo đơn ở trạng thái chờ xác nhận (`pending`) và ghi nhận trạng thái chưa thanh toán (`unpaid`). Số tiền phải trả lấy từ tổng tiền đã lưu của đơn, gồm tiền hàng và phí vận chuyển. Hai phương thức có cách xác nhận giao dịch riêng.

- **MoMo Merchant.** Business Service tạo yêu cầu thanh toán gắn với mã đơn và chuyển khách đến trang thanh toán MoMo. Sau khi khách thao tác, Business Service xác minh thông báo kết quả do MoMo gửi về máy chủ (IPN) và đối chiếu mã đơn, số tiền và kết quả giao dịch trước khi ghi nhận `paid`. Lần xử lý lại cùng một thông báo giữ nguyên kết quả đã ghi nhận. [Tài liệu liên kết thanh toán MoMo](https://developers.momo.vn/v3/vi/docs/payment/api/collection-link/) · [Tài liệu thông báo kết quả MoMo](https://developers.momo.vn/v3/vi/docs/payment/api/result-handling/notification/)
- **VietQR.** Storefront hiển thị mã VietQR theo đơn, gồm thông tin tài khoản nhận, số tiền và nội dung chuyển khoản có mã đơn. Khách quét mã bằng ứng dụng ngân hàng và xác nhận chuyển khoản. Quản trị viên đối chiếu mã đơn và số tiền với khoản thực nhận trước khi cập nhật `paid`. [Dịch vụ chuyển nhanh bằng mã VietQR của NAPAS](https://napas.com.vn/dich-vu-chuyen-tien-nhanh-napas-247)

Giao diện đơn hàng hiển thị trạng thái thanh toán riêng với tiến độ giao hàng. Khi đang chờ kết quả, khách có thể quay lại trang đơn hàng để theo dõi.

**Tích hợp gợi ý và làm mới mô hình**

Hình 2.4 mô tả API gợi ý theo giỏ cho khách đăng nhập. Business Service giữ thứ tự ứng viên hợp lệ từ ML và lấy giá, ảnh, tồn kho từ PostgreSQL. [Phương án thiết kế đề xuất] Kết nối API này với trang giỏ qua Next.js Proxy.

- **Nổi bật và tương tự.** Nổi bật thử ML trước, sau đó xếp sản phẩm đang bán theo điểm đánh giá và ID. Tương tự dự phòng theo cùng danh mục hoặc hãng, loại sản phẩm đang xem và dùng cùng thứ tự xếp hạng từ cơ sở dữ liệu.
- **Mua kèm theo sản phẩm và theo giỏ.** API mua kèm theo một sản phẩm có thể trả rỗng. Với giỏ rỗng, API theo giỏ trả danh sách nổi bật dự phòng từ Prisma. Với giỏ có món nhưng thiếu ứng viên ML hợp lệ, API chọn ngẫu nhiên trong tập ứng viên theo danh mục liên quan. Mô hình FP-Growth loại ID đầu vào và truy vấn dự phòng loại mặt hàng đã có trong giỏ.
- **Cá nhân hóa.** Business Service kiểm tra lượt xem trong 30 ngày. Khi thiếu lượt xem gần đây, hệ thống bỏ qua ML và thử tiêu chí sở thích, sau đó dùng danh sách nổi bật nếu không dùng được sở thích. Khi có lịch sử, hệ thống thử ML trước. Cold start (thiếu dữ liệu để cá nhân hóa), lỗi hoặc danh sách ứng viên không dùng được dẫn tới cùng thứ tự dự phòng.

Hình 2.5 trình bày hai cách khởi chạy công việc nền. Scheduler mặc định kiểm tra mỗi 60 giây. Khi đã bật tự học, Trainer rảnh và tới chu kỳ, Scheduler so dấu vân tay hiện tại với bản đã lưu. Dấu vân tay dùng cấu hình biên tập và thống kê PostgreSQL, gồm số sản phẩm đang bán, đơn chưa hủy, phiếu sao, bản ghi lượt xem, câu mẫu và thời điểm tạo mới nhất của sản phẩm và đơn. Sửa dữ liệu tại chỗ có thể giữ nguyên các thống kê này. Scheduler ghi thời điểm và dấu vân tay khi khởi chạy thành công. Kết quả huấn luyện và nạp mô hình được ghi riêng theo từng đích.

Trainer đồng bộ CSV một lần trước khi huấn luyện tuần tự các mô hình. Nếu đồng bộ thất bại, Trainer thử huấn luyện bằng dữ liệu CSV sẵn có. Hệ thống chỉ ghi nhận thành công sau khi mô hình đã được huấn luyện và nạp lại. Khi công việc đang chạy và màn hình quản trị đang theo dõi, giao diện gọi `GET /api/admin/ml/train/status` khoảng mỗi 2,5 giây.

**Hình 2.4. Tuần tự xử lý API gợi ý theo giỏ và điểm tích hợp UI đề xuất** — [Sơ đồ Mermaid](diagrams/fig2_4_sequence_recommendation.mmd).

**Hình 2.5. Tuần tự cập nhật mô hình thủ công và tự động** — [Sơ đồ Mermaid](diagrams/fig2_5_sequence_autolearn.mmd).

## 2.4. Thiết kế dữ liệu

**Mô hình thực thể và quan hệ [Đã cài đặt]**

PostgreSQL lưu dữ liệu chia thành ba nhóm. Nhóm giao dịch liên kết tài khoản, giỏ, đơn hàng và phương thức vận chuyển. Nhóm danh mục tập trung quanh `Product`, liên kết tới danh mục, thương hiệu và các bảng chi tiết. Nhóm tương tác ghi nhận chấm sao, nhận xét, lượt xem và tập câu tìm kiếm. Hình 2.6 thể hiện toàn bộ 19 model trong `schema.prisma`. Hình ưu tiên khóa và lực lượng quan hệ, còn Bảng 2.4 trình bày chỉ mục và ràng buộc chi tiết. `SearchSample` đứng độc lập vì nhãn ý định gắn với nội dung câu mẫu.

Mỗi người dùng có tối đa một giỏ hàng. Mỗi giỏ hàng thuộc về đúng một người dùng. Mỗi giỏ và mỗi đơn có thể chứa nhiều dòng, còn một sản phẩm có thể xuất hiện trong nhiều giỏ và nhiều đơn. Mỗi dòng thuộc về một giỏ hoặc một đơn cụ thể. Trên ERD, phía dòng đơn được biểu diễn theo khả năng của khóa ngoại trong schema. Trong nghiệp vụ, checkout chỉ tạo đơn khi giỏ có ít nhất một mặt hàng. Mỗi sản phẩm bắt buộc có một danh mục và một thương hiệu. Mỗi bảng chi tiết có `product_id` duy nhất, nên sản phẩm có thể có tối đa một bản ghi ở từng bảng chi tiết. Việc chọn đúng bảng chi tiết theo loại hàng thuộc về luồng ghi của ứng dụng.

**Hình 2.6. ERD của 19 model PostgreSQL** — [Sơ đồ Mermaid](diagrams/fig2_6_erd_core.mmd).

*Ràng buộc duy nhất theo cặp cột.* `cart_items(cart_id, product_id)`, `category_specs(category_id, key)`, `ratings(user_id, product_id)`, `reviews(user_id, product_id)` và `product_views(user_id, product_id)`. Tính duy nhất áp dụng cho cả cặp cột.

**Bảng 2.4. Từ điển dữ liệu tóm tắt**

| Nhóm | Model và bảng vật lý | Khóa chính | Dữ liệu và ràng buộc chính |
| --- | --- | --- | --- |
| Giao dịch | `User` · `users` | `id` tự tăng | `username`, `email` duy nhất. Lưu vai trò, cờ khóa, trạng thái xác thực email và băm token nghiệp vụ và sở thích JSONB. |
| Giao dịch | `Cart` · `carts` | `id` tự tăng | `user_id` duy nhất, tham chiếu `users` với `Cascade`. |
| Giao dịch | `CartItem` · `cart_items` | `id` tự tăng | `cart_id` và `product_id` dùng `Cascade`. Duy nhất theo cặp giỏ–sản phẩm, có chỉ mục trên `cart_id`. |
| Giao dịch | `ShippingMethod` · `shipping_methods` | `id` dạng `VC-XXXX` | Tên, phí, thời gian giao dự kiến và cờ hoạt động. Một phương thức có thể được nhiều đơn tham chiếu. |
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

`Rating` giữ phiếu sao, còn `Review` giữ nội dung nhận xét. Cả hai thao tác yêu cầu đơn đã giao chứa sản phẩm. Khi gửi nhận xét, service lưu nội dung và cập nhật phiếu sao trong cùng giao dịch. Câu lệnh `SELECT … FOR UPDATE` khóa dòng sản phẩm trước khi tính lại tổng hợp, giảm nguy cơ số lượt và điểm trung bình lệch khi nhiều yêu cầu cùng ghi.

Thiết kế thông số tách định nghĩa trường ở `CategorySpec` khỏi giá trị của từng sản phẩm. Định nghĩa cung cấp nhãn, kiểu dữ liệu, tùy chọn và thứ tự hiển thị cho màn hình quản trị. `Product.specs` hỗ trợ các giá trị mở rộng. Năm bảng chi tiết giữ các thuộc tính ổn định cần truy vấn bằng cột cụ thể, chẳng hạn `mice.weight_g` hoặc `keyboards.has_hotswap`. Hợp đồng truy vấn và luồng ghi phải kiểm tra cách một thuộc tính được ánh xạ trước khi dùng nó làm điều kiện tìm kiếm.

**Dữ liệu tương tác và kho dẫn xuất của ML**

`ProductView` là dữ liệu tổng hợp theo khách và sản phẩm, thích hợp để tìm các mặt hàng được quan tâm gần đây. Chính sách dọn dữ liệu dùng `updated_at`, giới hạn 30 ngày và tối đa 100 sản phẩm mỗi khách. Sở thích khai báo được lưu ở `users.recommendation_preferences` cùng `preferences_completed_at` để hỗ trợ khách mới. Dòng đơn là nguồn của bài toán mua kèm, còn câu mẫu có nhãn là nguồn của bộ phân loại ý định. Chương 3 trình bày cách các nguồn này được chuyển thành đặc trưng.

Ngoài PostgreSQL, ML Service duy trì CSV dẫn xuất và `data/ml_curation.json`. Tệp JSON chứa lịch tự động học, luật nổi bật, mẫu mua kèm và dấu vân tay dữ liệu dùng khi quyết định cập nhật. CSV là đầu vào chuẩn của các tác vụ huấn luyện, đồng thời một số bộ dữ liệu có thể tái sử dụng bản CSV sẵn có khi nguồn DB chưa khả dụng theo logic đồng bộ.

**[Phương án thiết kế đề xuất]** Có thể bổ sung `ml_telemetry_logs` cho mã yêu cầu, endpoint, phiên bản mô hình, nguồn trả kết quả và thời gian xử lý. Bảng `recommendation_impressions` có thể ghi ngữ cảnh hiển thị, danh sách ID được gợi ý và biến thể thử nghiệm. Sự kiện mở hoặc thêm vào giỏ liên kết với lần hiển thị để tính chỉ số theo đúng mẫu số. Lược đồ đề xuất nằm ngoài 19 model hiện hành.

## 2.5. Thiết kế kiến trúc hệ thống và môi trường triển khai

**Kiến trúc ba dịch vụ [Đã cài đặt]**

**Bảng phụ · Trách nhiệm của ba dịch vụ**

| Thành phần | Trách nhiệm | Giao tiếp |
| --- | --- | --- |
| Frontend · Next.js App Router | Dựng Storefront và Admin, xử lý phiên và hiển thị sản phẩm, trạng thái gợi ý, tác vụ vận hành. | Gọi Business API công khai từ lớp đọc dữ liệu. Yêu cầu có phiên dùng helper phía máy chủ hoặc proxy nội bộ đọc cookie `HttpOnly`. |
| Business Service · Express và Prisma | Xác thực, phân quyền, giao dịch, giá, tồn kho, đơn hàng, quản lý danh mục. Ánh xạ kết quả ML về đối tượng sản phẩm nghiệp vụ. | Đọc và ghi PostgreSQL. Gọi ML qua HTTP nội bộ. Truy vấn danh mục dự phòng theo chức năng. |
| ML Service · FastAPI | Phân tích truy vấn, tạo ứng viên và điểm xếp hạng, huấn luyện nền và nạp mô hình. | Trong thiết kế triển khai, đọc PostgreSQL bằng vai trò được cấp quyền `SELECT`. Ghi CSV, cấu hình ML và tệp mô hình tại kho tệp của dịch vụ. |

**Hình 2.7. Kiến trúc dịch vụ và quyền truy cập PostgreSQL** — [Sơ đồ Mermaid](diagrams/fig2_7_system_architecture.mmd).

Business Service phân quyền và chịu trách nhiệm về tính nhất quán của dữ liệu hiển thị. Với gợi ý, giao diện nhận sản phẩm sau khi service dùng ID từ ML để truy vấn lại danh mục. Với tìm kiếm, FastAPI trả ý định và ràng buộc, còn Express dựng truy vấn Prisma. Sự tách biệt này giúp giá, ảnh và tồn kho vẫn có thể được cập nhật ngay cả khi mô hình dùng một ảnh chụp dữ liệu cũ hơn. Khi suy luận không khả dụng, Express có thể chuyển sang dữ liệu danh mục phù hợp với luồng, trong khi API giao dịch giữ đường truy cập PostgreSQL riêng.

**Môi trường triển khai cục bộ**

Hướng dẫn repository chọn Node.js 20+, Python 3.11+ với `venv` và PostgreSQL 16 cài cục bộ hoặc qua Supabase. Kịch bản chạy dùng ba tiến trình độc lập, không phụ thuộc Docker. Trong sơ đồ, Next.js dùng cổng 3000, Express cấu hình `PORT=5001` để khớp mặc định của `NEXT_PUBLIC_API_URL`, và FastAPI lắng nghe trên địa chỉ loopback tại cổng 8000. Cổng Express có thể được đặt lại bằng môi trường. Khi Express dùng 3000, hướng dẫn chạy frontend ở cổng 3001 và cập nhật URL backend tương ứng.

Các bước khởi tạo vận hành gồm thiết lập kết nối DB cho từng dịch vụ, áp dụng migration theo cấu hình Prisma, chuẩn bị dữ liệu mẫu khi cần và kiểm tra tình trạng từng tiến trình trước khi truy cập Storefront. Phần quản trị có thêm cấu hình token chung giữa Express và FastAPI nếu bật xác thực quản trị nội bộ. Khi cấu hình triển khai, cấp cho tài khoản ML quyền đọc các bảng nguồn cần thiết. `commit=False` điều khiển giao dịch ở ứng dụng. Việc cấp quyền thuộc về PostgreSQL.

**Triển khai tri thức theo C3 Phần 1, slide 20**

**Bảng phụ · Ba hướng triển khai tri thức**

| Hướng triển khai | Đối chiếu với Gear Shop |
| --- | --- |
| Đóng gói tri thức lên máy khách | **Không áp dụng cho mô hình.** Trình duyệt nhận danh sách sản phẩm, phản hồi diễn giải và trạng thái qua HTTP. Mô hình và dữ liệu huấn luyện được giữ ở ML Service. |
| Sao chép tri thức lên máy chủ và khởi động lại | **Áp dụng một phần.** Lúc khởi động, ML Service nạp tệp đang có. Các lần cập nhật nền về sau có thể nạp lại từng mô hình ngay trong tiến trình. |
| Phân vùng giữa máy khách, dịch vụ và back-end | **Áp dụng.** Frontend thu nhận ngữ cảnh và trình bày kết quả. Business Service nắm quy tắc giao dịch và truy vấn dữ liệu hiện hành. ML Service quản lý vòng đời mô hình và suy luận. Đây là cách tổ chức hiện hành. |

**Hình 2.8. Đường triển khai tri thức từ dữ liệu đến phục vụ** — [Sơ đồ Mermaid](diagrams/fig2_8_knowledge_deployment.mmd).

PostgreSQL và cấu hình do admin dạy cung cấp đầu vào cho `sync_db_to_csv()`. Trainer chạy từng bài toán với CSV dẫn xuất và ghi tệp `.joblib` cùng manifest chứa nguồn, thời điểm hoặc chỉ số liên quan. Mỗi tệp đi qua đường dẫn tạm và được thay thế bằng `os.replace`. Việc thay thế xảy ra theo từng tệp, nên cặp artifact–manifest và toàn bộ năm mô hình có thể được cập nhật ở các thời điểm khác nhau. Sau khi một đích huấn luyện ghi thành công, `ModelStore.reload(key)` nạp lại mô hình tương ứng với khóa đồng bộ nội bộ. Trạng thái tải mô hình và lỗi theo từng đích được dùng để theo dõi kết quả. [Phương án thiết kế đề xuất] Cổng đánh giá chất lượng và chính sách rollback theo phiên bản được trình bày cùng nội dung đánh giá ở các chương sau.

**Bảng 2.5. Năm yếu tố kiểm soát khi thực thi theo C3 Phần 1, slide 19**

| Yếu tố | Tín hiệu trong Gear Shop | Quyết định thiết kế |
| --- | --- | --- |
| 1. Trạng thái hệ thống tại một thời điểm | `/health` cho biết ML Service có phản hồi. `/ready` kiểm tra sự hiện diện của các tệp mô hình. `ModelStore` ghi nhận trạng thái nạp (`loaded`) và lỗi (`error`) theo từng mô hình. Dữ liệu sản phẩm có cờ `isActive` và số lượng tồn kho. | Dựa vào trạng thái nạp để xác định mô hình nào có thể phục vụ và dùng phương án dự phòng nếu suy luận gián đoạn. Lọc sản phẩm ngừng bán, hiển thị tình trạng còn hàng và kiểm tra số lượng tồn khi đặt đơn. |
| 2. Thuộc tính nội dung tương tác | Danh mục, thương hiệu, năm bảng chi tiết, `specs` JSONB và định nghĩa `CategorySpec`. | Chỉ áp dụng bộ lọc vào thuộc tính có ánh xạ trong nghiệp vụ. Hiển thị thông số giúp người mua tự đối chiếu. |
| 3. Lịch sử tương tác | `product_views`, `order_items`, `ratings` và các trạng thái đơn liên quan. | Dùng lượt xem cho hồ sơ cá nhân, dòng đơn đủ điều kiện cho mua kèm và thống kê đánh giá cho xếp hạng nổi bật. Áp dụng cửa sổ giữ lượt xem. |
| 4. Thuộc tính người dùng | Vai trò, cờ khóa, trạng thái phiên và sở thích nhận từ khai báo. | Kiểm tra quyền từ DB trước thao tác quản trị. Dùng sở thích cho gợi ý khi dữ liệu hành vi còn ít và chỉ ghi lịch sử với danh tính hợp lệ. |
| 5. Chỉ số cảm biến hoặc tín hiệu ngữ cảnh | Ứng dụng web dùng slug danh mục, ID trong giỏ, tham số lọc và trạng thái phản hồi HTTP. | Các tín hiệu này cho biết ngữ cảnh thao tác mà không cần thiết bị đo vật lý. Hệ thống chọn phạm vi gợi ý theo màn hình và giỏ hiện hành. Dùng timeout nội bộ để tránh giữ yêu cầu mua sắm quá lâu vì suy luận. |

## 2.6. Thiết kế giao diện người dùng

**Nguyên tắc bố cục**

Storefront dùng nền sáng, điểm nhấn xanh và các bề mặt tối có chủ đích cho Hero hoặc dải tìm kiếm. Nội dung ưu tiên ảnh thật của danh mục, tên, giá, tình trạng hàng và thông số. Giao diện quản trị dùng tên tác vụ tiếng Việt theo nghiệp vụ cửa hàng. Các màn hình ML diễn đạt hành động bằng “Tự động học”, “Dạy gợi ý” và “Cập nhật gợi ý ngay” để quản trị viên làm việc qua biểu mẫu và trạng thái trên màn hình.

**Wireframe Storefront [Đã cài đặt]**

**Bảng phụ · Wireframe Storefront**

| Màn hình | Bố cục và điểm hiển thị | Hành động và phản hồi |
| --- | --- | --- |
| Trang chủ `/` | Header, Hero, điều hướng danh mục, khối Gear nổi bật, dải tìm kiếm thông minh và khối gợi ý theo người dùng khi phù hợp. | Mở danh mục, nhập câu tìm kiếm hoặc mở thẻ sản phẩm. Hero ưu tiên danh sách gợi ý và bổ sung ứng viên nổi bật khi thiếu. Các khối sản phẩm bên dưới loại ID đã hiển thị ở khối trước. Luồng khai báo sở thích bắt đầu sau xác thực với tài khoản chưa hoàn tất onboarding hoặc từ hồ sơ khi hiện lời mời. |
| Danh mục `/danh-muc/[slug]` và tìm kiếm `/san-pham` | Bộ lọc danh mục và thuộc tính, số kết quả, sắp xếp, lưới thẻ, gợi ý trên banner và khối nổi bật theo phạm vi danh mục. Khi dùng `smart=1`, dòng diễn giải gần đầu vùng kết quả tóm tắt các điều kiện đã trích. | Khách sửa truy vấn, thay tiêu chí hoặc đặt lại bộ lọc. Kết quả rỗng có liên kết đặt lại. Lỗi tải dữ liệu có thông báo riêng. |
| Sở thích `/so-thich` | Biểu mẫu cho danh mục quan tâm, ngân sách và thuộc tính phù hợp với lựa chọn. | Khách lưu thông tin để dùng cho gợi ý và tìm sản phẩm theo nhu cầu. |
| Chi tiết `/san-pham/[id]` | Ảnh, giá, trạng thái hàng và thao tác mua ở vùng chính. Phần nội dung có thông số và nhận xét. Khối tương tự đặt bên cạnh trên màn hình rộng, khối mua kèm hoặc sản phẩm khác nằm về cuối trang khi có dữ liệu. | Khách đọc thông số, mở sản phẩm tương tự hoặc thêm vào giỏ. Nếu mua kèm rỗng, trang thử lấy gợi ý khác, bỏ sản phẩm đang xem và các ID đã có ở khối tương tự, rồi đổi tiêu đề khi có kết quả. Cả chấm sao và nhận xét cần đơn đã giao. |
| Giỏ `/gio-hang` | Danh sách mặt hàng, điều chỉnh số lượng và tóm tắt tiền. | Đổi số lượng, bỏ món và tiếp tục thanh toán. Trạng thái giỏ rỗng cho phép trở lại danh mục. |
| Thanh toán `/thanh-toan` | Khối địa chỉ, số điện thoại, phương thức vận chuyển, thanh toán COD và tóm tắt đơn. | Khách đăng nhập gửi đơn và được chuyển tới `/don-hang` khi thành công. Lỗi đặt hàng hiển thị cạnh biểu mẫu. [Phương án thiết kế đề xuất] Thêm lựa chọn MoMo Merchant và VietQR. Tùy lựa chọn, giao diện mở trang thanh toán MoMo hoặc hiển thị mã VietQR và số tiền của đơn. |

Ví dụ bố cục khi có kết quả: với “chuột không dây dưới một triệu”, dòng diễn giải trình bày các điều kiện nhận được rồi đến lưới sản phẩm. Khi không khớp, vùng kết quả có số lượng bằng 0, thông báo rỗng và liên kết đặt lại bộ lọc. Tìm văn bản ở trang sản phẩm có thể thử tìm thông minh khi tìm thường trả rỗng và không giới hạn danh mục. Khách đối chiếu giá và thuộc tính trên thẻ hoặc trang chi tiết trước khi ra quyết định. Khi tìm kiếm ngoài phạm vi và fallback không khớp danh mục, API có thể trả danh sách rỗng. Giao diện đang dùng trạng thái rỗng chung và dòng diễn giải khi có nội dung. [Phương án thiết kế đề xuất] Tách thông báo ngoài phạm vi thành một trạng thái riêng và trình bày ràng buộc như các nút có thể bỏ từng mục để khách sửa nhanh.

**Wireframe Admin ML [Đã cài đặt]**

**Bảng phụ · Wireframe Admin ML**

| Vùng màn hình | Thành phần | Thao tác và trạng thái |
| --- | --- | --- |
| `/admin/ml` · Tự động học | Trạng thái kết nối, công tắc tự học, chọn chu kỳ, nút cập nhật và thẻ tiến độ. | Chu kỳ UI có các lựa chọn 6, 12 và 24 giờ, đồng thời hiển thị chu kỳ khác đang lưu nếu có. Nút cập nhật bị khóa khi ngoại tuyến hoặc khi đang thực thi. Giao diện tải lại trạng thái công việc khoảng 2,5 giây một lần trong lúc cập nhật. |
| `/admin/ml/day-goi-y` · Mua kèm | Bộ tìm và chọn sản phẩm, danh sách mẫu đã lưu. | Chọn ít nhất hai sản phẩm, lưu mẫu hoặc xóa mẫu cũ. |
| `/admin/ml/day-goi-y` · Nổi bật | Các trường ngưỡng đánh giá, ngưỡng số lượng bán và phần điều chỉnh theo sản phẩm. | Lưu ngưỡng hoặc thêm, bỏ lựa chọn ưu tiên cho mặt hàng. |
| `/admin/ml/day-goi-y` · Tìm kiếm | Trường nhập câu mẫu, chọn nhãn ý định và danh sách các mẫu. | Quản trị viên thêm hoặc xóa ví dụ tiếng Việt. Biểu mẫu hiển thị lỗi khi dữ liệu không hợp lệ hoặc thao tác không thành công. |

`AdminGate` và `AdminShell` tổ chức quyền vào khu vực và điều hướng giao diện. Business Service vẫn kiểm tra quyền trên từng API. Hai màn hình ML tách thao tác biên tập dữ liệu khỏi việc chạy cập nhật để người quản trị có thể xem cấu hình, bổ sung mẫu rồi chủ động theo dõi khi yêu cầu làm mới mô hình.

**[Phương án thiết kế đề xuất]** Trang giỏ hàng có thể đặt khối mua kèm dưới danh sách mặt hàng và gọi `/api/cart/suggestions` cho khách đã đăng nhập. Khối này có thể ẩn khi API trả rỗng. Trong `/admin/ml`, có thể đặt một vùng giám sát bên dưới trạng thái cập nhật. Hàng trên của wireframe hiển thị tình trạng gần nhất và thời điểm tổng hợp. Phần chính lọc theo chức năng và khoảng thời gian, trình bày tỷ lệ dự phòng, số sự kiện hiển thị gợi ý và độ trễ p95. Khi chưa thu thập đủ dữ liệu, khung hiển thị trạng thái thiếu dữ liệu để quản trị viên biết giới hạn của chỉ số. Hình 2.9 dùng liên kết nét đứt cho hai vùng đề xuất.

**Hình 2.9. Bản đồ màn hình Storefront và Admin ML** — [Sơ đồ Mermaid](diagrams/fig2_9_ui_wireframe_map.mmd).

**Căn cứ đối chiếu**

- Điều kiện phản hồi, thanh toán và giỏ đối chiếu [service chấm sao](../backend/business-service/src/services/rating.service.js), [trình xác thực nhận xét](../backend/business-service/src/validators/review.validator.js), [giao diện nhận xét](../frontend/components/product-reviews.tsx), [trình xác thực đơn](../backend/business-service/src/validators/order.validator.js), [route giỏ](../backend/business-service/src/routes/cart.route.js) và [lưu giỏ cục bộ](../frontend/components/store.tsx).

- Mục tiêu, yêu cầu và tiêu chí C3 đối chiếu [đề cương](outline.md), [ghi chú phạm vi](project_scope_note.md) và [rubric](course_rubric_and_c3.md).
- API và dữ liệu đối chiếu [khai báo route](../backend/business-service/src/app.js), [Prisma schema](../backend/business-service/prisma/schema.prisma), các service [tìm kiếm](../backend/business-service/src/services/smartSearch.service.js), [gợi ý](../backend/business-service/src/services/recommendation.service.js), [đơn hàng](../backend/business-service/src/services/order.service.js), [nhận xét](../backend/business-service/src/services/review.service.js) và [lượt xem](../backend/business-service/src/services/product-view-retention.service.js).
- Triển khai tri thức đối chiếu [ML client](../backend/business-service/src/clients/ml.client.js), [bộ đồng bộ CSV](../backend/ml-service/src/services/data_sync.py), [scheduler](../backend/ml-service/src/services/scheduler.py), [trainer](../backend/ml-service/src/services/trainer.py), [quy trình lưu tệp](../backend/ml-service/src/services/training.py) và [ModelStore](../backend/ml-service/src/services/model_store.py).
- Giao diện đối chiếu [trang chủ](<../frontend/app/(shop)/page.tsx>), [danh mục](../frontend/components/catalog-view.tsx), [chi tiết sản phẩm](<../frontend/app/(shop)/san-pham/%5Bid%5D/page.tsx>), [giỏ hàng](<../frontend/app/(shop)/gio-hang/cart-client.tsx>), [checkout](<../frontend/app/(shop)/thanh-toan/checkout-client.tsx>), [Tự động học](../frontend/app/admin/ml/ml-client.tsx), [Dạy gợi ý](../frontend/app/admin/ml/ml-curation.tsx) và [quy chuẩn UI](../docs/UI-UX-SKILLS.md).
