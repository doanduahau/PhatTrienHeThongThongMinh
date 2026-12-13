-- Tìm kiếm dùng trực tiếp thuộc tính sản phẩm; bỏ tầng gắn tag thủ công.
BEGIN;
DROP TABLE IF EXISTS "product_tags";
DROP TABLE IF EXISTS "keyword_tags";
DROP TABLE IF EXISTS "tags";
COMMIT;
