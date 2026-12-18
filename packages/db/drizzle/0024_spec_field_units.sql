ALTER TABLE "specification_template_fields" ADD COLUMN IF NOT EXISTS "unit_category_id" uuid;--> statement-breakpoint
ALTER TABLE "specification_template_fields" ADD COLUMN IF NOT EXISTS "default_unit_id" uuid;--> statement-breakpoint
ALTER TABLE "specification_template_fields" ADD COLUMN IF NOT EXISTS "allow_unit_change" boolean DEFAULT true NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "specification_template_fields" ADD CONSTRAINT "spec_template_fields_unit_category_id_fk" FOREIGN KEY ("unit_category_id") REFERENCES "public"."unit_categories"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "specification_template_fields" ADD CONSTRAINT "spec_template_fields_default_unit_id_fk" FOREIGN KEY ("default_unit_id") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
