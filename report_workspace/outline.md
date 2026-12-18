# Khung biên tập báo cáo giữa kỳ Gear Shop

Báo cáo Word giữa kỳ trình bày bài toán và thiết kế của phiên bản Gear Shop mà nhóm hướng tới. Mã nguồn hiện tại giúp xác định các chức năng đã có và kiểm chứng kết quả nguyên mẫu. Đặc tả bao gồm toàn bộ chức năng thuộc phạm vi sản phẩm, kể cả chức năng đang chờ hoàn thiện. Tiến độ tại thời điểm giữa kỳ được ghi ở phần phạm vi hoặc kiểm thử.

## Căn cứ và ưu tiên

Ảnh bảng điểm của giảng viên thể hiện bốn tiêu chí chính gồm tìm hiểu lý thuyết (1 điểm), phân tích thiết kế (6 điểm), thiết kế cho sự thông minh (2 điểm) và trình bày (1 điểm). Ảnh còn có cột khuyến khích, với 0,5 điểm ở một số dòng. [Ghi chú barem và nội dung slide](course_rubric_and_c3.md) ghi rõ thông tin nào đọc được từ ảnh. Slide Chương 3 là tài liệu tham khảo phương pháp. Chọn những nội dung giúp giải thích thiết kế Gear Shop.

## Nội dung báo cáo

| Phần | Nội dung tập trung |
| --- | --- |
| Chương 1. Tổng quan và cơ sở lý thuyết | Bài toán mua phụ kiện, phạm vi sản phẩm, người dùng và các kỹ thuật gắn với tìm kiếm và gợi ý. |
| Chương 2. Phân tích và thiết kế | Mục tiêu, yêu cầu, ca sử dụng, lưu đồ, mô hình dữ liệu, kiến trúc và giao diện. Mô tả đầy đủ phạm vi thiết kế của sản phẩm. |
| Chương 3. Thiết kế cho sự thông minh | Giải thích năm tính năng theo dữ liệu, cách xử lý, đầu ra và giới hạn. Trình bày dữ liệu ban đầu gồm 936 sản phẩm và 736 câu tiếng Việt gán nhãn, cách vận hành và cập nhật mô hình. |
| Chương 4. Kiểm thử, đánh đổi và đạo đức | Kế hoạch đánh giá, kết quả sơ bộ đã đo, giới hạn hiện tại và những rủi ro gắn với sản phẩm. |
| Phần cuối | Kết luận giữa kỳ, việc cần hoàn thiện và tài liệu tham khảo. |

## Quy ước biên tập

- **Phạm vi thiết kế.** Đưa các chức năng nhóm dự định hoàn thiện vào yêu cầu, ca sử dụng và giao diện. Tập trung ghi tiến độ ở mục phạm vi và mục kiểm thử. MoMo là một ví dụ về chức năng có trong thiết kế và đang chờ tích hợp. Nếu chưa rõ một chức năng có thuộc phạm vi sản phẩm hay không, xác nhận với người phụ trách đề tài trước khi thêm hoặc lược bỏ.
- **Quy mô dữ liệu.** Trong các chương, bảng và sơ đồ của bản nộp, quy mô danh mục và tập câu truy vấn chỉ ghi **936 sản phẩm** và **736 câu tiếng Việt đã gán nhãn**. Số lượng bản ghi đang có trong kho mã nguồn chỉ dùng để đối chiếu nội bộ.
- **Giải thích kỹ thuật.** Với mỗi tính năng thông minh, nêu dữ liệu đầu vào, cách xử lý, lý do lựa chọn, đầu ra và giới hạn hoặc phương án dự phòng. Ưu tiên ví dụ cụ thể và giải thích vai trò của từng kỹ thuật. Chọn độ dài phần lý thuyết và so sánh theo mức cần thiết để hiểu thiết kế.
- **Kiểm thử và barem.** Căn cứ vào ảnh bảng điểm và các yêu cầu giảng viên trực tiếp thông báo. Dùng slide Chương 3 để tham khảo phương pháp. Ghi riêng kế hoạch đánh giá và kết quả sơ bộ đã đo, với cách đo và phạm vi kiểm chứng. Chỉ áp dụng số trang, số tầng tiêu đề hoặc số lượng sơ đồ nếu có yêu cầu được xác nhận.
- **Trích dẫn và bản Word.** Trình bày thẳng nhận định rồi đặt số nguồn tương ứng, như `[1]` cho bài giảng và `[2]` cho giáo trình. Bản nộp là báo cáo Word về phân tích và thiết kế. Dùng sơ đồ, bảng và lời giải thích để trình bày kỹ thuật. Giữ mã nguồn, lệnh chạy và đường dẫn tệp phục vụ đối chiếu nội bộ. Khi xuất Word, nhúng hình từ sơ đồ Mermaid, đánh số và đặt chú thích cho hình, bảng, rồi cập nhật mục lục.

Nguồn đối chiếu nội bộ gồm [ghi chú về bản nguyên mẫu](project_scope_note.md) và các [sơ đồ thiết kế](diagrams/).
