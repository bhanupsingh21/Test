# RBAC and Microsoft Login Flow

This document explains the current RBAC model for the API, the database tables involved, and the end-to-end login/request flow from Microsoft sign-in to permission checks.

## Overview

The system now uses RBAC as the single source of truth for:

- access approval state
- module visibility
- admin access
- API authorization

The old `users.role`, `users.access_status`, and `users.allowed_modules` columns have been removed. All of that is now derived from RBAC tables.

## Core Tables

### `users`

Stores only identity and authentication data.

| Column | Type | Purpose |
|---|---|---|
| `id` | `integer` | Primary key |
| `name` | `text` | User display name |
| `email` | `text` | Unique login email |
| `password` | `text` | Password hash |
| `updated_at` | `timestamp` | Last update timestamp |
| `created_at` | `timestamp` | Creation timestamp |

### `permissions`

Stores all available permission keys.

| Column | Type | Purpose |
|---|---|---|
| `id` | `integer` | Primary key |
| `module_id` | `varchar(50)` | Module namespace |
| `permission_key` | `varchar(100)` | Unique permission key |
| `description` | `varchar(255)` | Human-readable description |

Constraint:

- unique on `module_id + permission_key`

### `roles`

Stores named role bundles.

| Column | Type | Purpose |
|---|---|---|
| `id` | `integer` | Primary key |
| `module_id` | `varchar(50)` | Module namespace |
| `role_name` | `varchar(100)` | Role key |
| `display_name` | `varchar(100)` | UI label |
| `description` | `text` | Human-readable description |

Constraint:

- unique on `module_id + role_name`

### `role_permissions`

Maps roles to permissions.

| Column | Type | Purpose |
|---|---|---|
| `role_id` | `integer` | FK to `roles.id` |
| `permission_id` | `integer` | FK to `permissions.id` |

Constraint:

- primary key on `role_id + permission_id`

### `user_roles`

Maps users to roles.

| Column | Type | Purpose |
|---|---|---|
| `user_id` | `integer` | FK to `users.id` |
| `role_id` | `integer` | FK to `roles.id` |

Constraint:

- primary key on `user_id + role_id`

## Permission Format

All permission keys follow this pattern:

```text
{module}.{action}.{resource}[.{sub-resource}]
```

Examples:

```text
yt.read.channel
hr.read.candidate.contact
platform.write.role
raydar.read.home
raydar.write.admin
```

## Raydar Permissions

The current Raydar permission registry includes:

```text
raydar.read.home
raydar.write.home
raydar.read.library
raydar.write.library
raydar.read.trends
raydar.write.trends
raydar.read.tv
raydar.write.tv
raydar.read.admin
raydar.write.admin
```

## Internal RBAC Roles

These internal roles drive approval and module access.

### Access-state roles

```text
platform.access.pending
platform.access.approved
platform.access.rejected
```

### Raydar module access roles

```text
raydar.home.access
raydar.library.access
raydar.trends.access
raydar.tv.access
raydar.admin.access
```

### Full Raydar access role

```text
raydar.super_admin
```

This internal role grants all Raydar read/write permissions.

## How Access Is Derived

Nothing is read from legacy user access columns anymore.

### Access status

Resolved from assigned internal roles:

- `platform.access.approved` => approved
- `platform.access.pending` => pending
- `platform.access.rejected` => rejected

### Allowed modules

Derived from effective permission keys:

- `raydar.read.home` or `raydar.write.home` => home visible
- `raydar.read.library` or `raydar.write.library` => library visible
- `raydar.read.trends` or `raydar.write.trends` => trends visible
- `raydar.read.tv` or `raydar.write.tv` => tv visible
- `raydar.read.admin` or `raydar.write.admin` => admin visible

### Legacy app role

The API still returns a derived top-level role for compatibility:

- `admin` if user has admin-grade permissions like `platform.admin`, `platform.write.user`, `platform.write.role`, or `raydar.write.admin`
- otherwise `viewer`

## End-to-End Flow

## 1. User starts Microsoft login

Frontend login entrypoint uses NextAuth with Azure AD provider.

Relevant file:

- [auth.ts](/Users/vivek/Developer/Projects/Ray-Dar/lib/auth.ts)

Microsoft config comes from env:

- `AZURE_AD_CLIENT_ID`
- `AZURE_AD_CLIENT_SECRET`
- `AZURE_AD_TENANT_ID`
- `NEXTAUTH_SECRET`

The login button on the frontend starts Microsoft sign-in.

## 2. NextAuth receives Microsoft identity

After successful Microsoft authentication:

- NextAuth gets the user profile
- email is normalized
- `signIn` callback runs

That callback does not grant app access directly. It calls backend auth exchange.

## 3. Frontend calls backend auth exchange

The frontend sends this request:

```http
POST /v1/auth/exchange
```

With header:

```text
x-auth-exchange-secret: <AUTH_EXCHANGE_SECRET>
```

Body:

```json
{
  "email": "user@company.com",
  "name": "User Name"
}
```

Relevant files:

- [auth.ts](/Users/vivek/Developer/Projects/Ray-Dar/lib/auth.ts)
- [backend-auth-exchange.ts](/Users/vivek/Developer/Projects/Ray-Dar/lib/backend-auth-exchange.ts)
- [auth.controller.ts](/Users/vivek/Developer/Projects/Ray-Dar/api/src/modules/auth/auth.controller.ts)

## 4. Backend creates or loads the user

Backend exchange flow:

- looks up the user by email in `users`
- if user does not exist, inserts a new row in `users`
- user identity is created only with:
  - `name`
  - `email`
  - `password`

No permissions are stored on the user itself.

## 5. Backend resolves RBAC graph

For the current user, backend loads:

- `user_roles`
- joined `roles`
- joined `role_permissions`
- joined `permissions`

Effective permissions are the flattened permission set from all assigned roles.

## 6. Backend decides approval state

Backend checks for internal access-state roles:

- `platform.access.approved`
- `platform.access.pending`
- `platform.access.rejected`

Behavior:

- if approved: token exchange succeeds
- if pending: response says approval is pending
- if rejected: response says access is rejected

This is why a valid Microsoft identity is not enough by itself. A user still needs RBAC access-state assignment.

## 7. JWT is issued only for approved users

If access is approved:

- access token is issued
- refresh token is issued
- frontend receives the backend token pair

The returned payload includes derived values like:

- role
- accessStatus
- allowedModules
- roles
- permissions

## 8. Frontend uses `/auth/me`

After login, frontend calls:

```http
GET /v1/auth/me
```

This endpoint returns the current derived authorization state:

- `role`
- `accessStatus`
- `allowedModules`
- `roles`
- `permissions`

Frontend uses that to decide:

- whether the user can enter the product
- which modules to show
- whether admin page should be visible

## 9. API request authorization

Every protected request follows the same pattern:

1. verify access token
2. load user RBAC graph
3. flatten effective permissions
4. run permission or role middleware

Examples:

- admin endpoints use `platform.read.user`, `platform.write.user`, `platform.write.role`
- Raydar module access uses `raydar.read.*` or `raydar.write.*`

Relevant middleware:

- [auth.ts](/Users/vivek/Developer/Projects/Ray-Dar/api/src/common/middleware/auth.ts)
- [rbac.ts](/Users/vivek/Developer/Projects/Ray-Dar/api/src/common/middleware/rbac.ts)
- [page-access.ts](/Users/vivek/Developer/Projects/Ray-Dar/api/src/common/middleware/page-access.ts)

## How to Onboard a New Microsoft User

## Step 1. User signs in with Microsoft

They authenticate via Azure AD / Microsoft Entra.

## Step 2. System creates user identity if missing

If the email is new:

- a row is inserted into `users`
- but no app access is granted yet

## Step 3. Admin approves access

Admin must assign:

```text
platform.access.approved
```

If not assigned, user remains pending.

## Step 4. Admin assigns business/module roles

Examples:

For Raydar Home + Trends access:

```text
raydar.home.access
raydar.trends.access
```

For admin user:

```text
platform.super_admin
raydar.super_admin
```

## Step 5. User retries login or token exchange

Once RBAC roles are assigned:

- `/auth/exchange` succeeds
- `/auth/me` returns approved access
- UI modules appear according to effective permissions

## Example User Setups

### Pending user

Assigned roles:

```text
platform.access.pending
```

Result:

- Microsoft login succeeds
- backend access exchange returns pending
- app access denied until approval

### Approved basic Raydar user

Assigned roles:

```text
platform.access.approved
raydar.home.access
raydar.library.access
```

Effective permissions:

```text
raydar.read.home
raydar.read.library
```

### Full admin

Assigned roles:

```text
platform.access.approved
platform.super_admin
raydar.super_admin
```

Effective permissions include:

```text
platform.admin
platform.read.user
platform.write.user
platform.write.role
raydar.read.admin
raydar.write.admin
```

## Production / Live Rollout

Live and dev databases can have different user data. That is expected.

RBAC registry sync is safe because it only syncs:

- `permissions`
- `roles`
- `role_permissions`

It does not seed demo users or sample content.

### Commands

Run these on live after deploying latest code:

```bash
cd api
npm install
npm run build
npx prisma migrate deploy
npm run rbac:sync
```

### What each command does

`npm run build`

- regenerates Prisma client
- compiles TypeScript

`npx prisma migrate deploy`

- applies pending production-safe migrations
- updates schema only

`npm run rbac:sync`

- upserts RBAC permissions
- upserts RBAC roles
- refreshes `role_permissions`
- does not run sample app seed data

## Notes

- do not use `prisma migrate dev` on live
- do not use full `prisma:seed` on live unless you explicitly want non-prod sample data behavior
- Microsoft login only proves identity
- RBAC roles decide whether that identity can actually use the app

## Reusing This Flow In Another Project

Yes, this flow can be reused in another project without changing the database, if that project uses the same database and follows the same integration contract.

Important distinction:

- this document can make the integration predictable and low-error
- but the other project still needs to implement the same auth and RBAC read path
- the database alone will not make the second project automatically behave correctly

If another project uses the same database, then it does not need:

- new RBAC tables
- new RBAC migrations
- new permission seeding for the same registry

It only needs application-side integration.

## Mandatory Integration Contract For Another Project

If another project wants to use the same RBAC system without errors, it must follow all of these rules.

### 1. Use the same database

The project must point to the same PostgreSQL database that already contains:

- `users`
- `permissions`
- `roles`
- `role_permissions`
- `user_roles`

### 2. Use the same identity source

User identity must come from the same `users` table.

Minimum required fields:

```text
users.id
users.name
users.email
users.password
```

The second project must not create its own conflicting user-access columns like:

```text
role
access_status
allowed_modules
```

Those are already derived from RBAC.

### 3. Use the same RBAC resolution path

For every authenticated request, the second project must:

1. identify the current user from JWT/session
2. load all `user_roles` for that user
3. join `roles`
4. join `role_permissions`
5. join `permissions`
6. flatten permission keys
7. derive:
   - access status
   - allowed modules
   - legacy role if needed

If the second project skips this and reads only `users`, it will break the flow.

### 4. Use the same access-state rules

The second project must treat these roles exactly the same:

```text
platform.access.pending
platform.access.approved
platform.access.rejected
```

Behavior must be:

- `pending` => user exists but cannot enter app
- `approved` => user can enter app
- `rejected` => user cannot enter app

### 5. Use the same module derivation rules

Allowed modules must be derived from permission keys, not from a user column.

Required mappings:

```text
raydar.read.home / raydar.write.home -> raydar.home
raydar.read.library / raydar.write.library -> raydar.library
raydar.read.trends / raydar.write.trends -> raydar.trends
raydar.read.tv / raydar.write.tv -> raydar.tv
raydar.read.admin / raydar.write.admin -> raydar.admin
```

### 6. Use the same Microsoft exchange pattern

If the second project also uses Microsoft login, it should use the same pattern:

1. Microsoft sign-in succeeds
2. project gets email and name
3. project calls backend auth exchange
4. backend creates user if missing
5. backend checks RBAC approval state
6. backend issues app JWT only for approved users

### 7. Return a compatible `/auth/me` shape

To keep frontend behavior consistent, the second project should expose a compatible current-user endpoint.

Recommended response shape:

```json
{
  "id": 123,
  "name": "User Name",
  "email": "user@company.com",
  "role": "viewer",
  "accessStatus": "approved",
  "allowedModules": [
    "raydar.home",
    "raydar.trends"
  ],
  "roles": [
    "raydar.home.access",
    "raydar.trends.access"
  ],
  "permissions": [
    "raydar.read.home",
    "raydar.read.trends"
  ]
}
```

If another project returns a different auth shape, frontend or middleware logic may diverge.

## Required Backend Capabilities In Another Project

If another project wants the same behavior, it should implement these capabilities.

### Authentication

- Microsoft login or equivalent identity provider
- backend auth exchange endpoint
- access token issuance
- refresh token issuance if needed

### RBAC resolution

- user-to-role lookup
- role-to-permission lookup
- effective permission flattening
- access-state derivation
- allowed module derivation

### Authorization middleware

- permission middleware
- role middleware if still needed
- page/module access middleware

### Admin capabilities

- list users
- assign roles
- approve/reject access
- expose role registry
- expose permission registry

## Minimal Implementation Checklist For Another Project

If another team uses the same database, they should verify all of this before go-live.

- project points to the same `DATABASE_URL`
- project reads users from `users`
- project reads RBAC from `user_roles -> roles -> role_permissions -> permissions`
- project does not depend on removed legacy columns
- project derives `accessStatus`
- project derives `allowedModules`
- project exposes `/auth/me` or equivalent
- project blocks pending/rejected users
- project checks permissions at API layer
- project checks module access at page/router layer

## Error Prevention Rules

To avoid issues in another project, these rules should be followed strictly.

### Do not duplicate RBAC logic differently

If another project invents its own interpretation of:

- approval state
- admin role
- module access
- permission resolution

then behavior will drift from this project.

### Do not store access again on `users`

Do not reintroduce:

```text
role
access_status
allowed_modules
```

That will create drift between RBAC and user state.

### Do not hardcode permissions in frontend only

Frontend may hide UI, but backend must still enforce permissions.

### Do not skip exchange approval check

Microsoft identity alone must not grant app access.

## Best Way To Reuse In Another Project

If you want another project to adopt this with minimal risk, the safest approach is:

1. reuse the same database
2. copy the RBAC registry
3. copy the RBAC resolution logic
4. copy the auth exchange pattern
5. keep `/auth/me` response contract compatible

That is the lowest-error path.

## Codex Handoff Pack

Yes, you can give this document directly to Codex so that the same flow is implemented in another project with much lower ambiguity.

This document can act as:

- architecture reference
- RBAC contract
- auth flow contract
- implementation checklist
- Codex handoff brief

### What To Give Codex Along With This File

For the best result, give Codex:

1. this `MICROSOFT_LOGIN_RBAC_FLOW.md`
2. the target project codebase
3. framework details
4. ORM or DB access pattern
5. whether the target project uses the same database
6. which pages/routes/modules need RBAC

### If The Other Project Uses The Same Database

Add this instruction:

```text
Use the existing database as-is.
Do not create new RBAC tables.
Do not add legacy access columns on users.
Read access only from users, user_roles, roles, role_permissions, and permissions.
```

### If The Other Project Uses A Different Database

Add this instruction:

```text
Create the RBAC tables exactly as defined in MICROSOFT_LOGIN_RBAC_FLOW.md.
Seed permissions and roles exactly as defined in MICROSOFT_LOGIN_RBAC_FLOW.md.
Implement the same Microsoft login, auth exchange, and permission resolution flow.
```

## Codex Prompt Template

You can paste the following prompt with this document in another project:

```text
Use the attached MICROSOFT_LOGIN_RBAC_FLOW.md as the source of truth.

Implement the same RBAC flow in this project.

Requirements:
- Use the existing database tables if they already exist.
- Do not create legacy access columns like role, access_status, or allowed_modules on users.
- Resolve access from:
  users -> user_roles -> roles -> role_permissions -> permissions
- Implement Microsoft login integration using the same identity -> auth exchange -> RBAC approval flow.
- Expose a current-user endpoint compatible with the documented /auth/me response shape.
- Derive:
  - accessStatus
  - allowedModules
  - effective permissions
  - effective role
- Add middleware or guards for permission checks.
- Add page or module access checks for Raydar-style modules.
- Reuse the same permission naming format and internal access-state roles.
- Do not invent a different approval model.

Deliverables:
- auth integration
- RBAC resolution logic
- permission middleware
- current-user endpoint
- admin role assignment flow if applicable
- migrations or sync scripts only if the target project does not already share the same DB

Before changing code:
- inspect the current auth flow
- inspect the database access layer
- map existing routes that require protection
- preserve existing project conventions unless they conflict with MICROSOFT_LOGIN_RBAC_FLOW.md
```

## What Codex Should Build

If another project is following this document correctly, Codex should implement these pieces.

### Authentication layer

- Microsoft login or equivalent IdP integration
- auth exchange endpoint or equivalent exchange step
- token/session generation after RBAC approval

### RBAC resolution layer

- load user by identity
- load assigned roles
- load role-permission mappings
- flatten effective permissions
- derive access status
- derive allowed modules

### Authorization layer

- permission middleware
- role middleware if needed
- module or page access middleware

### Current user contract

- endpoint similar to `/auth/me`
- returns derived authorization state

### Admin management layer

- user listing
- role assignment
- approval/rejection through RBAC roles
- permission and role registry visibility if required

## Required Inputs Codex Should Ask For If Missing

If the target project does not provide enough context, Codex should first discover or ask for:

- framework name
- auth entrypoint
- backend API structure
- DB or ORM layer
- route list needing protection
- whether Microsoft login already exists
- whether the database is shared with this project

If these are already discoverable from the repo, Codex should inspect them instead of asking.

## Expected Output From Codex

After using this document, Codex should ideally produce:

- code changes implementing the RBAC flow
- endpoint changes
- middleware changes
- any required migration or sync files
- verification steps
- assumptions and constraints

## Success Criteria For A Reused Implementation

The implementation should be considered correct only if:

- Microsoft login creates or resolves user identity
- access is blocked for pending or rejected users
- approved users receive tokens or sessions
- permissions are derived from RBAC joins
- no legacy user access columns are introduced
- `/auth/me` returns derived access state
- backend authorization is enforced via permissions
- frontend or module gating matches effective permissions

## What This Document Still Cannot Do By Itself

Even after adding all of the above, this file is still a very strong implementation brief, not executable code.

It can remove ambiguity, but it cannot by itself:

- modify another codebase
- wire another framework automatically
- guarantee the other project follows the same conventions without implementation work

So the right expectation is:

- this file can help Codex implement the same flow very reliably
- but the actual flow still gets created by code changes in the target project

## What This Document Can Guarantee

This document can make the second implementation:

- consistent
- predictable
- easy to review
- much less error-prone

But it cannot by itself execute the flow in another project.

For fully repeatable adoption, the second project should ideally reuse:

- the RBAC registry file
- the RBAC sync script
- the auth exchange logic
- the middleware logic

## Key Principle

The flow is now:

```text
Microsoft Login
-> Auth Exchange
-> User Exists In `users`
-> `user_roles`
-> `roles`
-> `role_permissions`
-> `permissions`
-> Derived access status + module access + API authorization
```
