-- Item modules (Raw Materials, Semi-Finished, Finished, Consumables) on products,
-- plus per-product planning conversion factors and the spec template used.
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "item_category" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "specification_template_id" uuid;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "purchase_conversion_factor" numeric(18, 6) DEFAULT '1' NOT NULL;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sales_conversion_factor" numeric(18, 6) DEFAULT '1' NOT NULL;

DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_specification_template_id_specification_templates_id_fk"
    FOREIGN KEY ("specification_template_id") REFERENCES "specification_templates"("id")
    ON DELETE no action ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Tag a spec template to an item module (null = applies to any module).
ALTER TABLE "specification_templates" ADD COLUMN IF NOT EXISTS "item_category" text;
