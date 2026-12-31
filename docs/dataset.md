# Bộ dữ liệu hiện tại

| Dữ liệu | Số lượng |
| --- | ---: |
| Sản phẩm/SKU trong 9 danh mục | 946 |
| Câu tìm kiếm | 736 |
| Giỏ hàng trong CSV mua kèm | 738 |
| Dòng sản phẩm trong các giỏ | 3.622 |
| Lượt chấm sao | 3.615 |
| Số lượng bán từ đơn đã giao | 8.072 |

Tên sản phẩm là tên model; màu và switch nằm trong cột riêng. Biến thể có SKU
thật được giữ. Nguồn đối chiếu 531 sản phẩm thay thế được gom tại
[product_sources.json](../backend/ml-service/data/product_sources.json).
Giá mới là giá minh họa cho bộ dữ liệu phát triển; các mẫu cũ không khẳng định
tình trạng còn bán hiện tại. Thuộc tính tùy chọn để trống khi chưa xác minh.

Các giỏ mua, số lượng mua và điểm sao là dữ liệu mô phỏng. Mỗi lượt chấm sao có
giao dịch đã giao của đúng người chấm. `rating`, `rating_count` được tổng hợp từ
điểm sao; `sold_count` được tổng hợp từ số lượng trong đơn đã giao.

`backend/business-service/prisma/data/demo-commerce.json` lưu giỏ hàng, số lượng,
giá chụp lúc mua và phân bố điểm sao để `seed-demo.js` tái lập DB demo mới. Các
tài khoản mô phỏng bị khóa. File seed không chứa thông tin liên hệ hoặc thanh toán.

Từ `backend/ml-service`, kiểm tra bản sao, ID, tham chiếu và câu tìm kiếm bằng:

```powershell
python scripts/audit_data.py
```

Câu tìm kiếm không trùng sau chuẩn hóa và không trùng với bộ kiểm tra độc lập.
Đánh giá ngẫu nhiên 80/20 của bộ phân loại ý định đạt macro-F1 0,8916; bộ kiểm tra
độc lập 24 câu đạt 0,9583. Bộ kiểm tra độc lập còn nhỏ.

Thư mục `models/` chứa đúng 5 model hiện hành và 5 manifest phiên bản/chỉ số mà
dịch vụ dùng để nạp model. Thông số train nằm trong từng manifest. FP-Growth hiện
có 88 luật; dữ liệu nổi bật có 281 nhãn 1 và 665 nhãn 0. Chất lượng khớp dữ liệu
mô phỏng không chứng minh chất lượng gợi ý với khách hàng thật.

Khi thay đổi DB, hệ thống đồng bộ DB → CSV rồi huấn luyện và nạp model qua luồng
quản trị hiện có. Các script sửa dữ liệu một lần đã được dọn sau khi hoàn tất cập
nhật. Bản model cũ còn trong `.local-backups/` không được ứng dụng sử dụng.
