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
  │ - Nghiệp vụ, kho, đơn hàng, auth │                        │ - LinearSVC+Regex, Decision Tree   │
  │ - Tag, SearchSample, KeywordTag  │                        │ - DB→CSV sync, trainer, AutoLearn  │
  │ - Hydrate giá/ảnh & fallback DB  │                        │ - Chỉ đọc PostgreSQL (read-only)   │
  └────────────────┬─────────────────┘                        └─────────────────┬──────────────────┘
                   │                                                            │
                   │ quyền đọc/ghi (Prisma)                                     │ quyền SELECT (ml_reader)
                   └────────────────────────► PostgreSQL ◄──────────────────────┘
```

- **Business Service là nguồn sự thật nghiệp vụ**: mọi giá bán, tồn kho, đơn hàng, đánh giá, `Tag`/`ProductTag`, `SearchSample` và `KeywordTag` đều do Express + Prisma quản lý.
- **ML Service là thành phần nâng cao (enhancement)**: chỉ trả `product_id` + điểm số (hoặc kết quả parse tìm kiếm). Nếu ML tắt hoặc timeout (`1200ms`), Business Service tự động fallback sang truy vấn Prisma để cửa hàng luôn hoạt động bình thường.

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
npm run seed                     # seed sản phẩm, tài khoản demo, 10 Tag, 250 SearchSample, 27 KeywordTag
npm run dev
```

- Kiểm tra: `GET http://localhost:5001/api/health`
- Tài khoản demo: Admin `admin` / `admin123` · Khách hàng `khachhang1` / `123456`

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
- Nếu chưa có tệp `.joblib` trong `models/`, huấn luyện sẵn từ CSV trong `data/`:

```powershell
.\venv\Scripts\python.exe scripts\train_featured.py --source csv
.\venv\Scripts\python.exe scripts\train_cosine.py --source csv
.\venv\Scripts\python.exe scripts\train_fp_growth.py --source csv
.\venv\Scripts\python.exe scripts\train_kmeans.py --source csv
.\venv\Scripts\python.exe scripts\train_svm.py --source csv
```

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
| **Sản phẩm tương tự** | Cosine Similarity (`knn/`) | Thuộc tính sản phẩm đang bán + `Tag` từ PostgreSQL |
| **Thường mua kèm** | FP-Growth (`fp_growth/`) | Đơn hàng chưa hủy + `bundle_samples` do admin dạy |
| **Gợi ý cho bạn** | Cosine + K-Means (`cosine_kmeans/`) | Lịch sử xem sản phẩm (`product_views`) + `Tag` từ PostgreSQL |
| **Tìm kiếm thông minh** | LinearSVC + TF-IDF + Regex (`nb_regex/`) | `SearchSample` (intent) + Regex ràng buộc cứng/mềm + khớp `KeywordTag` / `ProductTag` ở PostgreSQL |

### Quy trình đồng bộ DB → CSV & Tự động học

1. **Quản lý dữ liệu dạy gợi ý**:
   - PostgreSQL lưu `Tag`, `ProductTag`, `SearchSample` và `KeywordTag`.
   - `backend/ml-service/data/ml_curation.json` lưu cấu hình `auto_learn`, `featured_rules` (ngưỡng sao/lượt bán, ghim/ẩn sản phẩm) và `bundle_samples`.
2. **Đồng bộ & Huấn luyện (`Single CSV Source of Truth`)**:
   - `src/data_sync.py` (`sync_db_to_csv()`) đồng bộ dữ liệu sạch từ PostgreSQL và `ml_curation.json` ra 5 tệp CSV trong `data/`.
   - `src/trainer.py` chạy nền tuần tự 5 script `scripts/train_*.py --source csv` và tự động reload model `.joblib` vào bộ nhớ sau khi mỗi model hoàn tất.
3. **Tự động học định kỳ (`AutoLearnScheduler`)**:
   - Khởi chạy cùng FastAPI lifespan (`src/scheduler.py`), định kỳ kiểm tra `auto_learn.enabled`, `interval_hours` (6h / 12h / 24h) và `compute_data_fingerprint()`; chỉ kích hoạt train lại khi đủ chu kỳ và dữ liệu thực sự thay đổi.

### Giao diện quản trị phi kỹ thuật (Admin)

- **`/admin/ml` (Tự động học)**: xem trạng thái hệ thống gợi ý, bật/tắt tự động học định kỳ, chọn chu kỳ (6h / 12h / 24h) và bấm **Cập nhật gợi ý ngay** với thanh tiến độ thời gian thực.
- **`/admin/ml/day-goi-y` (Dạy gợi ý)**: 4 tab thao tác bằng ngôn ngữ cửa hàng:
  - **Tag**: tạo/xóa tag sở thích và tick gán sản phẩm (tự lưu ngay).
  - **Mua kèm**: tạo/xóa nhóm sản phẩm thường mua chung.
  - **Nổi bật**: chỉnh điều kiện sao/lượt bán tối thiểu và ghim/ẩn từng sản phẩm.
  - **Tìm kiếm**: thêm/xóa câu tìm kiếm mẫu (`SearchSample`) và liên kết `Từ khóa → Tag` (`KeywordTag`).
- **`/admin/san-pham`**: tạo/sửa sản phẩm kèm gắn trực tiếp `Tag gợi ý`.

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
