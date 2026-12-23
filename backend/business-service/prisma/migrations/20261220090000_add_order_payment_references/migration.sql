ALTER TABLE "orders"
    ADD COLUMN "payment_reference" VARCHAR(100),
    ADD COLUMN "momo_request_id" UUID;

CREATE UNIQUE INDEX "orders_momo_request_id_key" ON "orders"("momo_request_id");
CREATE UNIQUE INDEX "orders_payment_method_payment_reference_key" ON "orders"("payment_method", "payment_reference");
