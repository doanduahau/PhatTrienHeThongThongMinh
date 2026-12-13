# Hệ Thống Thông Minh Phụ Kiện Máy Tính (AI & Recommender System)

ML service dùng FastAPI, chỉ đọc PostgreSQL và **chỉ trả `product_id` + điểm số**; business service chịu trách nhiệm hydrate giá/tồn kho/ảnh. Service chạy trực tiếp bằng `venv`, không dùng Docker.

> Hướng dẫn tổng thể 2 service: [`../../docs/Agents.md`](../../docs/Agents.md).

---

## 1. Cấu trúc thư mục

```text
backend/ml-service/
├── src/
│   ├── main.py                   # FastAPI app, lifespan preload model + auto-learn scheduler
│   ├── config.py                 # Settings từ .env + ROOT_DIR/DATA_DIR/MODELS_DIR
│   ├── deps.py                   # Xác thực X-Internal-Token cho /admin/*
│   ├── schemas.py                # Pydantic request/response
│   ├── model_store.py            # Registry load/auto-reload model .joblib (thread-safe)
│   ├── curation.py               # Store thread-safe cho data/ml_curation.json (auto_learn, featured_rules, bundle_samples)
│   ├── data_sync.py              # Đồng bộ dữ liệu sạch PostgreSQL (products, orders, views, search_samples) + curation -> 5 file CSV
│   ├── trainer.py                # Huấn luyện nền tuần tự (--source csv) + tự động reload model
│   ├── scheduler.py              # AutoLearnScheduler (lifespan) định kỳ kiểm tra fingerprint & tự train lại
│   ├── routers/
│   │   ├── admin.py              # /admin/status, /admin/train*, /admin/auto-learn, /admin/curation/*
│   │   ├── health.py             # /health, /ready
│   │   ├── recommend.py          # /recommend/similar, /bundles, /personalized
│   │   ├── ranking.py            # /ranking/featured
│   │   └── search.py             # /search/parse
│   ├── algorithms/
│   │   ├── knn/                  # Cosine Similarity (sản phẩm tương tự, dùng thông số sản phẩm)
│   │   ├── fp_growth/            # FP-Growth (thường mua kèm)
│   │   ├── cosine_kmeans/        # Cosine + K-Means (gợi ý cá nhân hóa, dùng thông số sản phẩm)
│   │   ├── nb_regex/             # LinearSVC + Regex (phân loại intent & ràng buộc tìm kiếm)
│   │   └── decision_tree/        # Decision Tree (sản phẩm nổi bật)
│   └── db/
│       ├── config.py             # Kết nối PostgreSQL read-only
│       └── repository.py         # Truy vấn đọc dữ liệu cho sync/train/ranking
├── scripts/
│   ├── train_featured.py         # Huấn luyện Decision Tree (sản phẩm nổi bật)
│   ├── train_cosine.py           # Huấn luyện Cosine Similarity (sản phẩm tương tự)
│   ├── train_fp_growth.py        # Huấn luyện FP-Growth (thường mua kèm)
│   ├── train_kmeans.py           # Huấn luyện Cosine + K-Means (gợi ý cá nhân hóa)
│   ├── train_svm.py              # Huấn luyện LinearSVC + TF-IDF (tìm kiếm thông minh)
│   └── train_utils.py            # Tiện ích CLI & ghi manifest dùng chung
├── data/                         # 5 tệp CSV huấn luyện + ml_curation.json
├── models/                       # 5 tệp .joblib + .manifest.json
├── tests/                        # Bộ kiểm thử pytest
├── .env.example                  # Mẫu biến môi trường (.env không commit)
├── pytest.ini
└── requirements.txt
```

---

## 2. Cài đặt & Chạy service

```powershell
cd backend/ml-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Sao chép `.env.example` thành `.env`, cấu hình `ML_INTERNAL_TOKEN` và `DATABASE_URL` (role read-only), sau đó chạy:

```powershell
.\venv\Scripts\python.exe -m uvicorn src.main:app --host localhost --port 8000 --reload
```

---

## 3. Endpoint HTTP

| Method | Path | Mô tả |
| :--- | :--- | :--- |
| GET | `/health` | Liveness |
| GET | `/ready` | Readiness + danh sách model thiếu |
| POST | `/recommend/similar` | Sản phẩm tương tự (`{ product_id, top_n, same_category_only? }`) |
| POST | `/recommend/bundles` | Thường mua kèm (`{ product_ids[], top_n }`) |
| POST | `/recommend/personalized` | Cá nhân hóa (`{ user_id, top_n, category_slugs? }`) |
| POST | `/search/parse` | Phân tích câu tìm kiếm (intent + bộ lọc thuộc tính DB) |
| GET | `/ranking/featured` | Sản phẩm nổi bật (`?category_id&limit`) |
| GET | `/admin/status` | Trạng thái tổng quan (`online`, `last_trained_at`, `auto_learn`, `training`) |
| POST | `/admin/train` | Khởi chạy huấn luyện nền (tùy chọn `key`) + tự động reload |
| GET | `/admin/train/status` | Theo dõi tiến trình huấn luyện nền |
| GET / PATCH | `/admin/auto-learn` | Đọc / cập nhật cấu hình tự động học định kỳ |
| GET / PATCH | `/admin/curation` | Đọc / cập nhật `featured_rules` và `bundle_samples` (`data/ml_curation.json`) |
| PATCH | `/admin/curation/featured-rules` | Cập nhật ngưỡng & danh sách ghi đè sản phẩm nổi bật |
| POST / DELETE | `/admin/curation/bundle-samples` | Thêm / xóa mẫu sản phẩm thường mua kèm |

> Lưu ý: `SearchSample` được lưu và quản lý trực tiếp trong PostgreSQL bởi `backend/business-service`. Tất cả endpoint `/admin/*` yêu cầu header `X-Internal-Token` khi `ML_INTERNAL_TOKEN` được cấu hình.

---

## 4. Pipeline đồng bộ, huấn luyện & Tự động học (Single CSV Source of Truth)

1. **Đồng bộ DB -> CSV (`src/data_sync.py`)**: `sync_db_to_csv()` xuất dữ liệu sạch từ PostgreSQL khi `DATABASE_URL` được cấu hình:
   - `data/products/<DanhMuc>.csv`: thư mục chứa 9 tệp CSV sản phẩm đang bán (`is_active = true`) dùng chung cho cả Cosine Similarity (sản phẩm tương tự) và Cosine + K-Means (gợi ý cá nhân hóa), tách theo `category_slug` (`Chuot`, `BanPhim`, `TaiNghe`, `Soundcard`, `LotChuot`, `Ghe`, `ArmManHinh`, `Ban`, `PhuKienCongThaiHoc`), giữ đầy đủ thuộc tính danh mục (không gồm `category_slug`) và tự động loại bỏ các cột rỗng hoàn toàn theo từng danh mục.
   - `FPGrowth_ThuongMuaKem.csv`: đơn hàng chưa hủy + gộp `bundle_samples` từ `data/ml_curation.json`.
   - `data/CosineKMeans_GoiYChoBan.csv`: lịch sử tương tác `product_views` của sản phẩm đang bán cho K-Means cá nhân hóa.
   - `NaiveBayesRegex_TimKiemThongMinh.csv`: câu mẫu từ bảng `search_samples` trong PostgreSQL (fallback CSV hiện có nếu bảng trống).
   - `DecisionTree_SanPhamNoiBat.csv`: thống kê rating/sức mua áp dụng `featured_rules` (`min_rating`, `min_sold_count`, `overrides`); giữ nguyên CSV 2 nhãn hiện có nếu DB chưa đủ cả 2 nhãn `0` và `1`.
2. **Huấn luyện 100% từ CSV & Tự động reload (`src/trainer.py`)**: Chạy tuần tự 5 script `scripts/train_*.py --source csv` trong luồng nền qua subprocess và tự động gọi `store.reload(key)` sau mỗi model thành công.
3. **Lập lịch tự động học (`src/scheduler.py`)**: `AutoLearnScheduler` khởi chạy trong `lifespan` của `src/main.py`, định kỳ kiểm tra `auto_learn.enabled`, `interval_hours`, và `compute_data_fingerprint()` (thống kê DB + nội dung `ml_curation.json`); khi đủ chu kỳ và dữ liệu thay đổi, tự động kích hoạt `trainer.start()`.

---

## 5. Kiểm thử

```powershell
cd backend/ml-service
.\venv\Scripts\python.exe -m pytest -v
```


Tìm kiếm dùng SVM để phân loại ý định và rules để trích xuất giá, danh mục,
thương hiệu, kết nối, trọng lượng, polling rate, layout, kiểu switch, rapid
trigger, hotswap, macOS, dáng chuột, loại tai nghe, micro và ANC. Backend ánh
xạ trực tiếp các giá trị này sang thuộc tính PostgreSQL, không dùng tags.
Ví dụ `chuột chống ồn dưới 1 triệu` trả `silent: true`, `max_price: 1000000`
và danh mục chuột; backend tìm `switchType` chứa `silent`. `Bàn phím layout
87%` hoặc `87 phím` được chuẩn hóa thành `layout: "TKL"`. Các mục đích như
MOBA/FPS không tự suy diễn thành thông số kỹ thuật.
