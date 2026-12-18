-- Internal notes on products (surfaced in the Raw Material single-page form).
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "notes" text;
