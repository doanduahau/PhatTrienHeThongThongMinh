# Agents.md — Hướng dẫn cho AI Agent & Lập trình viên

Tài liệu này mô tả **kiến trúc 3 service** của dự án Gear Shop, cách chạy local, hợp đồng API, luồng đồng bộ/tự động học ML và các quy ước bắt buộc khi chỉnh sửa repo. Đọc kỹ trước khi tạo file mới hoặc sửa logic gợi ý, tìm kiếm và giao diện quản trị.

Cấu trúc repo:

```text
HeThongThongMinh/
├── frontend/                   # Next.js 16 (App Router) + React 19 + Tailwind CSS v4 (:3000 / :3001)
├── backend/
│   ├── business-service/       # Express + Prisma ORM (:5001 hoặc :3000)
│   └── ml-service/             # FastAPI + scikit-learn (:8000, bind localhost)
├── docs/
│   ├── Agents.md               # Kiến trúc tổng thể & quy ước 3 service
│   ├── express-backend.md      # Quy ước backend Express + Prisma
│   └── UI-UX-SKILLS.md         # Quy chuẩn thiết kế UI/UX frontend
├── README.md                   # Tổng quan dự án & hướng dẫn cài đặt nhanh
└── .gitignore
```

---

## 1. Kiến trúc tổng quan

Repo gồm **3 service** chạy song song, dùng chung một cơ sở dữ liệu PostgreSQL:

```text
Trình duyệt (Storefront & Admin)
        │
        ▼
┌───────────────────────────────────────┐
│ Frontend (Next.js App Router)         │
│ :3000 (hoặc :3001 nếu BE dùng :3000)  │
│ - Storefront: app/(shop)/*            │
│ - Admin non-tech: /admin/ml, /day-goi-y
│ - Auth & Proxy: /api/auth/*, /api/proxy/* (httpOnly cookie)
└───────────────────┬───────────────────┘
                    │ HTTP (public + Bearer JWT từ proxy)
                    ▼
┌───────────────────────────────────────┐        ┌──────────────────────────────────────────┐
│ Business Service (Express + Prisma)   │  HTTP  │ ML Service (FastAPI + scikit-learn)      │
│ :5001 (hoặc :3000 mặc định)           │ ─────► │ :8000 (bind 127.0.0.1 / localhost)       │
│                                       │        │                                          │
│ - Auth, sản phẩm, giỏ hàng, đơn hàng  │        │ - Cosine / FP-Growth / Cosine+KMeans     │
│ - Tag, SearchSample, KeywordTag (DB)  │        │ - LinearSVC+Regex / Decision Tree        │
│ - Hydrate dữ liệu & fallback Prisma   │        │ - DB->CSV sync, trainer, AutoLearn       │
│ - Proxy điều khiển /api/admin/ml/*    │        │ - Chỉ đọc PostgreSQL (read-only)         │
└───────────────────┬───────────────────┘        └────────────────────┬─────────────────────┘
                    │                                                 │
                    │ quyền đọc/ghi (Prisma)                          │ quyền SELECT (ml_reader)
                    └──────────────────► PostgreSQL ◄─────────────────┘
```

Nguyên tắc cốt lõi:

1. **Business service là nguồn sự thật nghiệp vụ.** Giá, tồn kho, ảnh, trạng thái đơn, tag sản phẩm (`Tag`/`ProductTag`), câu mẫu tìm kiếm (`SearchSample`) và ánh xạ từ khóa (`KeywordTag`) chỉ service này quản lý và ghi vào PostgreSQL.
2. **ML chỉ trả `product_id` + điểm số.** ML **không** trả giá/tồn kho/ảnh vì model có thể cũ; business service luôn hydrate từ Prisma.
3. **ML là dependency phụ.** ML tắt, timeout hay lỗi thì business service **luôn fallback bằng Prisma** và trả `source: "fallback"`; API nghiệp vụ không được sập.
4. **Tìm kiếm thông minh: ML chỉ parse.** ML trả `intent`, `hard_constraints` và `soft_tags`; business service tự dựng `where` Prisma và kết hợp khớp `KeywordTag` + `ProductTag` trong PostgreSQL.
5. **ML dùng tài khoản DB read-only.** Không INSERT/UPDATE/DELETE trong `backend/ml-service/`. Mọi cấu hình biên tập ML (`featured_rules`, `bundle_samples`, `auto_learn`) lưu ở `data/ml_curation.json`.
6. **Quản trị ML phi kỹ thuật (non-tech).** Giao diện admin chỉ dùng ngôn ngữ vận hành cửa hàng tại `/admin/ml` (**Tự động học**) và `/admin/ml/day-goi-y` (**Dạy gợi ý**); không lộ CSV, upload/download dataset, reload model thủ công, tên thuật toán, `serviceUrl`, raw metrics hay trang xem thử `/admin/ml/xem-thu`.

---

## 2. Bản đồ thư mục

```text
frontend/
  app/
    (shop)/                        # Trang bán hàng (/, /san-pham, /danh-muc/[slug], /san-pham/[id], /gio-hang, /thanh-toan, /dang-nhap, /don-hang, /thong-tin-ca-nhan)
    admin/
      ml/
        page.tsx                   # /admin/ml (Tự động học)
        ml-client.tsx
        day-goi-y/
          page.tsx                 # /admin/ml/day-goi-y (Dạy gợi ý: 4 tab Tag, Mua kèm, Nổi bật, Tìm kiếm)
          ml-curation.tsx
      san-pham/                    # /admin/san-pham (CRUD sản phẩm + gắn Tag gợi ý)
      ...                          # don-hang, khach-hang, nhan-xet, danh-muc, thuong-hieu, van-chuyen
    api/
      auth/{login,register,me,logout}/
      proxy/[...path]/             # Proxy same-origin gắn Bearer JWT từ httpOnly cookie gear_token
  components/
    admin/                         # shell.tsx, gate.tsx, ui.tsx
    ...                            # header, footer, store, product-card, hero...
  lib/
    api.ts                         # Typed API client (catalogApi, api, api.admin.*)
    types.ts                       # Kiểu dữ liệu TypeScript
    format.ts                      # Định dạng tiền tệ, ngày giờ vi-VN
    server-auth.ts                 # Đọc cookie httpOnly & gọi backend phía server
  AGENTS.md                        # Quy ước riêng cho frontend Next.js

backend/
  business-service/                # Business service (Node.js ESM, Express + Prisma)
    prisma/
      schema.prisma                # Nguồn schema CSDL chính (21 model)
      migrations/                  # Lịch sử migration
      seed.js                      # Seed toàn bộ dữ liệu mẫu + gọi seed tags & search
      seed-tags.js                 # Seed idempotent 10 Tag gợi ý & ProductTag
      seed-search.js               # Seed idempotent 250 SearchSample & 27 KeywordTag
    src/
      clients/
        prisma.client.js           # Prisma singleton
        ml.client.js               # HTTP client nội bộ tới ML (timeout ngắn + trả null khi lỗi)
      config/env.js                # Đọc process.env
      controllers/                 # Nhận req → validate → gọi service → trả res
      middlewares/                 # auth.middleware.js, upload.middleware.js (multer)
      routes/                      # admin.ml.route.js, product.route.js, recommendation.route.js, ...
      services/                    # Nghiệp vụ + Prisma (không dùng req/res)
        admin.ml.service.js        # Điều phối /api/admin/ml/*, tags & curation PostgreSQL + ML
        tag.service.js             # CRUD Tag & gán ProductTag
        brand.service.js           # CRUD thương hiệu (bảng brands)
        recommendation.service.js  # Similar / bundles / for-you / featured + fallback Prisma
        smartSearch.service.js     # Parse của ML + KeywordTag/ProductTag → where Prisma
      utils/                       # response.js, AppError.js, money.js, constants.js, date.js, mailer.js
      validators/                  # Zod schema + idCode.js
      app.js                       # Cấu hình Express
    test/                          # admin-ml.test.js, admin-readiness.test.js, product-images.test.js, test.js
    server.js                      # app.listen

  ml-service/                      # ML service (Python, venv, FastAPI)
    src/
      main.py                      # FastAPI entrypoint, lifespan preload model + AutoLearnScheduler
      config.py                    # Settings từ .env + ROOT_DIR/DATA_DIR/MODELS_DIR
      deps.py                      # Xác thực X-Internal-Token cho /admin/*
      schemas.py                   # Pydantic request/response
      model_store.py               # Registry load/reload 5 model .joblib (thread-safe)
      curation.py                  # Store thread-safe cho data/ml_curation.json (auto_learn, featured_rules, bundle_samples)
      data_sync.py                 # Đồng bộ dữ liệu sạch PostgreSQL + curation -> 5 CSV & tính fingerprint
      trainer.py                   # Chạy nền tuần tự scripts/train_*.py (--source csv) + tự reload
      scheduler.py                 # AutoLearnScheduler kiểm tra định kỳ fingerprint & tự động train lại
      routers/
        admin.py                   # /admin/status, /admin/train*, /admin/auto-learn, /admin/curation*
        health.py                  # /health, /ready
        recommend.py               # /recommend/similar, /bundles, /personalized
        ranking.py                 # /ranking/featured
        search.py                  # /search/parse (không chạm DB)
      algorithms/
        knn/                       # Cosine Similarity (sản phẩm tương tự, có dùng cột tags từ DB)
        fp_growth/                 # FP-Growth (thường mua kèm)
        cosine_kmeans/             # Cosine + K-Means (gợi ý cá nhân hóa, đọc cột tags từ DB)
        nb_regex/                  # Calibrated LinearSVC + TF-IDF + Regex (tìm kiếm thông minh)
        decision_tree/             # Decision Tree (sản phẩm nổi bật)
      db/
        config.py                  # Kết nối PostgreSQL read-only
        repository.py              # Truy vấn đọc phục vụ sync/train/ranking
    scripts/
      train_featured.py            # Decision Tree (sản phẩm nổi bật)
      train_cosine.py              # Cosine Similarity (sản phẩm tương tự)
      train_fp_growth.py           # FP-Growth (thường mua kèm)
      train_kmeans.py              # Cosine + K-Means (gợi ý cá nhân hóa)
      train_svm.py                 # LinearSVC + TF-IDF (tìm kiếm thông minh)
      train_utils.py               # Tiện ích CLI & ghi manifest dùng chung
    data/                          # 5 tệp CSV huấn luyện + ml_curation.json
    models/                        # 5 tệp .joblib + .manifest.json
    tests/                         # test_api.py, test_admin_train.py, test_curation_and_sync.py, test_featured.py, test_personalized_preferences.py
```

---

## 3. Chạy local (không Docker hoá service)

Chỉ cần PostgreSQL chạy sẵn (Supabase hoặc PostgreSQL cài trực tiếp).
Business service và Frontend chạy bằng `node_modules`, ML service chạy bằng `venv`.

### 3.1. Business service

```powershell
cd backend/business-service
npm install
Copy-Item .env.example .env      # sửa DATABASE_URL, JWT_SECRET, PORT=5001 (nếu FE dùng :3000)
npx prisma generate
npx prisma migrate deploy
npm run seed                     # tạo dữ liệu mẫu, 10 Tag, 250 SearchSample, 27 KeywordTag & tài khoản demo
npm run dev                      # http://localhost:5001 (hoặc :3000 theo .env)
```

Kiểm tra: `GET http://localhost:5001/api/health`.

> **Cổng**: `frontend/README.md` và `lib/api.ts` mặc định gọi business service ở `http://localhost:5001` để Next.js dev dùng `:3000`. Nếu đặt `PORT=3000` cho business service (như `.env.example`), hãy cập nhật `NEXT_PUBLIC_API_URL=http://localhost:3000` và chạy frontend ở cổng khác (`npm run dev -- -p 3001`).

Tài khoản demo: admin `admin` / `admin123` · khách `khachhang1` / `123456`.

### 3.2. ML service

```powershell
cd backend/ml-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # sửa DATABASE_URL (role read-only) & ML_INTERNAL_TOKEN
.\venv\Scripts\python.exe -m uvicorn src.main:app --host localhost --port 8000 --reload
```

> Service **chỉ bind `localhost`**. Không mở ra Internet; business service gọi nội bộ.

Kiểm tra: `GET http://localhost:8000/health` và `GET http://localhost:8000/ready`.

Nếu chưa có file `.joblib` trong `models/`, train từ 5 file CSV trong `data/` trước:

```powershell
.\venv\Scripts\python.exe scripts\train_featured.py --source csv
.\venv\Scripts\python.exe scripts\train_cosine.py --source csv
.\venv\Scripts\python.exe scripts\train_fp_growth.py --source csv
.\venv\Scripts\python.exe scripts\train_kmeans.py --source csv
.\venv\Scripts\python.exe scripts\train_svm.py --source csv
```

Các model hiện có:

| Khối | Key (`trainer`) | File `.joblib` |
| :--- | :--- | :--- |
| Sản phẩm nổi bật | `featured` | `models/featured_model.joblib` |
| Sản phẩm tương tự | `similar` | `models/similar_model.joblib` |
| Thường mua kèm | `bundles` | `models/rules_model.joblib` |
| Gợi ý cá nhân hóa | `personalized` | `models/personalized_model.joblib` |
| Tìm kiếm thông minh | `search` | `models/intent_model.joblib` |

### 3.3. Frontend

```powershell
cd frontend
npm install
# Tạo .env.local nếu cần đổi URL backend (mặc định fallback http://localhost:5001)
# NEXT_PUBLIC_API_URL=http://localhost:5001
npm run dev                      # http://localhost:3000
```

---

## 4. Biến môi trường

### 4.1. `backend/business-service/.env`

| Biến | Mặc định | Ý nghĩa |
| :--- | :--- | :--- |
| `PORT` | `3000` | Cổng business service (thường đặt `5001` khi frontend chạy `:3000`) |
| `NODE_ENV` | `development` | `test` sẽ tắt morgan |
| `APP_TIME_ZONE` | `Asia/Ho_Chi_Minh` | Múi giờ hiển thị ngày và gom nhóm doanh thu |
| `DATABASE_URL` | — | **Bắt buộc**, tài khoản PostgreSQL có quyền ghi |
| `JWT_SECRET` | `dev-secret` | Phải đổi khi deploy |
| `JWT_EXPIRES_IN` | `7d` | Hạn token |
| `BCRYPT_SALT_ROUNDS` | `10` | Số vòng hash password |
| `ML_SERVICE_URL` | `http://localhost:8000` | Địa chỉ ML service |
| `ML_TIMEOUT_MS` | `1200` | Timeout gọi ML (ngắn để không chậm API storefront) |
| `ML_INTERNAL_TOKEN` | rỗng | Gửi kèm `X-Internal-Token`; phải trùng với `backend/ml-service/.env` |
| `SEED_ADMIN_*` | — | Tài khoản admin do `seed.js` tạo |
| `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` | rỗng | Gửi mail reset/verify; thiếu `SMTP_HOST` → mail in ra console |
| `APP_URL` | `http://localhost:3000` | Frontend nhận link reset/verify |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | rỗng | Upload ảnh; thiếu → `/api/admin/uploads` trả 503 |
| `SUPABASE_STORAGE_BUCKET` | `product-images` | Bucket public chứa ảnh sản phẩm |
| `BANK_NAME/ACCOUNT/HOLDER` | rỗng | Thông tin chuyển khoản cho `/api/payment-info` |

### 4.2. `backend/ml-service/.env`

| Biến | Mặc định | Ý nghĩa |
| :--- | :--- | :--- |
| `ML_HOST` | `localhost` | Chỉ bind loopback |
| `ML_PORT` | `8000` | Cổng ML |
| `ML_INTERNAL_TOKEN` | rỗng | Nếu đặt, `/admin/*` yêu cầu header `X-Internal-Token` |
| `DATABASE_URL` | rỗng | **Tài khoản read-only**; cần để đồng bộ DB→CSV, tính fingerprint và chạy `/ranking/featured` |

Tạo role read-only (ví dụ trên PostgreSQL):

```sql
CREATE ROLE ml_reader LOGIN PASSWORD 'mat_khau_manh';
GRANT CONNECT ON DATABASE gear_shop TO ml_reader;
GRANT USAGE ON SCHEMA public TO ml_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO ml_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ml_reader;
```

### 4.3. `frontend/.env.local`

| Biến | Mặc định | Ý nghĩa |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:5001` | Địa chỉ business service (dùng cho cả server components, proxy routes và client reads) |

> **Tuyệt đối không commit `.env` hoặc `.env.local`.** Chỉ commit `.env.example`.

---

## 5. Hợp đồng API & Dữ liệu

### 5.1. Bảng PostgreSQL phục vụ gợi ý & tìm kiếm

Ngoài các bảng nghiệp vụ cốt lõi (`users`, `products`, `categories`, `brands`, `orders`, `order_items`, `ratings`, `reviews`, `product_views`, `shipping_methods`, 5 bảng chi tiết), schema Prisma (`21` model) bổ sung 4 bảng cho hệ thống gợi ý & tìm kiếm:

| Model (Bảng) | Cột chính | Mục đích | Dữ liệu seed mặc định |
| :--- | :--- | :--- | :--- |
| `Tag` (`tags`) | `id` (Int), `name`, `slug` (unique), `created_at` | Nhãn sở thích/công năng sản phẩm do admin quản lý | `10` tag (`seed-tags.js`) |
| `ProductTag` (`product_tags`) | `(product_id, tag_id)` (composite PK) | Quan hệ N-N giữa sản phẩm và tag (cascade delete) | Gắn vào sản phẩm đang bán |
| `SearchSample` (`search_samples`) | `id` (Int), `text` (unique), `intent`, `created_at` | Câu mẫu huấn luyện phân loại intent (`tim_kiem_san_pham` \| `ngoai_pham_vi`) | `250` câu (`seed-search.js`) |
| `KeywordTag` (`keyword_tags`) | `id` (Int), `keyword`, `tag_slug`, unique `(keyword, tag_slug)` | Ánh xạ từ khóa tìm kiếm sang `Tag.slug` để khớp `ProductTag` trong smart search | `27` ánh xạ (`seed-search.js`) |

### 5.2. Business service (client & frontend gọi)

Response luôn theo envelope:

```json
{ "status": "200", "message": "Thành công!", "data": {} }
```

Dữ liệu sản phẩm dùng thương hiệu chuẩn hoá (`products.brand_id` → `brands`, body tạo/sửa dùng `brandId`) và có thể gắn danh sách tag (`tagIds?: number[]` khi POST/PUT; response trả `tags: [{ id, name, slug }]`).

Bộ lọc theo danh mục ở `GET /api/products?slug=` và `GET /api/brands?slug=` nhận một hoặc nhiều slug cách nhau bởi dấu phẩy (`slug=chuot,ban-phim`).

Đánh giá & Review:
- `GET/POST/DELETE /api/products/:id/rating` — chấm sao 1–5 (không cần mua hàng), khoá dòng product (`FOR UPDATE`) trong transaction để cập nhật cache `Product.rating` và `ratingCount`.
- `GET/POST/DELETE /api/products/:id/reviews` — chỉ người đã mua (đơn không huỷ); `DELETE /api/products/:id/reviews/:reviewId` cho admin moderation.

Các endpoint storefront gợi ý & tìm kiếm thông minh:

| Method | Path | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| GET | `/api/products/search/smart?q&page&limit` | — | Tìm kiếm thông minh (ML parse + khớp `KeywordTag`/`ProductTag` & Prisma) |
| GET | `/api/products/:id/similar?limit` | — | Sản phẩm tương tự |
| GET | `/api/products/:id/bundles?limit` | — | Sản phẩm thường mua kèm theo sản phẩm |
| GET | `/api/cart/suggestions?limit` | Đăng nhập | Gợi ý mua kèm theo giỏ hàng |
| GET | `/api/recommendations/featured?categoryId&limit` | — | Sản phẩm nổi bật |
| GET | `/api/recommendations/for-you?limit&slug` | Đăng nhập | Gợi ý cá nhân hóa (hỗ trợ lọc theo nhiều `slug` danh mục) |
| GET | `/api/recommendations/ml-status` | Admin | Health + URL của ML |

Các endpoint quản trị ML, tự động học & dạy gợi ý (`/api/admin/ml/*`, yêu cầu Bearer JWT admin):

| Method | Path | Mô tả |
| :--- | :--- | :--- |
| GET | `/api/admin/ml/status` | Trạng thái tổng quan `{ online, lastTrainedAt, autoLearn, training }` (ML tắt vẫn trả 200 với `online: false`) |
| POST | `/api/admin/ml/train` | Kích hoạt huấn luyện nền (`{ key?: "featured" \| "similar" \| "bundles" \| "personalized" \| "search" \| null }`; 409 nếu đang chạy) |
| GET | `/api/admin/ml/train/status` | Theo dõi tiến trình huấn luyện nền & trạng thái từng tính năng |
| GET / PATCH | `/api/admin/ml/auto-learn` | Đọc / cập nhật cấu hình tự động học (`enabled`, `interval_hours` 1..168) |
| GET | `/api/admin/ml/curation` | Tổng hợp `featured_rules` & `bundle_samples` (ML service) + `search_samples` & `keyword_tags` (PostgreSQL) |
| PATCH | `/api/admin/ml/curation/featured-rules` | Cập nhật điều kiện & ghim/ẩn sản phẩm nổi bật (`min_rating?`, `min_sold_count?`, `overrides?`) |
| POST / DELETE | `/api/admin/ml/curation/bundle-samples[/:id]` | Thêm / xóa nhóm sản phẩm thường mua kèm mẫu |
| POST / DELETE | `/api/admin/ml/curation/search-samples[/:id]` | Thêm / xóa câu tìm kiếm mẫu trong PostgreSQL (`SearchSample`) |
| POST / DELETE | `/api/admin/ml/curation/keyword-tags[/:id]` | Thêm / xóa ánh xạ từ khóa → `tag_slug` trong PostgreSQL (`KeywordTag`) |
| GET / POST / DELETE | `/api/admin/ml/tags[/:id]` | Liệt kê / tạo / xóa tag sản phẩm (`Tag`) |
| PUT | `/api/admin/ml/tags/:id/products` | Gán danh sách `{ productIds: number[] }` cho một tag (`ProductTag`) |

Dạng `data` của các endpoint gợi ý:

```json
{
  "source": "ml",
  "reason": "cold_start",
  "model": "cosine_similarity",
  "items": [ { "id": 8, "name": "...", "price": 1990000, "score": 0.6791 } ]
}
```

### 5.3. ML service (business service gọi nội bộ)

| Method | Path | Body / Query | Trả về |
| :--- | :--- | :--- | :--- |
| GET | `/health` | — | `{ status, service, version }` |
| GET | `/ready` | — | `{ status, missing_models }` |
| POST | `/recommend/similar` | `{ product_id, top_n, same_category_only? }` | `{ model, version, items: [{ product_id, score }] }` |
| POST | `/recommend/bundles` | `{ product_ids[], top_n }` | `{ model, version, items: [{ product_id, score, confidence, lift, support }] }` |
| POST | `/recommend/personalized` | `{ user_id, top_n, category_slugs? }` | `{ model, version, cold_start, items }` |
| POST | `/search/parse` | `{ query }` | `intent`, `confidence`, `is_search`, `should_query_db`, `hard_constraints`, `soft_tags` |
| GET | `/ranking/featured` | `?category_id&limit` | `{ model, items: [{ product_id, rank, score }] }` |
| GET | `/admin/status` | Header `X-Internal-Token` | `{ online, last_trained_at, auto_learn, training }` |
| POST | `/admin/train` | Header `X-Internal-Token`, `{ key? }` | `202` `{ running, ... }` (409 nếu đang chạy) |
| GET | `/admin/train/status` | Header `X-Internal-Token` | Tiến trình huấn luyện hiện tại |
| GET / PATCH | `/admin/auto-learn` | Header `X-Internal-Token` | Đọc / cập nhật `auto_learn` |
| GET / PATCH | `/admin/curation` | Header `X-Internal-Token` | Đọc / cập nhật `featured_rules` & `bundle_samples` |
| PATCH | `/admin/curation/featured-rules` | Header `X-Internal-Token` | Cập nhật `featured_rules` |
| POST / DELETE | `/admin/curation/bundle-samples[/:sample_id]` | Header `X-Internal-Token` | Thêm / xóa mẫu mua kèm |

> Lưu ý: Không có endpoint `/models`, `/admin/reload` hay `/admin/datasets*`; model được tự động reload bởi `src/trainer.py` ngay sau khi train thành công.

### 5.4. Frontend (`frontend/`)

- **Auth & Proxy nội bộ (`app/api/`)**:
  - `/api/auth/{login,register,me,logout}`: quản lý phiên đăng nhập bằng cookie httpOnly `gear_token`.
  - `/api/proxy/[...path]`: proxy các request cần đăng nhập tới business service, tự đính kèm Bearer JWT từ cookie httpOnly (client không đọc JWT trực tiếp).
- **Storefront (`app/(shop)/`)**: `/`, `/san-pham`, `/danh-muc/[slug]`, `/san-pham/[id]`, `/gio-hang`, `/thanh-toan`, `/dang-nhap`, `/don-hang`, `/thong-tin-ca-nhan`.
- **Quản trị (`app/admin/`)**: được bảo vệ bởi `AdminGate` + khung `components/admin/shell.tsx`:
  - `/admin` (Tổng quan), `/admin/don-hang`, `/admin/san-pham` (modal CRUD hỗ trợ gắn `tagIds`), `/admin/khach-hang`, `/admin/nhan-xet`, `/admin/danh-muc`, `/admin/thuong-hieu`, `/admin/van-chuyen`.
  - `/admin/ml` (**Tự động học**): hiển thị trạng thái hệ thống gợi ý, công tắc bật/tắt tự động học định kỳ (6h / 12h / 24h), nút **Cập nhật gợi ý ngay** với thanh tiến độ polling 2.5s.
  - `/admin/ml/day-goi-y` (**Dạy gợi ý**): 4 tab **Tag** (tạo/xóa tag, tự lưu ngay khi tick sản phẩm), **Mua kèm** (nhóm sản phẩm mua chung), **Nổi bật** (ngưỡng sao/lượt bán + ghim/ẩn sản phẩm), **Tìm kiếm** (câu tìm kiếm mẫu & liên kết `Từ khóa → Tag`).
  - Các đường dẫn kỹ thuật/xem thử cũ (`/admin/ml/xem-thu`, `/api/proxy/admin/ml/datasets`) đã bị xóa hoàn toàn và **không** được tạo lại.

---

## 6. Chiến lược fallback (bắt buộc giữ)

| Khối | Khi ML lỗi / timeout / cold-start | Business service làm gì |
| :--- | :--- | :--- |
| Sản phẩm tương tự | ML trả rỗng hoặc lỗi | Cùng danh mục hoặc cùng hãng, sort `rating desc` |
| Thường mua kèm | Giỏ rỗng / không có luật / ML lỗi | Sản phẩm nổi bật; nếu có sản phẩm đầu vào thì ưu tiên cùng danh mục |
| Gợi ý cho bạn | `cold_start` hoặc ML lỗi | Bảng xếp hạng featured (`rating desc`) trong danh mục tương ứng |
| Sản phẩm nổi bật | ML 503 (thiếu DB/model) | `rating desc`, `id asc` |
| Tìm kiếm thông minh | ML lỗi | Tìm `name`/`brand.name` chứa nguyên câu query (vẫn kết hợp khớp tag nếu có) |

`ml.client.js` đảm bảo **không ném lỗi** ở các hàm gợi ý/tìm kiếm: mọi thất bại trả `null`. Riêng luồng `/api/admin/ml/*` dùng `mlClient.adminRequest(...)` và ánh xạ lỗi kết nối/auth thành 503 thân thiện (trừ `GET /api/admin/ml/status` trả 200 với `online: false`).

---

## 7. Tìm kiếm thông minh — luồng chuẩn

```text
Client GET /api/products/search/smart?q=...
  → recommendation.controller.smartSearch (validate Zod)
  → smartSearch.service
      → mlClient.parseSearch(q)
          → POST /search/parse  (LinearSVC + TF-IDF intent + Regex hard constraints + soft tags)
      → tra cứu KeywordTag trong PostgreSQL (tìm tag_slug khớp từ khóa trong q)
      → buildSmartSearchWhere(hardConstraints, softTags, rawQuery, dbTagSlugs)
      → prisma.product.findMany + count (transaction)
  → trả items + analysis + pagination
```

Quy tắc khi mở rộng:
- Thêm ràng buộc cứng mới: sửa `nb_regex/hard_rules.py` (ML) **và** `smartSearch.service.js` (map sang Prisma).
- Thêm soft tag mới: khai báo trong `nb_regex/constants.py` + `tag_extractor.py`, và/hoặc thêm vào `SOFT_TAG_FILTERS` ở business service; đồng thời có thể gán qua `Tag` + `ProductTag` + `KeywordTag` ngay trong PostgreSQL.
- **Không** để business service tự đoán lại intent; tin kết quả `should_query_db` của ML.
- **Không** để ML truy vấn DB trong `/search/parse`.

---

## 8. Đồng bộ DB → CSV, Huấn luyện & Tự động học

Kiến trúc huấn luyện sử dụng **Single CSV Source of Truth**:

```text
PostgreSQL (dữ liệu sạch) + data/ml_curation.json
        │
        ▼  src/data_sync.py :: sync_db_to_csv()
5 tệp CSV trong backend/ml-service/data/
        │
        ▼  src/trainer.py :: scripts/train_*.py --source csv
5 tệp .joblib + .manifest.json trong models/
        │
        ▼  store.reload(key) tự động ngay sau mỗi script thành công
```

Chi tiết 5 tệp CSV đồng bộ từ PostgreSQL (`src/data_sync.py`):
1. `knn(SanPhamTuongTu).csv`: sản phẩm đang bán (`is_active = true`) kèm cột `tags` nối từ `tags`/`product_tags`.
2. `fp_growth(ThuongMuaKem).csv`: đơn hàng chưa hủy (`order_items`) gộp thêm `bundle_samples` từ `data/ml_curation.json`.
3. `cosine_kmeans(GoiYChoBan).csv`: lịch sử tương tác (`product_views`) của sản phẩm đang bán (`cosine_kmeans` đọc cột `tags` trực tiếp từ sản phẩm đã đồng bộ, không hard-code tag).
4. `nb_regex(TimKiemThongMinh).csv`: câu mẫu từ bảng `search_samples` trong PostgreSQL (giữ CSV hiện có nếu bảng trống).
5. `featured(SanPhamNoiBat).csv`: thống kê rating/lượt bán áp dụng `featured_rules` (`min_rating`, `min_sold_count`, `overrides`); giữ nguyên CSV 2 nhãn hiện có nếu DB chưa đủ cả 2 nhãn `0` và `1`.

Tự động học định kỳ (`src/scheduler.py`):
- `AutoLearnScheduler` khởi động trong `lifespan` của `src/main.py`.
- Định kỳ kiểm tra `auto_learn.enabled`, `interval_hours`, và `compute_data_fingerprint()` (thống kê DB + nội dung `ml_curation.json`).
- Khi đã đủ chu kỳ và fingerprint thay đổi (và chưa có job nào đang chạy), scheduler tự động kích hoạt `trainer.start()`.

Thêm model mới:
1. Tạo class + `save/load` trong `src/algorithms/<thuat_toan>/`.
2. Thêm `ModelSpec` vào `src/model_store.py`, trỏ path vào `models/`.
3. Thêm schema/response vào `src/schemas.py`, router tương ứng trong `src/routers/` và đăng ký vào `src/main.py`.
4. Tạo script `scripts/train_<ten>.py` (hỗ trợ `--source csv`) gọi `write_manifest` trong `scripts/train_utils.py`, và đăng ký `TrainTarget` trong `src/trainer.py`.
5. Cập nhật `src/data_sync.py` (nếu cần đồng bộ CSV mới) và thêm test trong `backend/ml-service/tests/`.

---

## 9. Kiểm thử

### ML service (`backend/ml-service`)

```powershell
.\venv\Scripts\python.exe -m pytest -q
```

Bộ test gồm 5 file (`test_api.py`, `test_admin_train.py`, `test_curation_and_sync.py`, `test_featured.py`, `test_personalized_preferences.py`) bao phủ endpoint gợi ý/ranking/search, admin train & auto-learn, đồng bộ DB→CSV, curation và personalization theo tags.

### Business service (`backend/business-service`)

```powershell
node --test test/admin-ml.test.js
npm run test:admin
npm run test:images
```

Các test dùng Node test runner với mock trong bộ nhớ / HTTP giả lập, không ghi DB thật hay upload ra ngoài.

> **Cảnh báo:** không chạy bất kỳ script reset/seed phá dữ liệu nào trên `DATABASE_URL` production; tạo DB dev/test riêng khi cần.

### Frontend (`frontend`)

```powershell
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
```

---

## 10. Quy ước code

### Frontend (`frontend/AGENTS.md` & `docs/UI-UX-SKILLS.md`)
- Chỉ dùng design tokens trong `app/globals.css` (`bg-accent`, `text-muted`, `border-line`, `rounded-card`, ...), không hard-code màu hex tự do.
- Không đọc JWT trong client component; mọi request cần auth đi qua `authRequest()` -> `/api/proxy/[...path]`.
- Tránh gọi `setState` đồng bộ trong `useEffect` (`react-hooks/set-state-in-effect`); dùng `queueMicrotask(() => void ...)` khi fetch khởi tạo.
- Luôn chạy `npx next typegen`, `npx tsc --noEmit`, `npx eslint` sau khi thêm/xóa route hoặc sửa file.
- Giữ giao diện `/admin/ml` và `/admin/ml/day-goi-y` hoàn toàn phi kỹ thuật.

### Business service (`docs/express-backend.md`)
- **Route** chỉ khai báo path → controller. **Controller** validate (Zod) rồi gọi service. **Service** chứa nghiệp vụ + Prisma, **không** nhận `req`/`res`.
- Dùng `sendSuccess`, `sendError`, `sendAppError`; ném `AppError`/`notFound`/`badRequest` từ service.
- Mọi input mới phải có Zod schema trong `src/validators/` và được gọi qua `validateInput`; validator mã dùng `idCode()`.
- Route tĩnh như `/search/smart` phải đặt **trước** route có tham số `/:id`.
- Tiền/Decimal trả về dạng `number` (`serializeDecimals`).
- Không gọi `mlClient` từ controller; chỉ gọi trong service.

### ML service
- Python 3.11+, type hint, `from __future__ import annotations`.
- Router mỏng: validate bằng Pydantic, gọi `store.get(key)` / `curation_store` / `trainer`, map sang schema trả về.
- Không đọc `.joblib` theo từng request; luôn qua `store.get(key)`.
- Không ghi DB (`db/config.py` mặc định `commit=False`).
- Không import `src.*` từ trong các package thuật toán (`src/algorithms/*`) để giữ chúng độc lập, testable.
- Chạy service từ thư mục `backend/ml-service`: `.\venv\Scripts\python.exe -m uvicorn src.main:app --host localhost --port 8000`.

---

## 11. Troubleshooting nhanh

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
| :--- | :--- | :--- |
| Business service trả `source: "fallback"` liên tục | ML chưa chạy hoặc sai `ML_SERVICE_URL` | Kiểm tra `:8000/health` và `.env` |
| `/admin/ml/status` báo `online: false` hoặc thao tác trả 503 | ML tắt hoặc lệch `ML_INTERNAL_TOKEN` giữa 2 `.env` | Kiểm tra ML đang chạy và `ML_INTERNAL_TOKEN` khớp nhau |
| `/ranking/featured` trả 503 | ML thiếu `DATABASE_URL` | Cấu hình `DATABASE_URL` read-only trong `backend/ml-service/.env` |
| Model không load | Thiếu `.joblib` hoặc lệch version scikit-learn | Chạy `scripts/train_*.py --source csv` hoặc bấm **Cập nhật gợi ý ngay** ở `/admin/ml`, kiểm tra `/ready` |
| `tsc --noEmit` lỗi route cũ sau khi xóa trang | `.next/types` còn cache route cũ | Chạy `npx next typegen` (xóa `.next/types` nếu cần rồi chạy lại) |
| Tiếng Việt lỗi khi gọi PowerShell | Encoding terminal | Dùng `Invoke-RestMethod` với URL encode hoặc dùng Postman |

---

## 12. Checklist trước khi commit

- [ ] Không có `.env`, `.env.local`, token, password, connection string thật trong diff.
- [ ] `node --check` các file business service đã sửa; chạy `node --test test/admin-ml.test.js`, `npm run test:admin`, `npm run test:images`.
- [ ] `pytest -q` trong `backend/ml-service` pass.
- [ ] `npx next typegen`, `npx tsc --noEmit`, `npm run lint` trong `frontend` pass.
- [ ] Endpoint/route/quy ước mới đã cập nhật đồng bộ ở `README.md`, `docs/Agents.md` và README của từng service.
- [ ] ML vẫn chỉ trả `product_id` + score; fallback vẫn hoạt động khi tắt ML; UI admin ML giữ nguyên phạm vi phi kỹ thuật.
