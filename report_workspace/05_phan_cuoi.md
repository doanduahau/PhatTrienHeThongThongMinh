# KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## Kết luận

Đề tài Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (Gear Shop) áp dụng quy trình sáu bước của bài giảng [1] để phân tích và thiết kế hệ thống tìm kiếm và gợi ý sản phẩm. Kiến trúc gồm giao diện người dùng, dịch vụ nghiệp vụ và dịch vụ học máy, với cơ sở dữ liệu PostgreSQL gồm 19 bảng. Khi yêu cầu học máy vượt thời gian chờ mặc định 1.200 ms hoặc không có kết quả sử dụng được, dịch vụ nghiệp vụ xử lý theo phương án dự phòng phù hợp với từng tính năng.

Nguyên mẫu hiện hỗ trợ gợi ý sản phẩm nổi bật, sản phẩm tương tự, thường mua kèm, gợi ý cá nhân hóa và tìm kiếm thông minh tiếng Việt. Các mô hình chạy trên CPU và cần khoảng 11,1 MB dung lượng lưu trữ. Quản trị viên có thể bổ sung dữ liệu hướng dẫn gợi ý và điều chỉnh chu kỳ huấn luyện tự động, mặc định 12 giờ.

Kiểm thử chức năng sơ bộ (Bảng 4.1) ghi nhận 53 ca đạt ở dịch vụ học máy và 37 ca đạt, 2 ca bỏ qua, 0 ca thất bại ở dịch vụ nghiệp vụ. Hai ca bỏ qua cần kết nối PostgreSQL để kiểm tra chính sách lưu giữ lịch sử xem. Dữ liệu mua kèm tạo được hai luật kết hợp. Tập dữ liệu cá nhân hóa có 22 bản ghi tương tác xem từ ba người dùng, chưa đủ để tạo cụm K-Means toàn cục với cấu hình K = 4. Chất lượng tìm kiếm và gợi ý cần được đánh giá trên dữ liệu độc lập.

## Hướng phát triển

Nhóm đề xuất ba hướng phát triển tiếp theo.

1. **Đo lường từ xa và cảnh báo suy giảm.** Chỉ ghi các trường cần thiết cho việc đo lường và dùng mã phiên hoặc mã định danh giả khi cần liên kết sự kiện. Theo dõi độ trễ đầu cuối p95/p99, tỷ lệ dùng phương án dự phòng và tỷ lệ truy vấn được phân loại ngoài phạm vi. Đặt ngưỡng cảnh báo và dùng tập mẫu có nhãn để kiểm tra chất lượng khi các chỉ số thay đổi bất thường.
2. **Đánh giá ngoại tuyến và thử nghiệm A/B.** Xây dựng tập đánh giá độc lập, dùng Macro-F1 cho phân loại ý định và Precision@K, Recall@K, NDCG@K cho xếp hạng gợi ý. Chỉ đưa mô hình đạt tiêu chí ngoại tuyến vào thử nghiệm A/B để đo tỷ lệ nhấp, tỷ lệ thêm vào giỏ và tỷ lệ chuyển đổi.
3. **Mở rộng dữ liệu cá nhân hóa và hạn chế lạm dụng.** Đánh giá giá trị của tín hiệu thêm vào giỏ và đơn đã giao khi kết hợp với lịch sử xem. Giới hạn tần suất ghi nhận lượt xem và lọc tương tác bất thường trước khi huấn luyện lại.

---

# TÀI LIỆU THAM KHẢO

1. Bài giảng môn *Hệ thống thông minh — Chương 3: Xây dựng và Triển khai Hệ thống thông minh (Phần 1 & Phần 2)*. Tài liệu lưu hành nội bộ.
2. Russell, S. J., & Norvig, P. (2010). *Artificial Intelligence: A Modern Approach* (3rd ed.). Prentice Hall. *(Các chương tham chiếu: Ch. 1.1, Ch. 2.3–2.4, Ch. 13.5, Ch. 18.3–18.4, Ch. 18.8, Ch. 20.2, Ch. 22.2–22.3, Ch. 26.3).*
3. Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., et al. (2011). [Scikit-learn: Machine Learning in Python](https://www.jmlr.org/papers/v12/pedregosa11a.html). *Journal of Machine Learning Research*, 12, 2825–2830.
4. Han, J., Pei, J., & Yin, Y. (2000). [Mining frequent patterns without candidate generation](https://doi.org/10.1145/335191.335372). *ACM SIGMOD Record*, 29(2), 1–12.
5. Raschka, S. (2018). [MLxtend: Providing machine learning and data science utilities and extensions to Python's scientific computing stack](https://doi.org/10.21105/joss.00638). *Journal of Open Source Software*, 3(24), 638.
6. FastAPI. [Tutorial – User Guide](https://fastapi.tiangolo.com/tutorial/).
7. Express.js. [4.x API Reference](https://expressjs.com/en/4x/api/).
8. Next.js. [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers).
9. MoMo Developers. [Collection Link](https://developers.momo.vn/v3/vi/docs/payment/api/collection-link/).
10. MoMo Developers. [Payment Notification](https://developers.momo.vn/v3/vi/docs/payment/api/result-handling/notification/).
11. NAPAS. [Chuyển nhanh NAPAS 247 bằng mã VietQR](https://napas.com.vn/dich-vu-chuyen-tien-nhanh-napas-247).
12. Prisma. [Prisma ORM v6 – Prisma schema và Prisma Client](https://www.prisma.io/docs/orm/v6/overview/prisma-in-your-stack/is-prisma-an-orm).

---

# PHỤ LỤC. ĐỐI CHIẾU NỘI DUNG BÁO CÁO VỚI BÀI GIẢNG

Bảng PL.1 chỉ rõ vị trí trình bày từng nhóm kiến thức và tám nội dung của tình huống mẫu trong bài giảng [1].

**Bảng PL.1. Đối chiếu nội dung bài giảng [1] với báo cáo Gear Shop**

| Nội dung bài giảng | Nguồn [1] | Mục báo cáo | Áp dụng trong Gear Shop |
| :--- | :--- | :--- | :--- |
| Bước 1. Tìm hiểu bài toán | Phần 1, slide 3–5 | 1.2, 1.3 | Đã đối chiếu bốn dạng vấn đề với các tính năng của đề tài. |
| Bước 2. Xác định mục tiêu | Phần 1, slide 6–7 | 2.1 | Đã xác định mục tiêu nghiệp vụ và mục tiêu đo lường. |
| Bước 3. Thu thập dữ liệu | Phần 1, slide 8–9 | 2.4, 3.2 | Đã xác định nguồn dữ liệu và triển khai đồng bộ, chuẩn hóa dữ liệu. |
| Bước 4. Xác định độ đo | Phần 1, slide 10 | 3.4, 4.1 | Đã đo độ khớp nhãn của cây quyết định. Các độ đo mở rộng nằm trong kế hoạch đánh giá. |
| Bước 5. Áp dụng học máy | Phần 1, slide 11 | 1.3, 3.3 | Đã triển khai mô hình cho năm tính năng tìm kiếm và gợi ý. |
| Bước 6. Bảo trì và cải thiện | Phần 1, slide 12 | 3.4, 3.5 | Đã lập lịch huấn luyện lại. Cảnh báo suy giảm là hướng mở rộng. |
| Trải nghiệm thông minh | Phần 1, slide 13–18 | 3.1 | Giao diện điều chỉnh theo nguồn gợi ý và xử lý trường hợp thiếu dữ liệu. Nhật ký tương tác chi tiết là hướng mở rộng. |
| Môi trường, kiến trúc và kiểm soát thực thi | Phần 1, slide 19–21 | 2.5 | Kiến trúc ba thành phần quy định trách nhiệm, quyền truy cập và cách cập nhật mô hình. |
| Ràng buộc vận hành | Phần 1, slide 22 | 2.2, 3.3, 4.2 | Đã đặc tả bảy ràng buộc và phân tích thiết kế chạy trên CPU. Cần đo độ trễ và mức dùng RAM trên cấu hình mục tiêu. |
| Dữ liệu khởi tạo và dữ liệu sử dụng | Phần 1, slide 23–25 | 2.4, 3.2 | Đã dùng danh mục, câu truy vấn mẫu, lượt xem và dữ liệu đơn hàng để xây dựng các tập dữ liệu phù hợp với từng mô hình. |
| Kiểm thử và đánh giá ngoại tuyến, trực tuyến | Phần 1, slide 26–27 | 3.4, 4.1 | Đã kiểm thử chức năng dịch vụ nghiệp vụ và dịch vụ học máy, đồng thời đo độ khớp nhãn của cây quyết định. Đánh giá trên tập chuẩn độc lập và thử nghiệm A/B là bước tiếp theo. |
| Khái quát hóa, loại lỗi và phân bố lỗi | Phần 1, slide 28–31 | 4.1 | Đã phân tích và đề xuất đo trên truy vấn mới, theo loại lỗi và theo danh mục hoặc nhóm người dùng. |
| Phối hợp và tích hợp vào môi trường sử dụng | Phần 2, slide 3–10 | 3.5 | Dịch vụ nghiệp vụ điều phối yêu cầu tìm kiếm và gợi ý. Quản trị viên có thể hiệu chỉnh dữ liệu và thay đổi lịch huấn luyện. |
| Nguyên nhân lỗi và biện pháp giảm thiểu | Phần 2, slide 11–18 | 3.5 | Đã phân tích nguyên nhân lỗi. Các biện pháp hiện có gồm giới hạn thời gian chờ, phương án dự phòng và hiệu chỉnh gợi ý theo quy tắc nghiệp vụ. |
| Đánh đổi và thiết kế linh hoạt | Phần 2, slide 19–21 | 4.2 | Đã phân tích sáu đánh đổi trên cấu hình mục tiêu 4 vCPU, 8 GB RAM. |
| Đạo đức và phòng ngừa lạm dụng | Phần 2, slide 22–23 | 4.3 | Đã giới hạn trọng số lượt xem và áp dụng điều kiện viết nhận xét. Giới hạn tần suất ghi nhận lượt xem là hướng mở rộng. |
| Tình huống mẫu — 1. Tìm hiểu bài toán | Phần 2, slide 24 | 1.1, 1.2 | Bối cảnh, phạm vi và sự phù hợp của cách tiếp cận. |
| Tình huống mẫu — 2. Xác định mục tiêu | Phần 2, slide 24 | 2.1 | Mục tiêu của hệ thống. |
| Tình huống mẫu — 3. Thu thập dữ liệu | Phần 2, slide 24 | 2.4, 3.2 | Nguồn dữ liệu, thiết kế lưu trữ và chuẩn hóa. |
| Tình huống mẫu — 4. Xác định độ đo | Phần 2, slide 24 | 3.4 | Độ đo ngoại tuyến, trực tuyến và tiêu chí thành công. |
| Tình huống mẫu — 5. Thành phần hệ thống | Phần 2, slide 24 | 2.5, 3.3 | Trách nhiệm của các thành phần và các mô hình phục vụ suy luận. |
| Tình huống mẫu — 6. Môi trường triển khai | Phần 2, slide 24 | 2.5, 4.2 | Cấu hình triển khai và tài nguyên mục tiêu. |
| Tình huống mẫu — 7. Kiến trúc triển khai | Phần 2, slide 24 | 2.5 | Luồng giao tiếp giữa các thành phần và cách nạp tri thức. |
| Tình huống mẫu — 8. Kiểm thử và đánh giá | Phần 2, slide 24 | 4.1 | Kết quả thử nghiệm sơ bộ và kế hoạch đánh giá chất lượng. |
