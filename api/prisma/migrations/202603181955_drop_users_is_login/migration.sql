UPDATE "users"
SET "access_status" = CASE
  WHEN "isLogin" = true THEN 'approved'
  WHEN "access_status" = 'approved' THEN 'approved'
  ELSE "access_status"
END
WHERE EXISTS (
  SELECT 1
  FROM information_schema.columns
  WHERE table_name = 'users' AND column_name = 'isLogin'
);

ALTER TABLE "users"
DROP COLUMN IF EXISTS "isLogin";
