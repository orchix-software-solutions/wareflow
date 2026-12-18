CREATE TABLE IF NOT EXISTS "specification_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "specification_template_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"field_name" text NOT NULL,
	"data_type" text NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"placeholder" text,
	"default_value" text,
	"dropdown_options" jsonb,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "specification_template_fields" ADD CONSTRAINT "spec_template_fields_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."specification_templates"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_category_id_product_categories_id_fk";--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_sub_category_id_product_categories_id_fk";--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_brand_id_brands_id_fk";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN IF EXISTS "category_id";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN IF EXISTS "sub_category_id";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN IF EXISTS "brand_id";--> statement-breakpoint
DROP TABLE IF EXISTS "product_categories" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "brands" CASCADE;
