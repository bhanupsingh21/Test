UPDATE "users"
SET "allowed_modules" = ARRAY(
  SELECT mapped.module_key
  FROM unnest(COALESCE("allowed_modules", ARRAY[]::TEXT[])) WITH ORDINALITY AS source_module(module_key, ord)
  JOIN (
    VALUES
      ('raydar', 'raydar.home'),
      ('content', 'raydar.library'),
      ('trends', 'raydar.trends'),
      ('tv', 'raydar.tv'),
      ('admin', 'raydar.admin'),
      ('raydar.home', 'raydar.home'),
      ('raydar.library', 'raydar.library'),
      ('raydar.trends', 'raydar.trends'),
      ('raydar.tv', 'raydar.tv'),
      ('raydar.admin', 'raydar.admin')
  ) AS mapped(old_key, module_key)
    ON mapped.old_key = source_module.module_key
  ORDER BY source_module.ord
)
WHERE EXISTS (
  SELECT 1
  FROM unnest(COALESCE("allowed_modules", ARRAY[]::TEXT[])) AS source_module(module_key)
  WHERE source_module.module_key IN ('raydar', 'content', 'trends', 'tv', 'admin')
);
