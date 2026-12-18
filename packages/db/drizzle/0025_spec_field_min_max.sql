ALTER TABLE "specification_template_fields" ADD COLUMN IF NOT EXISTS "min_value" numeric(18, 6);--> statement-breakpoint
ALTER TABLE "specification_template_fields" ADD COLUMN IF NOT EXISTS "max_value" numeric(18, 6);
