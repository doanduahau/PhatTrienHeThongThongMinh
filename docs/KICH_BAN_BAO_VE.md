# Gear Shop · Kịch bản trình bày trong 6 phút

## Chuẩn bị trước buổi trình bày

Dùng [hướng dẫn khởi tạo dữ liệu demo](../README.md#chạy-bản-trình-diễn-với-dữ-liệu-mô-phỏng) trên PostgreSQL riêng. Đặt `GEAR_DEMO=1` cho dịch vụ học máy trước khi khởi động. Mở ba phiên trình duyệt độc lập cho hai khách hàng và quản trị viên. Giữ lịch sử xem của cả hai khách trống cho tới khi chụp hoặc so sánh hai trang chủ.

Để trình diễn thay đổi ngay trước lớp, có thể dùng một tài khoản thử thứ ba đăng ký tại cửa hàng để đặt trước **7 đơn COD**. Mỗi đơn có một chuột G304 (mã 9) và một lót chuột G640 (mã 388). Tạm tắt lịch học trên bản demo trước khi tạo đơn. Giữ nguyên mô hình ban đầu, kiểm tra trang G304 chưa gợi ý G640. Đơn thứ tám sẽ được đặt ở bước 4. Nếu đã dùng bộ dữ liệu khác, số đơn cần thiết để đạt ngưỡng có thể thay đổi.

## Trình tự

| Thời gian | Thao tác | Điều cần chỉ ra |
| --- | --- | --- |
| 0:00–0:40 | Mở Hình 2.5 và Hình 2.6 ở trang 30 và 34. | Chỉ đường đi của một lượt xem từ cửa hàng vào PostgreSQL. Khi suy luận, dịch vụ học máy trả về mã hàng, còn dịch vụ nghiệp vụ lấy giá và tồn kho hiện tại. |
| 0:40–1:30 | Ở trang chủ, nhập “chuột không dây dưới một triệu”. Đổi ngân sách hoặc thử “bàn di chuột”. | Đọc các điều kiện đã nhận diện rồi kiểm tra thẻ sản phẩm. Dữ liệu gốc có 65 kết quả cho câu đầu và 39 cho câu sau. |
| 1:30–2:30 | Chọn sở thích chuột dưới 1 triệu ở phiên thứ nhất, bàn phím dưới 2,5 triệu ở phiên thứ hai. Đối chiếu hai trang chủ, sau đó mở G304 ở phiên thứ nhất. | Phân biệt gợi ý theo sở thích khi khách mới đến và gợi ý theo lịch sử sau khi xem hàng. Trên trang G304, chỉ ra sản phẩm tương tự và lý do đề xuất. |
| 2:30–3:30 | Ở phiên thứ nhất, thêm hai mã 9 và 388 vào giỏ, chọn giao tiêu chuẩn và đặt COD. | Tổng tiền hàng 1.440.000 đồng, phí 30.000 đồng. Mở đơn mới và đối chiếu tổng 1.470.000 đồng. Giữ đơn để mô hình học. |
| 3:30–4:50 | Mở lại G304 để xem kết quả cũ. Trong phiên quản trị, mở `/admin/ml`, chọn **Cập nhật gợi ý ngay** và chờ kết quả. Tải lại G304. | G640 xuất hiện trong khối **Thường mua kèm**. Tám trong 746 đơn chứa cặp hàng, tương ứng 1,07%, vượt ngưỡng hỗ trợ 1%. Số luật tăng từ 40 lên 42. |
| 4:50–6:00 | Mở trang 54–55 và 62–63. Chỉ nơi nhập câu và nhãn tại `/admin/ml/day-goi-y`. | Phân biệt kết quả phân loại ý định, mức phù hợp của sản phẩm và khả năng học thêm. Sau buổi thử, khôi phục lịch học theo thiết lập ban đầu. |

Nếu thời gian chờ huấn luyện kéo dài, dùng Hình A.10 và A.11 để minh họa lần thử đã ghi nhận. Có thể chạy riêng phép so sánh dưới đây. Lệnh tính toán trong bộ nhớ giữ nguyên dữ liệu của website.

## Tái lập ba phép đo trên bộ CSV ban đầu

Chạy từ `backend/ml-service` sau khi kích hoạt môi trường ảo.

```powershell
python -m scripts.evaluate_intent
python -m scripts.evaluate_similar
python -m scripts.compare_bundles
```

| Phép đo | Kết quả đối chiếu | Giới hạn khi diễn giải |
| --- | --- | --- |
| Phân loại ý định | Loại 3 câu trùng sau chuẩn hóa, chia 586 câu học và 147 câu kiểm tra. Macro-F1 đạt 0,9493. Luôn chọn nhãn phổ biến nhất đạt 0,3771. | Có 7 câu bị phân loại sai. Phép đo này chỉ xét nhãn ý định. Cần kiểm tra riêng bộ lọc giá và thuộc tính. |
| Sản phẩm tương tự | Trên 744 sản phẩm, k-NN khớp 2.657/3.720 vị trí. Chọn theo khoảng cách giá khớp 1.750/3.720. | Đo sự tương đồng về kết nối, khối lượng, bố cục hoặc loại tai nghe. Sự hài lòng của người mua cần khảo sát riêng. |
| Mua kèm | Trước khi thêm đơn, chưa có luật từ G304 tới G640. Sau khi thêm 8 đơn mô phỏng, độ tin cậy theo chiều này là 100%. | Cả tám đơn được tạo có chủ đích. Muốn kết luận về hiệu quả kinh doanh cần theo dõi các giao dịch độc lập sau đó. |

Khi huấn luyện tìm kiếm, `metrics.comparison` trong `.demo/models/intent_model.manifest.json` so sánh hai phiên bản trên một bộ riêng tối đa 24 câu, sau khi loại câu trùng với dữ liệu học hiện tại. Cả hai phiên bản trong báo cáo đạt 1,0 trên 24 câu. Đây là phép kiểm tra ổn định với cỡ mẫu nhỏ, tách biệt với phép đo trên 147 câu.

## Đối chiếu từng tiêu chí

| Tiêu chí | Điểm tối đa | Minh chứng |
| --- | ---: | --- |
| Cơ sở dữ liệu và lý thuyết | 1,5 | Trang 14–19, 30–35. Khởi tạo 20 bảng từ 13 migration và đối chiếu lược đồ Prisma. |
| Giao diện | 0,5 | Trang 36–38 và Hình A.1–A.9. So sánh hai phiên khách hàng và trang quản trị. |
| Thiết kế phần thông minh | 1 | Trang 39–48. Dữ liệu vào, thuật toán, đầu ra và tình huống dự phòng của năm tính năng. |
| Tương tác ứng dụng và phần thông minh | 1 | Trang 29, 34–35, 49–52. Theo dõi một đơn từ giao diện đến luật mua kèm trên trang chi tiết. |
| Nhập liệu | 1 | Trang 59–62. Nhập truy vấn, lưu sở thích, đặt đơn và gán nhãn mẫu tìm kiếm. |
| Hiện thực giải thuật | 1 | Trang 53–55. Đối chiếu ba lệnh đo ở trên với mã trong `backend/ml-service/src/algorithms`. |
| Hoạt động của hệ thống | 1 | Trang 19, 53, 55, 61. Kiểm thử hai dịch vụ, đặt và hủy đơn COD, hoàn kho, tìm kiếm khi thiếu dịch vụ học máy. |
| Trải nghiệm thông minh | 1 | Trang 59–60. Hai khách mới có kết quả khác nhau theo sở thích và ngân sách. |
| Cải thiện từ dữ liệu mới | 1 | Trang 62–63. So sánh trước và sau khi nạp mô hình và giải thích ngưỡng sinh luật. |
| Người dùng nhận biết tính thông minh | 1 | Trang 59, 60, 63. Đọc điều kiện lọc, lý do gợi ý và quan sát sản phẩm mới được đề xuất. |

**Khi trình bày**, phóng to từng hình và giữ cùng mã sản phẩm trong phép so sánh. Nêu rõ đây là dữ liệu mô phỏng. Giao dịch MoMo và VietQR được kiểm tra bằng mô phỏng, luồng trình diễn trên trình duyệt dùng COD.
