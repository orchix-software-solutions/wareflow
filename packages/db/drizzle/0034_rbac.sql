-- RBAC: which permissions each role has. Owner is implicit (all permissions) and has no rows.
CREATE TABLE IF NOT EXISTS "role_permissions" (
  "organization_id" uuid NOT NULL DEFAULT current_setting('app.org_id')::uuid REFERENCES "organizations"("id"),
  "role_id" uuid NOT NULL,
  "permission" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("role_id", "permission"),
  CONSTRAINT "role_permissions_role_fk" FOREIGN KEY ("organization_id", "role_id")
    REFERENCES "roles"("organization_id", "id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "role_permissions_organization_id_idx" ON "role_permissions" ("organization_id");
--> statement-breakpoint
ALTER TABLE "role_permissions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "role_permissions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "tenant_isolation" ON "role_permissions";
--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "role_permissions"
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wareflow_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON "role_permissions" TO wareflow_app;
  END IF;
END $$;
