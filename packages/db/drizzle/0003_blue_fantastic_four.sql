CREATE TABLE IF NOT EXISTS "webhook_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"webhook_id" uuid NOT NULL,
	"event" text NOT NULL,
	"status_code" integer,
	"response_time_ms" integer DEFAULT 0 NOT NULL,
	"success" boolean DEFAULT false NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"description" text,
	"events" jsonb NOT NULL,
	"method" text DEFAULT 'POST' NOT NULL,
	"content_type" text DEFAULT 'json' NOT NULL,
	"timeout" integer DEFAULT 30 NOT NULL,
	"retry_attempts" integer DEFAULT 3 NOT NULL,
	"enable_signature" boolean DEFAULT false NOT NULL,
	"secret" text DEFAULT '' NOT NULL,
	"signature_header" text DEFAULT 'X-WareFlow-Signature' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_delivery_at" timestamp with time zone,
	"last_response_code" integer,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "theme_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"theme_mode" text DEFAULT 'light' NOT NULL,
	"color_theme" text DEFAULT 'ocean-blue' NOT NULL,
	"font_family" text DEFAULT 'bricolage' NOT NULL,
	"font_size" text DEFAULT 'medium' NOT NULL,
	"sidebar_default" text DEFAULT 'expanded' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "webhook_deliveries" ADD CONSTRAINT "webhook_deliveries_webhook_id_webhooks_id_fk" FOREIGN KEY ("webhook_id") REFERENCES "public"."webhooks"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
