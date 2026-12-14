ALTER TABLE "Order"
  ADD COLUMN "idempotencyKey" TEXT,
  ADD COLUMN "shippingName" TEXT,
  ADD COLUMN "shippingPhone" TEXT,
  ADD COLUMN "shippingAddress" TEXT,
  ADD COLUMN "shippingCity" TEXT,
  ADD COLUMN "shippingProvince" TEXT,
  ADD COLUMN "shippingPostalCode" TEXT,
  ADD COLUMN "customerNotes" TEXT,
  ADD COLUMN "deliveryMethod" TEXT;

ALTER TABLE "OrderItem"
  ADD COLUMN "productId" TEXT,
  ADD COLUMN "productName" TEXT;

ALTER TABLE "OrderPayment"
  ADD COLUMN "providerReference" TEXT,
  ADD COLUMN "failureReason" TEXT;

CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");

ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
