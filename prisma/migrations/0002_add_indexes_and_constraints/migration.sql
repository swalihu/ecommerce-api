-- Reversible migration: adds justified query indexes and domain integrity
-- constraints. Reverse operations are documented below (each CREATE INDEX has a
-- matching DROP INDEX; each ADD CONSTRAINT has a matching DROP CONSTRAINT).

-- ============================================================================
-- Up
-- ============================================================================

-- Query indexes (justified: support lookups used by the repository layer)
CREATE INDEX IF NOT EXISTS "IX_products_category_id" ON "products"("category_id");
CREATE INDEX IF NOT EXISTS "IX_orders_user_id" ON "orders"("user_id");
CREATE INDEX IF NOT EXISTS "IX_orders_status" ON "orders"("status");
CREATE INDEX IF NOT EXISTS "IX_order_items_order_id" ON "order_items"("order_id");
CREATE INDEX IF NOT EXISTS "IX_order_items_product_id" ON "order_items"("product_id");

-- Integrity constraints (domain rules)
ALTER TABLE "products" ADD CONSTRAINT "products_price_nonnegative" CHECK (price >= 0);
ALTER TABLE "products" ADD CONSTRAINT "products_stock_quantity_nonnegative" CHECK (stock_quantity >= 0);
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_quantity_positive" CHECK (quantity >= 1);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_quantity_positive" CHECK (quantity >= 1);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_unit_price_nonnegative" CHECK (unit_price >= 0);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_line_total_nonnegative" CHECK (line_total >= 0);
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_nonnegative" CHECK (total >= 0);

-- ============================================================================
-- Down (reverse operations)
-- ============================================================================
-- ALTER TABLE "orders" DROP CONSTRAINT "orders_total_nonnegative";
-- ALTER TABLE "order_items" DROP CONSTRAINT "order_items_line_total_nonnegative";
-- ALTER TABLE "order_items" DROP CONSTRAINT "order_items_unit_price_nonnegative";
-- ALTER TABLE "order_items" DROP CONSTRAINT "order_items_quantity_positive";
-- ALTER TABLE "cart_items" DROP CONSTRAINT "cart_items_quantity_positive";
-- ALTER TABLE "products" DROP CONSTRAINT "products_stock_quantity_nonnegative";
-- ALTER TABLE "products" DROP CONSTRAINT "products_price_nonnegative";
-- DROP INDEX IF EXISTS "IX_order_items_product_id";
-- DROP INDEX IF EXISTS "IX_order_items_order_id";
-- DROP INDEX IF EXISTS "IX_orders_status";
-- DROP INDEX IF EXISTS "IX_orders_user_id";
-- DROP INDEX IF EXISTS "IX_products_category_id";
