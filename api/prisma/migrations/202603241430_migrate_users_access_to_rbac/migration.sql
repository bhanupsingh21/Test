INSERT INTO "permissions" ("module_id", "permission_key", "description")
VALUES
  ('raydar', 'raydar.read.home', 'View Raydar home dashboard'),
  ('raydar', 'raydar.write.home', 'Create or update Raydar home workflows'),
  ('raydar', 'raydar.read.library', 'View content library'),
  ('raydar', 'raydar.write.library', 'Create or update content library data'),
  ('raydar', 'raydar.read.trends', 'View trends dashboards'),
  ('raydar', 'raydar.write.trends', 'Create or update trends workflows'),
  ('raydar', 'raydar.read.tv', 'View TV mode'),
  ('raydar', 'raydar.write.tv', 'Create or update TV mode content'),
  ('raydar', 'raydar.read.admin', 'View Raydar admin workspace'),
  ('raydar', 'raydar.write.admin', 'Modify Raydar admin settings')
ON CONFLICT ("module_id", "permission_key") DO UPDATE
SET "description" = EXCLUDED."description";

INSERT INTO "roles" ("module_id", "role_name", "display_name", "description")
VALUES
  ('platform', 'platform.access.pending', 'Platform Access Pending', 'Internal access-state role for pending users'),
  ('platform', 'platform.access.approved', 'Platform Access Approved', 'Internal access-state role for approved users'),
  ('platform', 'platform.access.rejected', 'Platform Access Rejected', 'Internal access-state role for rejected users'),
  ('raydar', 'raydar.home.access', 'Raydar Home Access', 'Internal role for Raydar home module access'),
  ('raydar', 'raydar.library.access', 'Raydar Library Access', 'Internal role for Raydar library module access'),
  ('raydar', 'raydar.trends.access', 'Raydar Trends Access', 'Internal role for Raydar trends module access'),
  ('raydar', 'raydar.tv.access', 'Raydar TV Access', 'Internal role for Raydar TV module access'),
  ('raydar', 'raydar.admin.access', 'Raydar Admin Access', 'Internal role for Raydar admin module access'),
  ('raydar', 'raydar.super_admin', 'Raydar Super Admin', 'Internal role for full Raydar module access')
ON CONFLICT ("module_id", "role_name") DO UPDATE
SET
  "display_name" = EXCLUDED."display_name",
  "description" = EXCLUDED."description";

WITH role_permission_source AS (
  SELECT roles.id AS role_id, permissions.id AS permission_id
  FROM "roles" roles
  JOIN "permissions" permissions
    ON (
      (roles.role_name = 'raydar.home.access' AND permissions.permission_key = 'raydar.read.home') OR
      (roles.role_name = 'raydar.library.access' AND permissions.permission_key = 'raydar.read.library') OR
      (roles.role_name = 'raydar.trends.access' AND permissions.permission_key = 'raydar.read.trends') OR
      (roles.role_name = 'raydar.tv.access' AND permissions.permission_key = 'raydar.read.tv') OR
      (roles.role_name = 'raydar.admin.access' AND permissions.permission_key = 'raydar.read.admin') OR
      (roles.role_name = 'raydar.super_admin' AND permissions.permission_key IN (
        'raydar.read.home', 'raydar.write.home',
        'raydar.read.library', 'raydar.write.library',
        'raydar.read.trends', 'raydar.write.trends',
        'raydar.read.tv', 'raydar.write.tv',
        'raydar.read.admin', 'raydar.write.admin'
      ))
    )
  WHERE roles.role_name IN (
    'raydar.home.access',
    'raydar.library.access',
    'raydar.trends.access',
    'raydar.tv.access',
    'raydar.admin.access',
    'raydar.super_admin'
  )
)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT role_id, permission_id
FROM role_permission_source
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

WITH status_role_map AS (
  SELECT
    users.id AS user_id,
    roles.id AS role_id
  FROM "users" users
  JOIN "roles" roles
    ON roles.role_name = CASE
      WHEN COALESCE(users."access_status", 'pending') = 'approved' THEN 'platform.access.approved'
      WHEN COALESCE(users."access_status", 'pending') = 'rejected' THEN 'platform.access.rejected'
      ELSE 'platform.access.pending'
    END
)
INSERT INTO "user_roles" ("user_id", "role_id")
SELECT user_id, role_id
FROM status_role_map
ON CONFLICT ("user_id", "role_id") DO NOTHING;

WITH module_role_map AS (
  SELECT
    users.id AS user_id,
    roles.id AS role_id
  FROM "users" users
  CROSS JOIN LATERAL unnest(COALESCE(users."allowed_modules", ARRAY[]::TEXT[])) AS module_key
  JOIN "roles" roles
    ON roles.role_name = CASE module_key
      WHEN 'raydar.home' THEN 'raydar.home.access'
      WHEN 'raydar.library' THEN 'raydar.library.access'
      WHEN 'raydar.trends' THEN 'raydar.trends.access'
      WHEN 'raydar.tv' THEN 'raydar.tv.access'
      WHEN 'raydar.admin' THEN 'raydar.admin.access'
      ELSE NULL
    END
)
INSERT INTO "user_roles" ("user_id", "role_id")
SELECT user_id, role_id
FROM module_role_map
ON CONFLICT ("user_id", "role_id") DO NOTHING;

WITH admin_role_map AS (
  SELECT
    users.id AS user_id,
    roles.id AS role_id
  FROM "users" users
  JOIN "roles" roles
    ON roles.role_name IN ('platform.super_admin', 'raydar.super_admin')
  WHERE COALESCE(users."role", 'viewer') = 'admin'
)
INSERT INTO "user_roles" ("user_id", "role_id")
SELECT user_id, role_id
FROM admin_role_map
ON CONFLICT ("user_id", "role_id") DO NOTHING;

ALTER TABLE "users"
DROP COLUMN IF EXISTS "role",
DROP COLUMN IF EXISTS "access_status",
DROP COLUMN IF EXISTS "allowed_modules";
