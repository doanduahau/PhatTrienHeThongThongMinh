# Backend Shop Gear Gaming

API Express + Prisma cho shop bán chuột, bàn phím, tai nghe, lót chuột và setup.
Kiến trúc và quy ước code theo `../../docs/express-backend.md`; hướng dẫn tổng thể 2 service
(backend + ML) ở `../../docs/Agents.md`.

## 1. Yêu cầu

- Node.js 20+
- PostgreSQL 16 (Supabase hoặc PostgreSQL cài sẵn — không cần Docker)
- Python 3.11+ và `venv` nếu muốn chạy ML service (`../ml-service/`)

## 2. Chạy lần đầu

```bash
npm install
cp .env.example .env        # trỏ DATABASE_URL tới PostgreSQL/Supabase
npx prisma migrate deploy   # tạo bảng
npm run seed                # dữ liệu mẫu
npm run dev                 # http://localhost:3000
```

Kiểm tra server sống: `GET /api/health`.

**Tài khoản demo:** admin `admin` / `admin123` · khách `khachhang1` / `123456`.

### Làm việc nhóm

- Chỉ commit `.env.example`, **không** commit `.env` và `.env.test` (đã có trong `.gitignore`).
- Mỗi người tự cấu hình `DATABASE_URL` trong `.env` (Supabase hoặc PostgreSQL local).
- Không dùng Docker cho service; backend chạy trực tiếp bằng `node_modules`.
- Luồng làm việc gợi ý: mỗi người một nhánh `feat/<việc>`, tự kiểm tra API trước khi mở PR.

## 3. Lệnh thường dùng

| Lệnh | Việc |
| :--- | :--- |
| `npm run dev` | Chạy server với nodemon |
| `npm start` | Chạy server production |
| `npm run prisma:generate` | Sinh Prisma Client từ `prisma/schema.prisma` |
| `npm run prisma:migrate` | Tạo migration mới khi sửa schema |
| `npm run prisma:deploy` | Áp migration lên DB (production/CI) |
| `npx prisma db push` | Đồng bộ schema trực tiếp lên DB dev |
| `npm run prisma:studio` | Xem dữ liệu bằng Prisma Studio |
| `npm run seed` | Chạy toàn bộ seed (`seed.js`: danh mục, vận chuyển, user, sản phẩm mẫu và 250 câu tìm kiếm mẫu) |
| `npm run seed:images` | Kiểm tra ảnh còn thiếu qua Next.js đang chạy tại `http://localhost:3000`, không ghi dữ liệu |
| `npm run seed:images -- --apply` | Bổ sung ảnh cho sản phẩm trùng ID, tên và màu khi trường ảnh còn trống |
| `node prisma/seed-search.js` | Seed idempotent 250 câu tìm kiếm mẫu (`SearchSample`) từ CSV |
| `npm run prisma:reset` | Xoá và seed lại toàn bộ dữ liệu dev |
| `node --test test/admin-ml.test.js` | Chạy test cho các API quản trị ML và curation |
| `node --test test/smart-search.test.js` | Kiểm tra bộ lọc thuộc tính và luồng tìm kiếm thông minh |
| `npm run test:admin` | Kiểm tra các lỗi validation/nghiệp vụ admin (`test/admin-readiness.test.js`) |
| `npm run test:images` | Kiểm tra hai cách nhập ảnh (`test/product-images.test.js`) |

Danh sách ảnh cho danh mục Supabase nằm trong `prisma/data/product-images.json`.
Mỗi bản ghi có đường dẫn ảnh và trang nguồn. Các dòng có `illustrative: true` dùng ảnh minh họa có thể khác mẫu hoặc màu. Khi có ảnh chính xác, thay ảnh trong trang quản trị. Chạy lại lệnh seed sẽ giữ nguyên ảnh đã lưu.
Nếu frontend chạy ở cổng khác, thêm `--storefront http://localhost:3001` sau `--` và thay cổng cho phù hợp.

## 4. Cấu trúc

```text
prisma/            schema.prisma, migrations, seed.js, seed-search.js
src/
  clients/         prisma.client.js (singleton), ml.client.js (HTTP tới ML)
  config/          env.js
  controllers/     nhận req, validate, gọi service, trả res
  middlewares/     auth.middleware.js (authenticate, requireAdmin)
  routes/          khai báo method + path
  services/        nghiệp vụ + truy vấn Prisma (không đụng req/res; gồm recommendation.service.js, smartSearch.service.js, admin.ml.service.js, ...)
  utils/           response.js, AppError.js, constants.js, money.js, productDetail.js
  validators/      schema Zod
  app.js           cấu hình Express
test/              admin-ml.test.js, smart-search.test.js, admin-readiness.test.js, product-images.test.js
server.js          app.listen
```

Các test dùng Node test runner (`node --test`), dữ liệu giả trong bộ nhớ và HTTP/Storage giả lập nên không ghi DB thật hay upload ra ngoài.

## 5. API

Quy ước response:

```json
{ "status": "200", "message": "Thành công!", "data": {} }
```

Mọi API cần đăng nhập dùng header `Authorization: Bearer <token>`.
Giá trị tiền/rating/decimal được trả về dạng **number** (ví dụ `4590000`, `4.8`), không phải string.
`pagination.totalPages` luôn tối thiểu là `1` kể cả khi không có bản ghi.

### Auth

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| POST | `/api/auth/register` | — | `{ username, email, password, address? }` — gửi email xác thực |
| POST | `/api/auth/login` | — | `{ account, password }` (username hoặc email); tài khoản bị khoá trả 403 |
| GET | `/api/auth/me` | Đăng nhập | Hồ sơ của mình (kèm `emailVerified`) |
| PUT | `/api/auth/me` | Đăng nhập | `{ email?, address? }` — đổi email sẽ phải xác thực lại |
| PUT | `/api/auth/password` | Đăng nhập | `{ currentPassword, newPassword }` |
| POST | `/api/auth/forgot-password` | — | `{ email }` — gửi mã đặt lại (15 phút); email lạ vẫn trả 200 |
| POST | `/api/auth/reset-password` | — | `{ token, newPassword }` |
| POST | `/api/auth/verify-email` | — | `{ token }` — xác thực email (24 giờ) |
| POST | `/api/auth/resend-verification` | Đăng nhập | Gửi lại email xác thực |

Token reset/verify là chuỗi ngẫu nhiên 64 ký tự, DB chỉ lưu **hash SHA-256** + hạn dùng.
Response đăng nhập chỉ chứa thông tin công khai và JWT; không trả hash/hạn token reset hoặc xác thực email.
Chưa cấu hình SMTP thì nội dung mail (kèm token) được in ra console server — đủ để test local.

### Danh mục, thương hiệu & sản phẩm

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| GET | `/api/categories` | — | Danh sách danh mục |
| GET | `/api/categories/:id` | — | Chi tiết danh mục |
| POST/PUT/DELETE | `/api/categories/:id` | Admin | Thêm/sửa/xoá danh mục (`name`, `slug`) |
| GET | `/api/brands` | — | Danh sách thương hiệu kèm `_count.products` |
| GET | `/api/brands/:id` | — | Chi tiết thương hiệu |
| POST/PUT/DELETE | `/api/brands/:id` | Admin | Thêm/sửa/xoá thương hiệu (`name`) |
| GET | `/api/products` | — | `?page&limit&categoryId&brandId&brand&slug&search&sort` (`sort`: newest, price_asc, price_desc, name_asc, rating_desc); mỗi item có `stockQuantity`, `isInStock`, `detail` |
| GET | `/api/products/:id` | — | Chi tiết + `detail` theo loại; thương hiệu nằm ở `brand: { id, name }` |
| POST/PUT/DELETE | `/api/products/:id` | Admin | `brandId` bắt buộc khi tạo; body có `detail` ứng với danh mục (không chứa `brand`, không nhận `rating`) |
| GET | `/api/products/:id/rating` | — | Điểm trung bình, số lượt chấm và phân bố 1–5 sao từ bảng `ratings`: `{ rating, ratingCount, distribution: [{ score, count }] }` |
| POST | `/api/products/:id/rating` | Đăng nhập | `{ score }` nguyên 1–5, không cần mua hàng; chấm lại = đổi điểm → `{ rating, ratingCount, myScore }` |
| DELETE | `/api/products/:id/rating` | Đăng nhập | Rút đánh giá của mình → `{ rating, ratingCount, myScore: null }` |
| GET | `/api/products/:id/reviews` | — | `?page&limit` — nhận xét kèm `username`, `score`, `content` |
| GET | `/api/products/:id/reviews/mine` | Đăng nhập | Điểm sao, nhận xét của tài khoản hiện tại và quyền viết nhận xét: `{ myScore, review, canReview }` |
| POST | `/api/products/:id/reviews` | Đăng nhập | `{ score, content }` — **chỉ người đã mua** (đơn không huỷ); viết lại = sửa |
| DELETE | `/api/products/:id/reviews` | Đăng nhập | Xoá nhận xét của mình, **giữ** phiếu sao |
| DELETE | `/api/products/:id/reviews/:reviewId` | Admin | Admin xoá nhận xét theo sản phẩm (`NX-XXXX`) — moderation |

`rating` của sản phẩm là **trung bình tự tính** từ các lượt chấm trong bảng `ratings`
(mỗi user 1 phiếu/sản phẩm, unique `user_id + product_id`), kèm `ratingCount` = số phiếu.
Admin không còn điền `rating` tay — gửi lên sẽ bị lặng lẽ bỏ qua. Rating mẫu từ seed hiển thị
tới lượt chấm thật đầu tiên (`ratingCount: 0` nghĩa là chưa có phiếu thật); hết phiếu thì về `0`.
Review và rating dùng chung một bảng phiếu `ratings`: POST review tự upsert phiếu sao tương ứng,
xoá review chỉ xoá phần chữ. Nhờ vậy trung bình luôn tính từ một nguồn duy nhất.

`id` của `ratings` là mã `DG-XXXX`, của `reviews` là `NX-XXXX`, do CSDL sinh (sequence + default),
client không gửi lên — hai bảng này luôn thao tác qua `:id` sản phẩm + user đang đăng nhập.
Xem quy ước chung ở `docs/express-backend.md` mục 4.7.

Slug danh mục không được đổi sau khi tạo vì dùng để ánh xạ bảng thông số và đường dẫn catalog; admin vẫn sửa tên hiển thị được. Khi sửa sản phẩm, bỏ trường giá/tồn kho để giữ nguyên, gửi `0` để đặt về 0; chuỗi rỗng, null và boolean bị từ chối.

### Quy ước khoá chính của dự án

| Bảng | Khoá chính | Ví dụ |
| :--- | :--- | :--- |
| `ratings` | `DG-XXXX` | `DG-0001` |
| `reviews` | `NX-XXXX` | `NX-0001` |
| `shipping_methods` | `VC-XXXX` | `VC-0001` |
| Các bảng còn lại (`users`, `products`, `orders`, `search_samples`, ...) | `Int` tự tăng | `7` |

Ba bảng đầu dùng mã vì id của chúng hiện ra trước người dùng (quản trị vận chuyển, danh sách
nhận xét) và không có hệ thống nào bên ngoài lưu lại.
Các bảng nghiệp vụ và ML giữ `Int` vì `products`, `orders`, `carts`, `users`,
`search_samples` và các bảng chi tiết là đầu vào trực tiếp của ML (đồng bộ DB → CSV
rồi huấn luyện `.joblib`).

### Bảng dữ liệu phục vụ gợi ý & tìm kiếm (PostgreSQL)

- `search_samples` (`SearchSample`): `id`, `text` (unique), `intent` (`tim_kiem_san_pham` | `ngoai_pham_vi`), `created_at` — tập câu mẫu huấn luyện phân loại ý định tìm kiếm (mặc định seed 250 câu).

Mã do sequence + `DEFAULT` ở PostgreSQL sinh, không sinh trong service. Validator nhận mã dùng
`idCode()` (`src/validators/idCode.js`), không dùng `z.coerce.number()`.

### Gợi ý & tìm kiếm thông minh

Các endpoint storefront dưới đây gọi ML service nội bộ (`ML_SERVICE_URL`). Nếu ML tắt/timeout,
backend tự fallback bằng Prisma và trả `data.source = "fallback"`; API vẫn 200.

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| GET | `/api/products/search/smart` | — | `?q&page&limit`. Multinomial Naive Bayes dùng TF-IDF để phân loại ý định. Regex trích xuất thuộc tính để backend lọc trực tiếp các cột DB. |
| GET | `/api/products/:id/similar` | — | `?limit` — sản phẩm tương tự (KNN) |
| GET | `/api/products/:id/bundles` | — | `?limit`. Sản phẩm thường mua kèm theo FP-Growth. Khi ML lỗi, API trả `source: "fallback"` với danh sách rỗng. |
| GET | `/api/recommendations/featured` | — | `?categoryId&limit` — sản phẩm nổi bật |
| GET | `/api/recommendations/for-you` | Đăng nhập | `?limit&slug` — dùng sở thích khai báo khi chưa có lịch sử xem; có lịch sử thì ưu tiên ML, dự phòng bằng sở thích hoặc rating |
| GET | `/api/recommendations/preference-options` | Đăng nhập | Danh mục đang bán, khoảng ngân sách theo giá trong catalog và câu hỏi thuộc tính tương ứng |
| GET | `/api/recommendations/preferences` | Đăng nhập | `{ completed, preferences }` — sở thích của tài khoản hiện tại |
| PUT | `/api/recommendations/preferences` | Đăng nhập | `{ categorySlug?, budgetMin?, budgetMax?, attributes? }` — thay thế sở thích; `{}` ghi nhận bỏ qua toàn bộ |
| GET | `/api/recommendations/ml-status` | Admin | Kiểm tra nhanh trạng thái health của dịch vụ gợi ý |

Biểu mẫu sau đăng ký cho chọn một danh mục muốn tìm trước, ngân sách và thuộc tính theo danh mục. Mọi lựa chọn đều có thể bỏ qua. Khi lưu lựa chọn, ngay trong `/so-thich` hiện tối đa 8 sản phẩm còn hàng phù hợp, ưu tiên rating rồi số lượt đánh giá. API tìm kiếm thông minh nhận `q`, `limit=8` và `preferences` JSON được kiểm tra bằng schema sở thích, không cần ML suy đoán lại. Khách chưa lưu lựa chọn (kể cả đã bấm để sau) được đưa vào biểu mẫu mỗi lần đăng nhập và vẫn thấy lời nhắc trong thông tin cá nhân. Sở thích được lưu riêng, không tạo lượt xem giả và không cần train lại ML. Với gợi ý trang chủ, danh mục/ngân sách giới hạn ứng viên; thuộc tính dùng để xếp hạng mức độ phù hợp. Nếu bỏ qua toàn bộ và chưa có lịch sử, hệ thống vẫn gợi ý chung theo rating.

Khi cập nhật phiên bản có biểu mẫu sở thích, chạy `npx prisma migrate deploy` và `npx prisma generate` trong thư mục business service trước khi khởi động. Migration chỉ bổ sung các cột sở thích vào `users`, không cần seed hay reset dữ liệu.

Tìm kiếm thông minh dùng các trường sẵn có: giá, thương hiệu, kết nối, trọng lượng, polling rate, layout, hotswap, rapid trigger, macOS, kiểu switch, dạng tai nghe, micro và ANC. Ví dụ “bàn phím 87 phím” được chuẩn hóa thành `layout = TKL`; “chuột chống ồn dưới 1 triệu” đối chiếu switch chứa `Silent` và ngân sách. Boolean không xuất hiện trong câu có giá trị `null`; yêu cầu phủ định được giữ là `false`.

Khi nâng cấp tìm kiếm theo thuộc tính, chạy `npx prisma migrate deploy` và `npx prisma generate` trước khi khởi động. Migration xóa ba bảng nhãn sản phẩm cũ. Các bảng sản phẩm, thông số và câu mẫu phân loại ý định được giữ nguyên.

### Quản trị hệ thống gợi ý & Dạy gợi ý (Admin)

Tất cả endpoint dưới `/api/admin/ml` yêu cầu Bearer token admin.

| Method | Path | Mô tả |
| :--- | :--- | :--- |
| GET | `/api/admin/ml/status` | Trạng thái tổng quan `{ online, lastTrainedAt, autoLearn, training }` (ML tắt vẫn trả 200 với `online: false`) |
| POST | `/api/admin/ml/train` | Kích hoạt huấn luyện nền từ DB → CSV → `.joblib`; body tuỳ chọn `{ key?: "featured" \| "similar" \| "bundles" \| "personalized" \| "search" \| null }` (409 nếu đang chạy) |
| GET | `/api/admin/ml/train/status` | Tiến trình huấn luyện hiện tại và kết quả từng tính năng |
| GET | `/api/admin/ml/auto-learn` | Lấy cấu hình tự động học định kỳ (`enabled`, `interval_hours`, `last_checked_at`, `last_auto_trained_at`) |
| PATCH | `/api/admin/ml/auto-learn` | Cập nhật `{ enabled?, interval_hours? (1..168) }` |
| GET | `/api/admin/ml/curation` | Tổng hợp `featured_rules` & `bundle_samples` (từ ML service) cùng `search_samples` (từ PostgreSQL) |
| PATCH | `/api/admin/ml/curation/featured-rules` | Cập nhật quy tắc sản phẩm nổi bật `{ min_rating?, min_sold_count?, overrides? }` |
| POST / DELETE | `/api/admin/ml/curation/bundle-samples[/:id]` | Thêm / xoá nhóm sản phẩm thường mua kèm mẫu (`main_product_id`, `companion_product_ids`) |
| POST / DELETE | `/api/admin/ml/curation/search-samples[/:id]` | Thêm / xoá câu tìm kiếm mẫu lưu trong PostgreSQL (`SearchSample`) |

### Giỏ hàng (đăng nhập)

| Method | Path | Mô tả |
| :--- | :--- | :--- |
| GET | `/api/cart` | Giỏ + `subtotal`, `totalItems` |
| POST | `/api/cart/items` | `{ productId, quantity }` — cộng dồn nếu đã có |
| PUT | `/api/cart/items/:productId` | `{ quantity }` — 0 là xoá |
| DELETE | `/api/cart/items/:productId` | Xoá 1 dòng |
| DELETE | `/api/cart` | Xoá toàn bộ giỏ |

### Đơn hàng

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| POST | `/api/orders` | Đăng nhập | Checkout từ giỏ với `shippingMethodId`, `shippingAddress`, `shippingPhone` và `paymentMethod`. Mặc định là `cod`. Khi đã cấu hình có thể chọn `momo`, `vnpay` hoặc `vietqr`. |
| GET | `/api/orders` | Đăng nhập | `?page&limit&status` |
| GET | `/api/orders/:id` | Đăng nhập | Chi tiết đơn của mình (kèm `paymentMethod`, `paymentStatus`) |
| PATCH | `/api/orders/:id/cancel` | Đăng nhập | Huỷ đơn `pending` |
| GET | `/api/admin/orders` | Admin | Lọc theo `status`, `userId`, `search`, `from`, `to`, `paymentMethod` và `paymentStatus`. Phân trang theo `page` và `limit`. |
| GET | `/api/admin/orders/:id` | Admin | Chi tiết một đơn bất kỳ (kèm `user`, `items`, `shippingMethod`) |
| PATCH | `/api/admin/orders/:id/status` | Admin | `{ status }` theo máy trạng thái |
| PATCH | `/api/admin/orders/:id/payment` | Admin | Cập nhật `paymentStatus` cho COD hoặc VietQR. VietQR cần `reconciliation` gồm `transferContent`, `amount` và `reference`. |
| GET | `/api/payment-info` | — | `{ methods }` chứa các phương thức khả dụng cho đơn mới. |
| GET / PUT | `/api/admin/payment-settings` | Admin | Xem và lưu cấu hình trong **Admin → Cấu hình thanh toán**. |
| GET | `/api/shipping-methods` | — | Phương thức đang hoạt động (admin thấy cả đã tắt) |
| POST/PUT/DELETE | `/api/shipping-methods/:id` | Admin | CRUD phí vận chuyển; `:id` dạng `VC-XXXX` |

### Vòng đời đơn hàng

```text
pending ──> confirmed ──> shipping ──> delivered
   └──────────┴──> cancelled  (hoàn tồn kho)
```

Chuyển sai luồng trả 400 kèm `data.allowedStatuses`.

### Thanh toán

- COD được chọn mặc định. Admin xác nhận đã thu tiền trong chi tiết đơn.
- MoMo dùng cổng thanh toán tự động với `POST /api/orders/:id/payment/momo` và IPN `POST /api/payment-info/momo/ipn`. Đơn chuyển tiền MoMo cũ vẫn hiển thị trong lịch sử.
- VNPAY Sandbox dùng `POST /api/orders/:id/payment/vnpay` để tạo link thanh toán và `GET /api/payment-info/vnpay/ipn` để xác nhận thanh toán.
- VietQR dùng `GET /api/orders/:id/payment/vietqr` để hiển thị mã QR theo đơn. Trong **Cấu hình thanh toán**, nhập tên chủ tài khoản, chọn ngân hàng và nhập số tài khoản. Admin đối chiếu sao kê và xác nhận trong chi tiết đơn.
- Bỏ trống cấu hình nhận tiền VietQR để tắt VietQR cho đơn mới. Đơn VietQR lưu thông tin người nhận tại thời điểm đặt.
- Khi chưa lưu cấu hình trên admin, VietQR dùng cấu hình từ môi trường backend nếu có. Chạy `npx prisma migrate deploy` và `npx prisma generate` để cập nhật cơ sở dữ liệu và Prisma Client.
- Đơn đã lưu với `bank_transfer` vẫn hiển thị trong lịch sử.

#### Chạy thử VNPAY Sandbox

1. Đăng ký [merchant Sandbox](https://pay.vnpaytest.vn/dev-registration) với IPN URL HTTPS công khai trỏ đến `/api/payment-info/vnpay/ipn`.
2. Thêm `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` từ thông tin merchant vào file `.env` của business service. Đặt `APP_URL` thành địa chỉ frontend, ví dụ `http://localhost:3000` khi chạy local. Khởi động lại business service.
3. Đặt một đơn thử, chọn VNPAY rồi dùng [thẻ thử NCB của VNPAY](https://sandbox.vnpaytest.vn/apis/vnpay-demo/). Sau khi quay về trang đơn hàng, kiểm tra trạng thái **Đã thanh toán** và mã giao dịch. Trạng thái được ghi khi backend nhận IPN hợp lệ.

### Quản lý user (Admin)

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| GET | `/api/admin/users` | Admin | `?page&limit&search&role&isLocked` — không lộ password/token |
| PATCH | `/api/admin/users/:id/lock` | Admin | `{ isLocked: true/false }` — khoá/mở tài khoản |
| PATCH | `/api/admin/users/:id/role` | Admin | `{ role: "admin" \| "customer" }` |

Không thể tự khoá hoặc tự đổi role chính mình (400). User bị khoá: mọi API mang token cũ
trả 403 ngay (middleware đọc DB mỗi request), đăng nhập cũng bị chặn.

### Nhập ảnh bằng link hoặc upload file (Admin)

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| POST | `/api/admin/uploads` | Admin | JSON `{ imageUrl }` → `{ url, source: "url" }` |
| POST | `/api/admin/uploads` | Admin | multipart `image` (jpeg/png/webp/gif, tối đa 5MB) → `{ url, source: "upload", path, size, contentType }` |

Chỉ gửi một nguồn ảnh trong mỗi request; gửi cả file `image` và `imageUrl` bị từ chối. Link cần có giao thức HTTP/HTTPS; không nhận `data:`, base64, đường dẫn máy cá nhân hoặc FTP. BE kiểm tra định dạng link, không tải hay kiểm tra nội dung website bên ngoài.

Ví dụ dùng link (header `Authorization: Bearer <token admin>`):

```http
POST /api/admin/uploads
Content-Type: application/json

{"imageUrl":"https://example.com/product.jpg"}
```

Với upload, gửi `multipart/form-data` có một file tên field `image`; để HTTP client tự tạo boundary. Lấy `data.url` từ response của một trong hai cách và gửi trong JSON `{ "imageUrl": "..." }` của `POST /api/products` hoặc `PUT /api/products/:id`. Endpoint nhập ảnh không tự tạo/sửa sản phẩm. Có thể gửi trực tiếp link HTTP/HTTPS trong JSON sản phẩm nếu không cần bước kiểm tra link riêng.

Ảnh đẩy lên **Supabase Storage** (bucket `SUPABASE_STORAGE_BUCKET`, mặc định `product-images`,
phải để public). Chưa cấu hình `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` thì ảnh được lưu tại `uploads/products/` và phục vụ công khai qua `/uploads/`. Nếu backend chạy sau reverse proxy, đặt `PUBLIC_API_URL` bằng URL công khai. Thư mục `uploads/` cần được giữ lại khi triển khai hoặc gắn ổ lưu trữ bền vững.
Dùng `url` trả về làm `imageUrl` khi tạo/sửa sản phẩm.

DB lưu một URL tại `products.image_url` (text). URL có thể trỏ đến ảnh bên ngoài hoặc file đã upload lên Storage; file ảnh không lưu trực tiếp trong PostgreSQL. Frontend lấy `imageUrl` từ API sản phẩm để hiển thị theo cùng một cách cho cả hai nguồn.

### Thống kê (Admin)

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| GET | `/api/admin/stats/overview` | Admin | Tổng user/sản phẩm, đơn theo trạng thái, doanh thu đơn `delivered`, số đơn chờ thanh toán |
| GET | `/api/admin/stats/revenue` | Admin | `?groupBy=day\|month&from&to` — doanh thu đơn `delivered` theo kỳ; `from`/`to` và kỳ đều theo `APP_TIME_ZONE` |
| GET | `/api/admin/stats/top-products` | Admin | `?limit` — bán chạy theo số lượng trong đơn đã giao |
| GET | `/api/admin/stats/low-stock` | Admin | `?threshold&limit` — sản phẩm sắp hết hàng |

Kỳ doanh thu được cắt theo múi giờ `APP_TIME_ZONE` (mặc định `Asia/Ho_Chi_Minh`).
Tham số `from`/`to` của thống kê và danh sách đơn phải là ngày thực dạng `YYYY-MM-DD`, và `from <= to`.
Mỗi phần tử trả về hai trường: `period` dạng ISO (`2026-11-07` hoặc `2026-11`) để client
sắp xếp/lọc, và `periodLabel` dạng `DD/MM/YYYY` (`07/11/2026`) hoặc `MM/YYYY` (`11/2026`)
để hiển thị.

### Quy ước ngày tháng

- CSDL lưu UTC; các trường `createdAt`/`updatedAt` trong response giữ nguyên ISO 8601.
- Ngày hiển thị cho người dùng luôn là `DD/MM/YYYY`, dùng helper trong `src/utils/date.js`
  (`formatDate`, `formatMonthYear`, `formatIsoDate`). Không tự nối chuỗi ngày bằng `-`.
- Múi giờ hiển thị cấu hình qua `APP_TIME_ZONE`, không phụ thuộc múi giờ máy chủ.

### Biến môi trường bổ sung

Ngoài các biến cũ (xem `.env.example`), các tính năng mới cần:

| Nhóm | Biến | Ghi chú |
| :--- | :--- | :--- |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_URL` | Thiếu `SMTP_HOST` → mail in ra console (test local được ngay) |
| Storage | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Thiếu → lưu vào `uploads/`; `PUBLIC_API_URL` tuỳ chọn |
| VietQR | `VIETQR_BANK_ID`, `BANK_NAME`, `BANK_ACCOUNT`, `BANK_HOLDER` | Dùng để tạo mã QR theo đơn |
| Múi giờ | `APP_TIME_ZONE` | Mặc định `Asia/Ho_Chi_Minh`; ảnh hưởng định dạng ngày và gom nhóm doanh thu |

## 6. Tích hợp ML service

Backend gọi ML service qua `src/clients/ml.client.js` với timeout ngắn (`ML_TIMEOUT_MS`,
mặc định 1200ms) và **luôn trả `null` khi lỗi**. Các service gợi ý sau đó fallback Prisma.

Biến môi trường cần thêm vào `.env`:

```env
ML_SERVICE_URL=http://localhost:8000
ML_TIMEOUT_MS=1200
# Phải trùng ML_INTERNAL_TOKEN trong ../ml-service/.env (nếu có đặt)
ML_INTERNAL_TOKEN=doi_thanh_chuoi_bi_mat_noi_bo
```

Chạy ML service (chi tiết ở `../ml-service/README.md`):

```powershell
cd ../ml-service
.\venv\Scripts\python.exe -m uvicorn src.main:app --host localhost --port 8000
```

ML chỉ trả `product_id` + điểm số. Backend hydrate giá/tồn kho/ảnh từ DB nên dữ liệu
luôn mới. ML kết nối PostgreSQL bằng tài khoản **read-only**.

## 7. Ghi chú thiết kế

- Giá trong `order_items` là **snapshot** lúc đặt, không đổi khi sửa giá sản phẩm.
- Tồn kho trừ bằng `updateMany` có điều kiện `stockQuantity >= quantity` trong transaction để tránh bán âm kho.
- Bảng chi tiết sản phẩm map theo `categories.slug` (`chuot`, `ban-phim`, `tai-nghe`, `lot-chuot`, `setup`).
- Huỷ đơn chỉ hoàn kho một lần nhờ kiểm tra transition trong transaction.
- Chấm điểm khoá dòng sản phẩm (`SELECT ... FOR UPDATE`) trong transaction trước khi tính lại trung bình `rating`/`ratingCount`, chống ghi đè khi nhiều người chấm đồng thời.
- Review kiểm tra người mua bằng `order_items` thuộc đơn **không huỷ** của chính user đó; upsert review và upsert phiếu sao chạy chung một transaction với khoá dòng sản phẩm.
- Token quên mật khẩu / xác thực email: sinh ngẫu nhiên, chỉ lưu hash SHA-256 trong DB, một lần dùng (xoá sau khi dùng), có hạn.
- `authenticate` đọc lại user từ DB mỗi request: role luôn mới và tài khoản bị khoá mất hiệu lực token ngay lập tức.
- Doanh thu và top sản phẩm chỉ tính đơn `delivered`.
