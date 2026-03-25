CREATE TABLE IF NOT EXISTS "show_thumbnails" (
  "show_id" BIGINT PRIMARY KEY,
  "show_name" TEXT NOT NULL,
  "thumbnail_url" TEXT NOT NULL,
  "updated_at" TIMESTAMP(6) NOT NULL DEFAULT now(),
  CONSTRAINT "show_thumbnails_show_id_fkey"
    FOREIGN KEY ("show_id")
    REFERENCES "shows_master"("id")
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "show_thumbnails_show_name_idx"
  ON "show_thumbnails" ("show_name");
