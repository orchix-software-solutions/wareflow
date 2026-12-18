-- Sales order delivery: track shipped qty per line, and forbid negative stock.
ALTER TABLE "sales_order_items" ADD COLUMN IF NOT EXISTS "quantity_delivered" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_quantity_non_negative" CHECK ("inventory"."quantity" >= 0);
