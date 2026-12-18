CREATE TABLE IF NOT EXISTS "id_configurations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module" text NOT NULL,
	"is_enabled" boolean DEFAULT false NOT NULL,
	"prefix" text DEFAULT '' NOT NULL,
	"separator" text DEFAULT '-' NOT NULL,
	"format" text DEFAULT 'prefix_counter' NOT NULL,
	"counter_digits" integer DEFAULT 6 NOT NULL,
	"starting_counter" integer DEFAULT 1 NOT NULL,
	"current_counter" integer DEFAULT 1 NOT NULL,
	"date_format" text,
	"random_length" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "id_configurations_module_unique" UNIQUE("module")
);
