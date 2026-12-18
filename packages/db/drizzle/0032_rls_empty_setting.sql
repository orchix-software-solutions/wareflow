-- A pooled connection that ran set_config('app.org_id', x, true) reads the setting
-- back as '' (not NULL) after the transaction ends; ''::uuid throws. Treat '' as "no tenant".
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_policies WHERE schemaname = 'public' AND policyname = 'tenant_isolation'
  LOOP
    EXECUTE format('DROP POLICY tenant_isolation ON %I', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I
         USING (organization_id = nullif(current_setting(''app.org_id'', true), '''')::uuid)
         WITH CHECK (organization_id = nullif(current_setting(''app.org_id'', true), '''')::uuid)', t);
  END LOOP;
END $$;
