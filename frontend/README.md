# Gear Shop — Frontend (Next.js)

Frontend Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + TypeScript cho cửa hàng Gear Shop và khu vực quản trị.
Thiết kế theo `docs/UI-UX-SKILLS.md`.

## Chạy local

Cần business service chạy ở `http://localhost:5001` (xem `docs/Agents.md`).

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000 mặc định — đổi cổng: npm run dev -- -p 3001
```

Production & kiểm tra chất lượng:

```bash
npx next typegen   # sinh route types sau khi thêm/xoá route
npx tsc --noEmit   # kiểm tra TypeScript
npm run lint       # ESLint (eslint-config-next)
npm run build
npm run start -- -p 3001
```

Biến môi trường (`.env.local`, xem `.env.example`):

| Biến | Mặc định | Ý nghĩa |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:5001` | Địa chỉ business service |

## Routes

### Cửa hàng (`app/(shop)/`)

| Route | Nội dung | Render |
| :--- | :--- | :--- |
| `/` | Trang chủ: hero slideshow, danh mục, sản phẩm nổi bật & dành riêng cho bạn, smart search | Server + Suspense |
| `/san-pham` | Tất cả sản phẩm + bộ lọc (hãng, sort, tìm thường / tìm hiểu câu `smart=1`) | Server, searchParams |
| `/danh-muc/[slug]` | Listing một danh mục hoặc trang nhóm (`gaming-gear`, `office-gear`) | Server, searchParams |
| `/san-pham/[id]` | Chi tiết + thông số + sản phẩm tương tự & thường mua kèm (ML, tự động fallback) | Server |
| `/gio-hang` | Giỏ khách (`localStorage`) / giỏ server + gợi ý mua kèm | Client |
| `/thanh-toan` | Chọn phí vận chuyển, địa chỉ/SĐT, đặt đơn | Client |
| `/dang-nhap` | Đăng nhập / đăng ký, đồng bộ giỏ khách sau đăng nhập | Client |
| `/don-hang` | Lịch sử đơn hàng, huỷ đơn `pending` | Client |
| `/thong-tin-ca-nhan` | Cập nhật hồ sơ & đổi mật khẩu | Client |

### Quản trị (`app/admin/`)

Toàn bộ khu quản trị dùng khung riêng `components/admin/shell.tsx` (`max-w-[1600px]`) + `AdminGate` (chặn non-admin ở phía server).

| Route | Sidebar | Nội dung |
| :--- | :--- | :--- |
| `/admin` | Tổng quan | Doanh thu, tổng đơn, top sản phẩm, sắp hết hàng |
| `/admin/don-hang` | Đơn hàng | Danh sách đơn, cập nhật trạng thái & thanh toán |
| `/admin/san-pham` | Sản phẩm | CRUD sản phẩm, thông số theo danh mục, gắn **Tag gợi ý** (`tagIds`) trực tiếp trong modal (`max-w-4xl`) |
| `/admin/khach-hang` | Khách hàng | Quản lý tài khoản, khoá/mở, phân quyền, đặt lại mật khẩu |
| `/admin/nhan-xet` | Nhận xét | Kiểm duyệt và xoá nhận xét |
| `/admin/danh-muc` | Danh mục | CRUD danh mục |
| `/admin/thuong-hieu` | Thương hiệu | CRUD thương hiệu |
| `/admin/van-chuyen` | Vận chuyển | CRUD phương thức vận chuyển |
| `/admin/ml` | Tự động học | Trạng thái hệ thống gợi ý, bật/tắt tự động học định kỳ (6h / 12h / 24h), nút **Cập nhật gợi ý ngay** với thanh tiến độ real-time |
| `/admin/ml/day-goi-y` | Dạy gợi ý | 4 tab quản trị không kỹ thuật: **Tag** (tạo/xoá tag, tự lưu ngay khi tick sản phẩm), **Mua kèm** (gom nhóm sản phẩm mua chung), **Nổi bật** (điều kiện sao/lượt bán + ghim/ẩn sản phẩm), **Tìm kiếm** (câu tìm kiếm mẫu & liên kết `Từ khóa → Tag`) |

> Các màn hình kỹ thuật cũ (upload/download CSV, nạp model thủ công, thông số `serviceUrl`/metrics) và trang xem trước `/admin/ml/xem-thu` đã được gỡ bỏ hoàn toàn để giữ trải nghiệm đơn giản cho người vận hành cửa hàng.

## API Proxy nội bộ (`app/api/`)

- `/api/auth/{login,register,me,logout}`: quản lý phiên đăng nhập bằng cookie httpOnly `gear_token`.
- `/api/proxy/[...path]`: proxy các request cần đăng nhập (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) tới business service với Bearer JWT lấy từ cookie httpOnly (client không bao giờ đọc được token).

## Cấu trúc thư mục

```
app/
  (shop)/          # Các trang bán hàng (slug tiếng Việt)
  admin/           # Khu quản trị (tách riêng Tự động học & Dạy gợi ý)
  api/             # Auth routes + proxy same-origin
components/
  admin/           # shell.tsx, gate.tsx, ui.tsx (Modal, Switch, Pill, Table...)
  ...              # ui, header, footer, store (auth+giỏ+toast), product-card, hero...
lib/
  api.ts           # Typed API client (catalogApi, api, api.admin.*)
  types.ts         # Kiểu dữ liệu (Product, TagSummary, AdminTag, MlStatus, MlCuration...)
  format.ts        # Định dạng tiền tệ, thời gian vi-VN
  server-auth.ts   # Đọc cookie httpOnly & gọi backend phía server
```

## Quy ước

- **Design tokens**: khai báo trong `app/globals.css` (`:root` + `@theme`); component chỉ dùng class token (`bg-accent`, `bg-accent-soft`, `text-muted`, `border-line`, `rounded-card`, `rounded-btn`), không dùng màu hex tự do.
- **ML là enhancement**: mọi khối gợi ý trên cửa hàng đều có fallback tự động khi ML service không khả dụng; admin chỉ thao tác ngôn ngữ cửa hàng (không lộ thuật toán hay đường dẫn tệp model).
