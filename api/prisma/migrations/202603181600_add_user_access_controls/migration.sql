ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "access_status" TEXT NOT NULL DEFAULT 'pending';

ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "allowed_pages" TEXT[] NOT NULL DEFAULT '{}';

UPDATE "users"
SET
  "access_status" = CASE
    WHEN "isLogin" = true THEN 'approved'
    ELSE 'pending'
  END,
  "allowed_pages" = CASE
    WHEN lower(coalesce("role", '')) = 'admin' THEN ARRAY['/raydar', '/content', '/trends', '/admin', '/tv']::TEXT[]
    WHEN "isLogin" = true THEN ARRAY['/raydar']::TEXT[]
    ELSE ARRAY[]::TEXT[]
  END
WHERE
  "access_status" IS NULL
  OR "allowed_pages" IS NULL
  OR cardinality("allowed_pages") = 0;
