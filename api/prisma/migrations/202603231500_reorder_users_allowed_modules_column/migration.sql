CREATE TABLE "users_reordered" (
  "id" SERIAL NOT NULL,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "password" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "access_status" TEXT NOT NULL DEFAULT 'pending',
  "allowed_modules" TEXT[] NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMP(6) NOT NULL,
  "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "users_reordered_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "users_reordered_email_key" UNIQUE ("email")
);

INSERT INTO "users_reordered" (
  "id",
  "name",
  "email",
  "password",
  "role",
  "access_status",
  "allowed_modules",
  "updated_at",
  "created_at"
)
SELECT
  "id",
  "name",
  "email",
  "password",
  "role",
  "access_status",
  COALESCE("allowed_modules", ARRAY[]::TEXT[]),
  "updated_at",
  "created_at"
FROM "users";

SELECT setval(
  pg_get_serial_sequence('"users_reordered"', 'id'),
  COALESCE((SELECT MAX("id") FROM "users_reordered"), 1),
  true
);

DROP TABLE "users";

ALTER TABLE "users_reordered" RENAME TO "users";
