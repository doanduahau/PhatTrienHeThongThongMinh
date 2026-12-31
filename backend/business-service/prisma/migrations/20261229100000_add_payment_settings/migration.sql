CREATE TABLE "payment_settings" (
    "id" INTEGER NOT NULL,
    "momo_enabled" BOOLEAN NOT NULL,
    "vietqr_enabled" BOOLEAN NOT NULL,
    "vietqr_recipient" JSONB NOT NULL,
    CONSTRAINT "payment_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payment_settings_singleton" CHECK ("id" = 1)
);

ALTER TABLE "orders" ADD COLUMN "vietqr_recipient" JSONB;
