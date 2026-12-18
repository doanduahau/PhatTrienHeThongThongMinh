# KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## Kết luận

Ở mốc giữa kỳ, đề tài Hệ thống Khuyến nghị Sản phẩm Website Phụ kiện Máy tính (Gear Shop) đã xác định mục tiêu, yêu cầu và thiết kế luồng mua sắm, tìm kiếm và gợi ý sản phẩm. Phạm vi thiết kế gồm thanh toán khi nhận hàng (COD), MoMo và chuyển khoản theo đơn bằng VietQR. Nguyên mẫu Storefront hiện dùng COD. Tích hợp MoMo và VietQR thuộc giai đoạn hoàn thiện. Kiến trúc gồm giao diện người dùng, dịch vụ nghiệp vụ và dịch vụ học máy, với cơ sở dữ liệu PostgreSQL gồm 19 bảng. Khi yêu cầu học máy vượt thời gian chờ mặc định 1.200 ms hoặc không có kết quả sử dụng được, dịch vụ nghiệp vụ xử lý theo phương án dự phòng phù hợp với từng tính năng.

Nguyên mẫu hiện hỗ trợ gợi ý sản phẩm nổi bật, sản phẩm tương tự, thường mua kèm, gợi ý cá nhân hóa và tìm kiếm thông minh tiếng Việt. Các mô hình có thể chạy trên CPU. Năm tệp mô hình đã lưu chiếm khoảng 11,1 MB trên đĩa. Quản trị viên có thể bổ sung dữ liệu hướng dẫn gợi ý và điều chỉnh chu kỳ huấn luyện tự động, mặc định 12 giờ.

Kiểm thử chức năng sơ bộ (Bảng 4.1) ghi nhận 53 ca đạt ở dịch vụ học máy và 37 ca đạt, 2 ca bỏ qua, 0 ca thất bại ở dịch vụ nghiệp vụ. Hai ca bỏ qua cần kết nối PostgreSQL để kiểm tra chính sách lưu giữ lịch sử xem. Dữ liệu mua kèm tạo được hai luật kết hợp. Tập dữ liệu cá nhân hóa có 22 bản ghi tương tác xem từ ba người dùng, chưa đủ để tạo cụm K-Means toàn cục với cấu hình K = 4. Đợt thử nghiệm sơ bộ chưa có kết quả đánh giá chất lượng tìm kiếm và gợi ý trên dữ liệu độc lập.

## Việc cần hoàn thiện sau giữa kỳ

Nhóm sẽ hoàn thiện luồng thanh toán qua MoMo, chuyển khoản theo đơn bằng VietQR và kết nối API gợi ý theo giỏ với giao diện. Sau khi tích hợp, nhóm sẽ kiểm tra luồng đặt hàng và xác nhận thanh toán từ giao diện đến dịch vụ nghiệp vụ. Nhóm sẽ dùng các tác vụ dùng thử để rà lỗi, sau đó đánh giá ứng viên trên tập dữ liệu độc lập theo mục 4.1.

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
13. scikit-learn. [Text feature extraction](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) và [Cosine similarity](https://scikit-learn.org/stable/modules/metrics.html#cosine-similarity).
14. scikit-learn. [K-means](https://scikit-learn.org/stable/modules/clustering.html#k-means).
