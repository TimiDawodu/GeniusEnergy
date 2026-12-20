ALTER TABLE shop_orders ADD COLUMN bachs_checkout_id TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX shop_orders_bachs_checkout ON shop_orders(bachs_checkout_id);
--> statement-breakpoint
ALTER TABLE shop_orders ADD COLUMN bachs_return_origin TEXT;
