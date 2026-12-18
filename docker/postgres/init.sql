-- WareFlow database initialization
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Runtime role for the API (cannot bypass row-level security). Table grants are applied by migration 0031.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wareflow_app') THEN
    CREATE ROLE wareflow_app LOGIN PASSWORD 'wareflow_app_dev' NOSUPERUSER NOBYPASSRLS;
  END IF;
END $$;
