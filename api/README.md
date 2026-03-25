# creative_os Backend (`api/`)

Production-ready Express + Prisma backend for the creative_os dashboard.

## RBAC Documentation

Detailed RBAC data model, Microsoft login flow, auth exchange flow, and permission resolution are documented in [MICROSOFT_LOGIN_RBAC_FLOW.md](/Users/vivek/Developer/Projects/Ray-Dar/docs/MICROSOFT_LOGIN_RBAC_FLOW.md).

## 1. Prerequisites
- Node.js 20+
- npm 10+
- PostgreSQL (database: `creative_os`)
- Existing schema with live tables in PostgreSQL schema name: `"rule book"`

## 2. Installation
```bash
cd api
npm install
cp .env.example .env
```

## 3. Database Setup (`"rule book"` schema with space)
Use a connection string that sets search path to the schema with a space:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/creative_os?options=--search_path%3D"rule book"
```

Notes:
- Do not rename the schema.
- Existing tables (`shows_master`, `fasttv`, `shows_details`, `view_count`, `notifications`) are preserved.

## 4. Run Migrations
```bash
npx prisma migrate dev --name add_show_metadata
```

## 5. Seed Data
```bash
npx prisma db seed
```

Seed creates:
- 6 users (1 admin, 5 viewers)
- 54 shows with metadata across 6 apps
- 120+ episodes
- 30-day view snapshots per show
- shows_details sample rows
- notifications sample rows

## 6. Run Dev Server
```bash
npm run dev
```

Server runs on `http://localhost:3001`.

## 7. Run Tests
```bash
npm test
```

## 8. Environment Variables

| Variable | Type | Required | Example |
|---|---|---|---|
| `NODE_ENV` | `development \| production \| test` | yes | `development` |
| `PORT` | number | yes | `3001` |
| `DATABASE_URL` | string | yes | `postgresql://.../creative_os?options=--search_path%3D"rule book"` |
| `JWT_SECRET` | string (min 32 chars) | yes | `your-super-secret-jwt-key-minimum-32-characters-long` |
| `JWT_EXPIRES_IN` | string | yes | `7d` |
| `CORS_ORIGIN` | string | yes | `http://localhost:3000` |
| `RATE_LIMIT_WINDOW_MS` | number | yes | `900000` |
| `RATE_LIMIT_MAX` | number | yes | `100` |

## 9. Adding a New Module
1. Create folder `src/modules/<module>/`.
2. Add files:
   - `<module>.router.ts`
   - `<module>.controller.ts`
   - `<module>.service.ts`
   - `<module>.schema.ts`
3. Define Zod request schemas in `<module>.schema.ts`.
4. Implement DB/business logic in `<module>.service.ts`.
5. Keep controllers thin and return standard response envelope.
6. Register router in `src/server.ts` under `/v1/<module>`.
7. Add OpenAPI path + schema in `openapi.yaml`.
8. Add Jest + Supertest tests in `tests/`.

## 10. API Quick Reference

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/v1/auth/login` | no | Login with email/password |
| POST | `/v1/auth/refresh` | no | Refresh access token |
| GET | `/v1/auth/me` | yes | Current user |

### Shows
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/v1/shows` | viewer/admin | List shows with filters |
| GET | `/v1/shows/stats` | viewer/admin | Stats cards |
| GET | `/v1/shows/featured` | viewer/admin | Top 5 by viewership |
| GET | `/v1/shows/:id` | viewer/admin | Show detail |
| POST | `/v1/shows` | admin | Create show + metadata |
| PATCH | `/v1/shows/:id` | admin | Update show metadata |
| DELETE | `/v1/shows/:id` | admin | Delete show |

### Trends
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/v1/trends/genre-distribution` | viewer/admin | Genre pie chart data |
| GET | `/v1/trends/genre-momentum` | viewer/admin | Momentum table |
| GET | `/v1/trends/genre-timeseries` | viewer/admin | Genre area chart data |
| GET | `/v1/trends/hook-analysis` | viewer/admin | Hook ranking |
| GET | `/v1/trends/app-genre-matrix` | viewer/admin | Heatmap matrix |
| GET | `/v1/trends/app-specialization` | viewer/admin | Radar percentages |
| GET | `/v1/trends/insights` | viewer/admin | Auto insights |

### Notifications
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/v1/notifications` | viewer/admin | List notifications |
| GET | `/v1/notifications/:id` | viewer/admin | Notification detail |
| POST | `/v1/notifications` | admin | Create notification |
| DELETE | `/v1/notifications/:id` | admin | Delete notification |

## Scripts
- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run test`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:seed`
- `npm run rbac:sync`
