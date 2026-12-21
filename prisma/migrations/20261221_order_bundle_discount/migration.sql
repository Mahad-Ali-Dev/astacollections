-- "Bundle & Save" savings on an order, kept apart from the coupon discount.
ALTER TABLE "Order" ADD COLUMN "bundleDiscount" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "bundleNames" TEXT;
