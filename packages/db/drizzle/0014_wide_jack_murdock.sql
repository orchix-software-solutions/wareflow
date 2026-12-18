CREATE TABLE IF NOT EXISTS "whatsapp_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"instance_name" text NOT NULL,
	"session_name" text DEFAULT 'WareFlow WhatsApp' NOT NULL,
	"phone_number" text,
	"connected_name" text,
	"profile_picture_url" text,
	"status" text DEFAULT 'disconnected' NOT NULL,
	"last_connected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "whatsapp_sessions_instance_name_unique" UNIQUE("instance_name")
);
