-- Add new columns to products for the wizard
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS purchase_unit_id UUID REFERENCES units(id),
  ADD COLUMN IF NOT EXISTS sales_unit_id UUID REFERENCES units(id),
  ADD COLUMN IF NOT EXISTS manufacturing_unit_id UUID REFERENCES units(id),
  ADD COLUMN IF NOT EXISTS safety_stock INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS opening_stock_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS average_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS standard_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hsn_code TEXT,
  ADD COLUMN IF NOT EXISTS gst_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_category TEXT,
  ADD COLUMN IF NOT EXISTS specifications_data JSONB;

-- Product-level supplier pricing/lead-time rows
CREATE TABLE IF NOT EXISTS product_suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  product_code TEXT,
  purchase_unit_id UUID REFERENCES units(id),
  lead_time_days INTEGER NOT NULL DEFAULT 0,
  moq NUMERIC(12,3) NOT NULL DEFAULT 0,
  is_preferred BOOLEAN NOT NULL DEFAULT FALSE,
  default_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Product attachments (MinIO-backed)
CREATE TABLE IF NOT EXISTS product_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'other',
  url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
