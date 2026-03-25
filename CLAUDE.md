# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Ray-Dar (Hungama Raydar) is a stock-market-style competitive intelligence dashboard for micro-drama content. It's a full-stack monorepo with a Next.js frontend and an Express + Prisma backend.

## Commands

### Frontend (root)
```bash
npm run dev       # Start Next.js dev server (port 3000)
npm run build     # Build for production
npm run lint      # Run ESLint
```

### Backend (api/)
```bash
cd api
npm run dev       # Start Express server with hot reload (port 3001)
npm run build     # Compile TypeScript + generate Prisma client
npm run test      # Run all Jest tests
npm run test:watch  # Jest in watch mode

# Run a single test file
npx jest tests/auth.test.ts

# Database
npm run prisma:generate   # Regenerate Prisma client after schema changes
npm run prisma:migrate    # Run pending migrations
npm run prisma:seed       # Seed the database
npm run rbac:sync         # Sync RBAC permissions to DB
```

## Architecture

### Frontend (Next.js App Router)
- [app/](app/) — Page routes. Each folder maps to a route.
- [components/](components/) — React components. `ui/` contains shadcn/ui primitives; `shared/`, `radar/`, `tv/`, `auth/` are feature-specific.
- [lib/api/](lib/api/) — Typed API client functions that call the backend.
- [hooks/](hooks/) — Custom React hooks.
- [lib/auth.ts](lib/auth.ts) — next-auth configuration (Microsoft Entra ID OIDC).

API calls from Next.js go through a rewrite proxy: `/v1/*` → `http://127.0.0.1:4001/v1/*` (configured in [next.config.mjs](next.config.mjs)).

### Backend (Express + Prisma)
- [api/src/server.ts](api/src/server.ts) — Express app factory; registers all middleware and routes.
- [api/src/modules/](api/src/modules/) — Feature modules, each with `routes.ts`, `controller.ts`, `service.ts`, and `schema.ts` (Zod validation).
- [api/prisma/schema.prisma](api/prisma/schema.prisma) — PostgreSQL schema. Key models: `ShowsMaster`, `ShowsDetails`, `ViewCount`, `Fasttv`, `AppUser`, `AppRole`, `AppRefreshToken`, `Role`, `Permission`, `UserRole`, `RolePermission`.
- [api/src/middleware/](api/src/middleware/) — Auth JWT verification, RBAC enforcement, rate limiting, error handler.

### Authentication & Authorization
- Users authenticate via Microsoft Entra ID (OIDC) on the frontend through next-auth.
- The backend issues its own JWTs (`/v1/auth/exchange`) after validating the Entra ID token.
- RBAC is enforced per-route using `Permission` and `Role` models. Synced via `npm run rbac:sync`.
- See [docs/MICROSOFT_LOGIN_RBAC_FLOW.md](docs/MICROSOFT_LOGIN_RBAC_FLOW.md) for the full auth flow.

### API Routes
All backend routes are prefixed `/v1/`:
`auth`, `shows`, `trends`, `notifications`, `admin`, `raydar`, `tv`, `content`, `insights`, `fasttv`

### Testing
Tests live in [api/tests/](api/tests/) and use Jest + Supertest. The Jest config is at [api/jest.config.ts](api/jest.config.ts); TypeScript is handled by `ts-jest`.

### Deployment
Production runs on Ubuntu with PM2 + Nginx. Config:
- [deploy/ecosystem.config.cjs](deploy/ecosystem.config.cjs) — PM2 process definitions (frontend on 3000, API on 4001).
- [deploy/DEPLOY.md](deploy/DEPLOY.md) — Full server setup guide.

## Key Conventions

- **Backend style:** No semicolons, single quotes, trailing commas, 100-char line width (Prettier). ESLint enforces `no-any` and `no-floating-promises`.
- **Validation:** All request bodies validated with Zod schemas in each module's `schema.ts`.
- **Logging:** Pino logger in the backend — do not use `console.log`.
- **Path alias:** Frontend uses `@/*` mapping to the repo root.
