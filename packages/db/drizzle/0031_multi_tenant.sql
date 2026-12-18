-- Multi-tenancy: organizations + organization_id on every tenant table + RLS (FORCE) + per-org uniques + composite FKs.
CREATE TABLE IF NOT EXISTS "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organizations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
INSERT INTO "organizations" ("name", "slug") VALUES ('Default organization', 'default') ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
-- Tenant tables: add column (nullable) -> backfill into Default org -> NOT NULL + DEFAULT -> FK + index -> RLS + policy.
DO $$
DECLARE
	t text;
	default_org uuid := (SELECT id FROM organizations WHERE slug = 'default');
	tenant_tables text[] := ARRAY[
		'application_assets','bom_components','boms','company_settings','customers','email_settings',
		'general_settings','goods_receipt_items','goods_receipts','id_configurations','inventory',
		'product_attachments','product_suppliers','product_types','products','purchase_order_items',
		'purchase_orders','purchase_return_items','purchase_returns','quotation_items','quotations','roles',
		'sales_order_items','sales_orders','specification_template_fields','specification_templates',
		'stock_movements','supplier_documents','suppliers','theme_settings','unit_categories','units',
		'warehouses','webhook_deliveries','webhooks','whatsapp_sessions'];
BEGIN
	FOREACH t IN ARRAY tenant_tables LOOP
		EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS organization_id uuid', t);
		EXECUTE format('UPDATE %I SET organization_id = %L WHERE organization_id IS NULL', t, default_org);
		EXECUTE format('ALTER TABLE %I ALTER COLUMN organization_id SET DEFAULT current_setting(%L)::uuid', t, 'app.org_id');
		EXECUTE format('ALTER TABLE %I ALTER COLUMN organization_id SET NOT NULL', t);
		EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (organization_id) REFERENCES organizations(id)', t, t || '_organization_id_fk');
		EXECUTE format('CREATE INDEX %I ON %I (organization_id)', t || '_organization_id_idx', t);
		EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
		EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
		EXECUTE format('CREATE POLICY tenant_isolation ON %I USING (organization_id = current_setting(%L, true)::uuid) WITH CHECK (organization_id = current_setting(%L, true)::uuid)', t, 'app.org_id', 'app.org_id');
	END LOOP;
	-- users: belongs to one org, no RLS (login looks the user up before a tenant is known), no default.
	ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_id uuid;
	UPDATE users SET organization_id = default_org WHERE organization_id IS NULL;
	ALTER TABLE users ALTER COLUMN organization_id SET NOT NULL;
	ALTER TABLE users ADD CONSTRAINT users_organization_id_fk FOREIGN KEY (organization_id) REFERENCES organizations(id);
	CREATE INDEX users_organization_id_idx ON users (organization_id);
END $$;
--> statement-breakpoint
-- Global uniques -> per-org uniques.
DO $$
DECLARE r record;
BEGIN
	FOR r IN SELECT * FROM (VALUES
		('stock_movements','stock_movements_movement_number_unique','movement_number'),
		('sales_orders','sales_orders_so_number_unique','so_number'),
		('purchase_orders','purchase_orders_po_number_unique','po_number'),
		('goods_receipts','goods_receipts_gr_number_unique','gr_number'),
		('quotations','quotations_quotation_number_unique','quotation_number'),
		('purchase_returns','purchase_returns_return_number_unique','return_number'),
		('id_configurations','id_configurations_module_unique','module'),
		('application_assets','application_assets_key_unique','key'),
		('roles','roles_name_unique','name'),
		('whatsapp_sessions','whatsapp_sessions_instance_name_unique','instance_name'),
		('inventory','inventory_product_id_warehouse_id_unique','product_id, warehouse_id')
	) AS v(tbl, old_name, cols) LOOP
		EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', r.tbl, r.old_name);
		EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I UNIQUE (organization_id, %s)', r.tbl, r.tbl || '_org_' || replace(replace(r.cols, ', ', '_'), ' ', '') || '_unique', r.cols);
	END LOOP;
END $$;
--> statement-breakpoint
-- Parents: UNIQUE (organization_id, id) so children can use composite FKs.
DO $$
DECLARE t text;
BEGIN
	FOREACH t IN ARRAY ARRAY['products','warehouses','customers','suppliers','sales_orders','purchase_orders','goods_receipts','boms'] LOOP
		EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I UNIQUE (organization_id, id)', t, t || '_org_id_unique');
	END LOOP;
END $$;
--> statement-breakpoint
-- Composite FKs: replace single-column FK with (organization_id, col) -> parent(organization_id, id).
DO $$
DECLARE r record;
BEGIN
	FOR r IN SELECT * FROM (VALUES
		('inventory','product_id','inventory_product_id_products_id_fk','products','CASCADE'),
		('inventory','warehouse_id','inventory_warehouse_id_warehouses_id_fk','warehouses',NULL),
		('stock_movements','product_id','stock_movements_product_id_products_id_fk','products','CASCADE'),
		('stock_movements','warehouse_id','stock_movements_warehouse_id_warehouses_id_fk','warehouses',NULL),
		('sales_orders','customer_id','sales_orders_customer_id_customers_id_fk','customers',NULL),
		('sales_orders','warehouse_id','sales_orders_warehouse_id_warehouses_id_fk','warehouses',NULL),
		('sales_order_items','sales_order_id','sales_order_items_sales_order_id_sales_orders_id_fk','sales_orders','CASCADE'),
		('sales_order_items','product_id','sales_order_items_product_id_products_id_fk','products',NULL),
		('purchase_orders','supplier_id','purchase_orders_supplier_id_suppliers_id_fk','suppliers',NULL),
		('purchase_orders','warehouse_id','purchase_orders_warehouse_id_warehouses_id_fk','warehouses',NULL),
		('purchase_order_items','purchase_order_id','purchase_order_items_purchase_order_id_purchase_orders_id_fk','purchase_orders','CASCADE'),
		('purchase_order_items','product_id','purchase_order_items_product_id_products_id_fk','products',NULL),
		('goods_receipts','purchase_order_id','goods_receipts_purchase_order_id_purchase_orders_id_fk','purchase_orders',NULL),
		('goods_receipts','warehouse_id','goods_receipts_warehouse_id_warehouses_id_fk','warehouses',NULL),
		('goods_receipt_items','goods_receipt_id','goods_receipt_items_goods_receipt_id_goods_receipts_id_fk','goods_receipts','CASCADE'),
		('goods_receipt_items','product_id','goods_receipt_items_product_id_products_id_fk','products',NULL),
		('bom_components','bom_id','bom_components_bom_id_boms_id_fk','boms','CASCADE'),
		('bom_components','raw_material_product_id','bom_components_raw_material_product_id_products_id_fk','products',NULL),
		('boms','finished_good_product_id','boms_finished_good_product_id_products_id_fk','products',NULL)
	) AS v(tbl, col, old_name, parent, on_delete) LOOP
		EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', r.tbl, r.old_name);
		EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (organization_id, %I) REFERENCES %I (organization_id, id)%s',
			r.tbl, r.tbl || '_' || r.col || '_org_fk', r.col, r.parent,
			CASE WHEN r.on_delete IS NULL THEN '' ELSE ' ON DELETE ' || r.on_delete END);
	END LOOP;
END $$;
--> statement-breakpoint
-- Runtime role used by the API: cannot bypass RLS.
DO $$
BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wareflow_app') THEN
		CREATE ROLE wareflow_app LOGIN PASSWORD 'wareflow_app_dev' NOSUPERUSER NOBYPASSRLS;
	END IF;
	EXECUTE format('GRANT CONNECT ON DATABASE %I TO wareflow_app', current_database());
END $$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO wareflow_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO wareflow_app;
--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO wareflow_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wareflow_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO wareflow_app;
