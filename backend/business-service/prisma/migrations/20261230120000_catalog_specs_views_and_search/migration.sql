-- Bổ sung các bảng còn thiếu trên cả DB mới và DB từng chạy prisma db push.
BEGIN;

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "specs" JSONB;

-- CreateTable
CREATE TABLE IF NOT EXISTS "category_specs" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "label" VARCHAR(120) NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "options" JSONB,
    "default_value" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "category_specs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "product_views" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "view_count" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "search_samples" (
    "id" SERIAL NOT NULL,
    "text" VARCHAR(300) NOT NULL,
    "intent" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_samples_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "category_specs_category_id_sort_order_idx" ON "category_specs"("category_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "category_specs_category_id_key_key" ON "category_specs"("category_id", "key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "product_views_user_id_idx" ON "product_views"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "product_views_user_id_product_id_key" ON "product_views"("user_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "search_samples_text_key" ON "search_samples"("text");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'category_specs'::regclass AND conname = 'category_specs_category_id_fkey'
    ) THEN
        ALTER TABLE "category_specs" ADD CONSTRAINT "category_specs_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'product_views'::regclass AND conname = 'product_views_user_id_fkey'
    ) THEN
        ALTER TABLE "product_views" ADD CONSTRAINT "product_views_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'product_views'::regclass AND conname = 'product_views_product_id_fkey'
    ) THEN
        ALTER TABLE "product_views" ADD CONSTRAINT "product_views_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

COMMIT;
