# Gear Shop — Hệ thống thương mại điện tử thông minh

Nền tảng thương mại điện tử chuyên về phụ kiện máy tính & góc làm việc/chơi game (chuột, bàn phím, tai nghe, lót chuột, ghế/bàn/arm setup), tích hợp gợi ý sản phẩm cá nhân hóa, tìm kiếm thông minh tiếng Việt và quy trình tự động học định kỳ.

> Tài liệu kiến trúc chi tiết & hợp đồng API cho AI Agent và lập trình viên: [`docs/Agents.md`](docs/Agents.md).

---

## Kiến trúc hệ thống

Hệ thống gồm **3 service** độc lập dùng chung cơ sở dữ liệu **PostgreSQL** (không yêu cầu Docker):

```text
  [Người dùng / Admin]
           │
           ▼
  ┌──────────────────────────────────┐
  │ Frontend (Next.js 16 + React 19) │  http://localhost:3000 (hoặc :3001)
  │ - Storefront: /san-pham, /gio-hang...
  │ - Admin phi kỹ thuật: /admin/ml, /admin/ml/day-goi-y
  │ - Auth/Proxy: /api/auth/*, /api/proxy/* (cookie httpOnly)
  └────────────────┬─────────────────┘
                   │ HTTP (REST + Bearer JWT từ proxy)
                   ▼
  ┌──────────────────────────────────┐       HTTP nội bộ      ┌────────────────────────────────────┐
  │ Business Service                 │ ─────────────────────► │ ML Service (FastAPI + scikit-learn)│
  │ (Express + Prisma ORM)           │                        │ http://localhost:8000 (chỉ nội bộ) │
  │ http://localhost:5001 (hoặc :3000)                        │ - Cosine, FP-Growth, Cosine+KMeans │
  │ - Nghiệp vụ, kho, đơn hàng, auth │                        │ - Naive Bayes, Regex, Decision Tree │
  │ - Thuộc tính DB, SearchSample   │                        │ - DB→CSV sync, trainer, AutoLearn  │
  │ - Hydrate giá/ảnh & fallback DB  │                        │ - Chỉ đọc PostgreSQL (read-only)   │
  └────────────────┬─────────────────┘                        └─────────────────┬──────────────────┘
                   │                                                            │
                   │ quyền đọc/ghi (Prisma)                                     │ quyền SELECT (ml_reader)
                   └────────────────────────► PostgreSQL ◄──────────────────────┘
```

- **Business Service là nguồn sự thật nghiệp vụ**: mọi giá bán, tồn kho, đơn hàng, đánh giá, thuộc tính sản phẩm và `SearchSample` đều do Express + Prisma quản lý.
- **ML Service là thành phần nâng cao (enhancement)**: trả `product_id` + điểm số hoặc kết quả phân tích tìm kiếm. Nếu ML tắt hoặc timeout (`1200ms`), cửa hàng dùng dữ liệu dự phòng từ danh mục sản phẩm. Riêng API mua kèm trả danh sách rỗng với `source: "fallback"` để trang chi tiết hiển thị gợi ý mua sắm.

---

## Cấu trúc thư mục

```text
HeThongThongMinh/
├── frontend/                   # Next.js 16 (App Router), TypeScript, Tailwind CSS v4
├── backend/
│   ├── business-service/       # Express + Prisma ORM, PostgreSQL migrations & seeds
│   └── ml-service/             # FastAPI, 5 thuật toán ML, data_sync, trainer & scheduler
├── docs/
│   ├── Agents.md               # Kiến trúc tổng thể 3 service, API & quy ước code
│   ├── express-backend.md      # Quy ước thiết kế Business Service
│   └── UI-UX-SKILLS.md         # Quy chuẩn giao diện cửa hàng & admin
└── README.md
```

Chi tiết từng service xem thêm tại:
- [`frontend/README.md`](frontend/README.md) & [`frontend/AGENTS.md`](frontend/AGENTS.md)
- [`backend/business-service/README.md`](backend/business-service/README.md)
- [`backend/ml-service/README.md`](backend/ml-service/README.md)

---

## Yêu cầu môi trường

- **Node.js** 20+
- **Python** 3.11+ (cài cùng `venv`)
- **PostgreSQL** 16 (PostgreSQL local hoặc Supabase)

---

## Cài đặt & Chạy local

> **Lưu ý về cổng**: `frontend` mặc định dùng cổng `3000` và gọi Business Service ở `http://localhost:5001`. Trong `backend/business-service/.env`, hãy đặt `PORT=5001` (hoặc nếu giữ `PORT=3000`, hãy đặt `NEXT_PUBLIC_API_URL=http://localhost:3000` ở frontend và chạy frontend ở cổng khác như `3001`).

### 1. Business Service (`backend/business-service`)

```powershell
cd backend/business-service
npm install
Copy-Item .env.example .env      # cấu hình DATABASE_URL, JWT_SECRET, PORT=5001, ML_INTERNAL_TOKEN
npx prisma generate
npx prisma migrate deploy
npm run seed                     # seed sản phẩm, tài khoản demo và câu tìm kiếm mẫu
npm run dev
```

- Kiểm tra: `GET http://localhost:5001/api/health`
- Tài khoản demo: Admin `admin` / `admin123` · Khách hàng `khachhang1` / `123456`

### Chạy bản trình diễn với dữ liệu mô phỏng

Xem [kịch bản trình bày trong 6 phút](docs/KICH_BAN_BAO_VE.md) để đối chiếu từng tiêu chí với các trang báo cáo và chạy lại ba phép đo về tìm kiếm, sản phẩm tương tự và mua kèm.

Để thử gợi ý theo đúng mã hàng của bộ mô hình, dùng một PostgreSQL cục bộ trống riêng cho buổi trình diễn. Từ bước Business Service ở trên, sau khi chạy `npx prisma migrate deploy`, chọn **`npm run seed:demo` thay cho `npm run seed`**. Chạy lệnh một lần trước khi bật các dịch vụ. Lệnh dùng một giao dịch, từ chối môi trường production và cơ sở dữ liệu đã có người dùng hoặc sản phẩm. Hai tài khoản khách trình diễn là `khachhang1` và `khachhang2` với mật khẩu mẫu ở trên.

- CSV ban đầu có 946 sản phẩm, 738 đơn, 814 bản ghi xem và 736 mẫu tìm kiếm. Các tài khoản mô phỏng bị khóa. Giá và thuộc tính đến từ CSV. Ảnh thiếu được thay bằng biểu tượng danh mục. Điểm từng lượt chấm, người đặt và thông tin giao hàng được mô phỏng để thử nghiệp vụ.
- Bộ dữ liệu giữ 946 sản phẩm và 736 câu tìm kiếm. Màu/switch nằm ở cột riêng để phân biệt biến thể. CSV mua kèm có 3.622 dòng trong 738 giỏ, kèm 3.615 lượt chấm sao mô phỏng. Xem [dữ liệu, nguồn sản phẩm và cách tái lập](docs/dataset.md).
- Trong `backend/ml-service/.env`, đặt `GEAR_DEMO=1`, dùng cùng cơ sở dữ liệu thử với Business Service và cùng `ML_INTERNAL_TOKEN`. Khi khởi động lần đầu, dịch vụ sao chép dữ liệu và mô hình vào `.demo/`. Các lần cập nhật sau dùng thư mục này. Hai dịch vụ vẫn dùng cấu hình mặc định khi bỏ cờ demo. Để lặp lại thí nghiệm từ đầu, dùng bản sao dự án sạch và một cơ sở dữ liệu thử mới.
- Từ thư mục `backend/ml-service`, chạy `python -m scripts.compare_bundles` trong môi trường ảo để tái lập phép đo mua kèm trong bộ nhớ. CSV hiện tại có 88 luật. Sau khi mô phỏng 8 đơn thêm cặp 9 và 388, có 90 luật, trong đó G304 gợi ý G640. Lệnh chỉ đọc tệp giao dịch gốc.

#### Kịch bản kiểm tra trên trình duyệt

1. Tại trang chủ, nhập “chuột không dây dưới một triệu”. Kiểm tra dòng diễn giải, giới hạn giá 1.000.000 đồng và kết quả lọc.
2. Dùng hai phiên trình duyệt độc lập. Trước khi mở trang chi tiết, khai báo sở thích cho một tài khoản chọn chuột tối đa 1 triệu và một tài khoản chọn bàn phím tối đa 2,5 triệu. So sánh khối Gợi ý cho bạn. Mở sản phẩm, trở về trang chủ, tải lại và kiểm tra lời giải thích theo lịch sử xem.
3. Trên dữ liệu ban đầu, mở `/san-pham/9`. Tạo 8 đơn COD thử, mỗi đơn gồm một G304 mã 9 và một G640 mã 388. Chỉ đơn chưa hủy tham gia phép đo. Để quan sát chính xác thời điểm thay đổi, tạm tắt tự động học trong môi trường thử trước khi tạo đơn.
4. Mở `/admin/ml`, chọn **Cập nhật gợi ý ngay** rồi kiểm tra kết quả từng mô hình. Tải lại trang G304 và quan sát khối Thường mua kèm. Bật lại lịch nếu cần. Với cấu hình demo, trường `metrics.comparison` trong `.demo/models/intent_model.manifest.json` lưu Macro-F1 của hai phiên bản trên cùng bộ câu kiểm tra. Các câu trùng dữ liệu huấn luyện hiện tại được loại sau chuẩn hóa.
5. Tại `/admin/ml/day-goi-y`, thử thêm một câu mẫu, gán nhãn và cập nhật lại. So sánh cùng truy vấn ở hai lần chạy. Thay đổi dữ liệu có thể làm tăng, giảm hoặc giữ nguyên kết quả đánh giá.

### 2. ML Service (`backend/ml-service`)

```powershell
cd backend/ml-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # cấu hình DATABASE_URL (khuyến nghị role read-only) & ML_INTERNAL_TOKEN trùng BE
.\venv\Scripts\python.exe -m uvicorn src.main:app --host localhost --port 8000 --reload
```

- Kiểm tra: `GET http://localhost:8000/health` và `GET http://localhost:8000/ready`
- Nếu chưa có tệp `.joblib` trong `models/`, chạy các service rồi vào `/admin/ml` và chọn **Cập nhật gợi ý ngay** để huấn luyện từ CSV trong `data/`.

### 3. Frontend (`frontend`)

```powershell
cd frontend
npm install
# Nếu backend chạy khác cổng 5001, tạo .env.local với:
# NEXT_PUBLIC_API_URL=http://localhost:5001
npm run dev                      # http://localhost:3000 (hoặc: npm run dev -- -p 3001)
```

---

## Hệ thống ML, Tự động học & Dạy gợi ý

### 5 tính năng thông minh trên cửa hàng

| Tính năng | Thuật toán (`backend/ml-service`) | Dữ liệu đầu vào |
| :--- | :--- | :--- |
| **Sản phẩm nổi bật** | Decision Tree (`decision_tree/`) | Rating, số lượt chấm, tỷ lệ tích cực, lượt bán + `featured_rules` |
| **Sản phẩm tương tự** | Cosine Similarity (`knn/`) | Thuộc tính sản phẩm đang bán từ PostgreSQL |
| **Thường mua kèm** | FP-Growth (`fp_growth/`) | Đơn hàng chưa hủy + `bundle_samples` do admin dạy |
| **Gợi ý cho bạn** | Cosine + K-Means (`cosine_kmeans/`) | Lịch sử xem sản phẩm (`product_views`) + thuộc tính sản phẩm từ PostgreSQL |
| **Tìm kiếm thông minh** | Multinomial Naive Bayes + TF-IDF + Regex (`nb_regex/`) | `SearchSample` để học ý định; Regex trích xuất thuộc tính cho bộ lọc Prisma |

### Quy trình đồng bộ DB → CSV & Tự động học

1. **Quản lý dữ liệu dạy gợi ý**:
   - PostgreSQL lưu thuộc tính sản phẩm và `SearchSample`.
   - `backend/ml-service/data/ml_curation.json` lưu cấu hình `auto_learn`, `featured_rules` (ngưỡng sao/lượt bán, ghim/ẩn sản phẩm) và `bundle_samples`.
2. **Đồng bộ & Huấn luyện (`Single CSV Source of Truth`)**:
   - `sync_db_to_csv()` trong `src/services/data_sync.py` đồng bộ PostgreSQL và `ml_curation.json` thành 5 nhóm dữ liệu CSV trong `data/`.
   - `src/services/trainer.py` gọi lần lượt các hàm huấn luyện trong `src/services/training.py` ở luồng nền và tự động nạp từng model `.joblib` khi huấn luyện thành công.
3. **Tự động học định kỳ (`AutoLearnScheduler`)**:
   - `src/services/scheduler.py` kiểm tra thay đổi nội dung dữ liệu khi đến kỳ. AutoLearn chỉ ghi nhận lần học mới sau khi cả 5 mô hình huấn luyện và nạp thành công.

### Giao diện quản trị phi kỹ thuật (Admin)

- **`/admin/ml` (Tự động học)**: xem trạng thái hệ thống gợi ý, bật/tắt tự động học định kỳ, chọn chu kỳ (6h / 12h / 24h) và bấm **Cập nhật gợi ý ngay** với thanh tiến độ thời gian thực.
- **`/admin/ml/day-goi-y` (Dạy gợi ý)**: 3 tab thao tác bằng ngôn ngữ cửa hàng:
  - **Mua kèm**: tạo/xóa nhóm sản phẩm thường mua chung.
  - **Nổi bật**: chỉnh điều kiện sao/lượt bán tối thiểu và ghim/ẩn từng sản phẩm.
  - **Tìm kiếm**: thêm/xóa câu tìm kiếm mẫu (`SearchSample`).
- **`/admin/san-pham`**: tạo/sửa sản phẩm cùng thông số kỹ thuật theo danh mục.

---

## Kiểm thử & Xác minh

### Business Service (`backend/business-service`)

```powershell
node --test test/admin-ml.test.js
npm run test:admin
npm run test:images
```

### ML Service (`backend/ml-service`)

```powershell
.\venv\Scripts\python.exe -m pytest -q
```

### Frontend (`frontend`)

```powershell
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
```
