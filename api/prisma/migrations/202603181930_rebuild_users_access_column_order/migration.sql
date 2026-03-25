CREATE TABLE "users_reordered_v2" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT,
  "email" TEXT NOT NULL UNIQUE,
  "password" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "isLogin" BOOLEAN NOT NULL DEFAULT false,
  "access_status" TEXT NOT NULL DEFAULT 'pending',
  "allowed_pages" TEXT[] NOT NULL DEFAULT '{}',
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  "created_at" TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO "users_reordered_v2" (
  "id",
  "name",
  "email",
  "password",
  "role",
  "isLogin",
  "access_status",
  "allowed_pages",
  "updated_at",
  "created_at"
)
SELECT
  "id",
  "name",
  "email",
  "password",
  "role",
  COALESCE("isLogin", false),
  COALESCE("access_status", CASE WHEN COALESCE("isLogin", false) THEN 'approved' ELSE 'pending' END),
  COALESCE("allowed_pages", ARRAY[]::TEXT[]),
  COALESCE("updated_at", COALESCE("created_at", now())),
  COALESCE("created_at", now())
FROM "users";

SELECT setval(
  pg_get_serial_sequence('"users_reordered_v2"', 'id'),
  COALESCE((SELECT MAX("id") FROM "users_reordered_v2"), 1),
  true
);

DROP TABLE "users";

ALTER TABLE "users_reordered_v2" RENAME TO "users";
