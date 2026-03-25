ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "allowed_modules" TEXT[] NOT NULL DEFAULT '{}';

UPDATE "users"
SET "allowed_modules" = CASE
  WHEN "allowed_pages" IS NULL THEN ARRAY[]::TEXT[]
  ELSE ARRAY(
    SELECT DISTINCT mapped.module_key
    FROM unnest("allowed_pages") AS source_page(page_path)
    JOIN (
      VALUES
        ('/raydar', 'raydar.home'),
        ('/content', 'raydar.library'),
        ('/trends', 'raydar.trends'),
        ('/tv', 'raydar.tv'),
        ('/admin', 'raydar.admin')
    ) AS mapped(page_path, module_key)
      ON mapped.page_path = source_page.page_path
  )
END
WHERE cardinality("allowed_modules") = 0;

ALTER TABLE "users"
DROP COLUMN IF EXISTS "allowed_pages";
