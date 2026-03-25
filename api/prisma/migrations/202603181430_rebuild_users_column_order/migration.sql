CREATE TABLE "users_reordered" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT,
  "email" TEXT NOT NULL UNIQUE,
  "password" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "isLogin" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  "created_at" TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO "users_reordered" (
  "id",
  "name",
  "email",
  "password",
  "role",
  "isLogin",
  "updated_at",
  "created_at"
)
SELECT
  "id",
  "name",
  "email",
  "password_hash",
  "role",
  COALESCE("isLogin", false),
  COALESCE("created_at", now()),
  "created_at"
FROM "users";

SELECT setval(
  pg_get_serial_sequence('"users_reordered"', 'id'),
  COALESCE((SELECT MAX("id") FROM "users_reordered"), 1),
  true
);

DROP TABLE "users";

ALTER TABLE "users_reordered" RENAME TO "users";
