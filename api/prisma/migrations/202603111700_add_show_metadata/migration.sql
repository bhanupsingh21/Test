CREATE TABLE IF NOT EXISTS "show_metadata" (
  "id" SERIAL PRIMARY KEY,
  "show_id" BIGINT NOT NULL UNIQUE,
  "app_id" VARCHAR(50) NOT NULL,
  "genre" VARCHAR(100) NOT NULL,
  "hooks" TEXT[] NOT NULL DEFAULT '{}',
  "tone" VARCHAR(50),
  "cliffhanger_style" VARCHAR(50),
  "advertising_intensity" VARCHAR(50),
  "language" VARCHAR(50),
  "thumbnail_color" VARCHAR(20),
  "created_at" TIMESTAMP NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "show_metadata_show_id_fkey"
    FOREIGN KEY ("show_id")
    REFERENCES "shows_master"("id")
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "users" (
  "id" SERIAL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "password_hash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "created_at" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "show_metadata_app_id_idx" ON "show_metadata" ("app_id");
CREATE INDEX IF NOT EXISTS "show_metadata_genre_idx" ON "show_metadata" ("genre");
