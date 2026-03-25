ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "isLogin" BOOLEAN NOT NULL DEFAULT false;

UPDATE "users"
SET "isLogin" = CASE
  WHEN lower(coalesce("role", '')) = 'admin' THEN true
  ELSE false
END;
