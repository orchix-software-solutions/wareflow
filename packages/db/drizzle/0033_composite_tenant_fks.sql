-- Foreign keys bypass RLS: a plain FK lets org B reference org A's row by id.
-- Make every single-column FK between two tenant tables composite on
-- (organization_id, col) so the referenced row must belong to the same org.
DO $$
DECLARE
  r record;
  del text;
  uq text;
BEGIN
  FOR r IN
    SELECT c.conname, c.conrelid::regclass AS child, c.confrelid::regclass AS parent,
           a.attname AS col, pa.attname AS pcol, c.confdeltype, c.confupdtype
    FROM pg_constraint c
    JOIN pg_attribute a  ON a.attrelid = c.conrelid  AND a.attnum = c.conkey[1]
    JOIN pg_attribute pa ON pa.attrelid = c.confrelid AND pa.attnum = c.confkey[1]
    WHERE c.contype = 'f'
      AND array_length(c.conkey, 1) = 1
      AND a.attname <> 'organization_id'
      AND EXISTS (SELECT 1 FROM pg_attribute x WHERE x.attrelid = c.conrelid  AND x.attname = 'organization_id' AND NOT x.attisdropped)
      AND EXISTS (SELECT 1 FROM pg_attribute y WHERE y.attrelid = c.confrelid AND y.attname = 'organization_id' AND NOT y.attisdropped)
  LOOP
    -- Parent needs a unique key on (organization_id, referenced col).
    uq := left(format('%s_org_%s_uq', r.parent, r.pcol), 63);
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint u
      WHERE u.conrelid = r.parent AND u.contype IN ('u', 'p')
        AND u.conkey = ARRAY[
          (SELECT attnum FROM pg_attribute WHERE attrelid = r.parent AND attname = 'organization_id'),
          (SELECT attnum FROM pg_attribute WHERE attrelid = r.parent AND attname = r.pcol)]::int2[]
    ) THEN
      EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I UNIQUE (organization_id, %I)', r.parent, uq, r.pcol);
    END IF;

    -- Keep delete behaviour; SET NULL/DEFAULT must touch only the FK column, never organization_id.
    del := CASE r.confdeltype
      WHEN 'c' THEN 'ON DELETE CASCADE'
      WHEN 'r' THEN 'ON DELETE RESTRICT'
      WHEN 'n' THEN format('ON DELETE SET NULL (%I)', r.col)
      WHEN 'd' THEN format('ON DELETE SET DEFAULT (%I)', r.col)
      ELSE '' END;

    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.child, r.conname);
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (organization_id, %I) REFERENCES %s (organization_id, %I) %s',
                   r.child, r.conname, r.col, r.parent, r.pcol, del);
  END LOOP;
END $$;
