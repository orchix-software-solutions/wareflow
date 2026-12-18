# WareFlow

WareFlow is a self-hosted, multi-tenant inventory and operations platform for small and mid-sized businesses. One app covers products, multi-warehouse inventory, manufacturing (BOMs), purchasing, sales and settings, with role-based access control throughout.

## Features

- **Multi-tenant**: each organization's data is isolated by PostgreSQL row-level security.
- **Auth**: login, self-service registration, OTP-based password reset, JWT sessions.
- **Users & RBAC**: roles with granular permissions. Every API route is guarded and the UI hides what you can't use.
- **Item catalog**: raw materials, semi-finished goods, finished goods and consumables. Also product types, units, unit categories and specification templates.
- **Inventory**: per-warehouse stock levels. Every change goes through a single stock-movement ledger.
- **Manufacturing**: bills of materials (BOM).
- **Purchases**: suppliers, purchase orders, goods received notes (with QC checks), purchase returns.
- **Sales**: customers, quotations, sales orders.
- **Settings**: company profile, branding (logo/favicon), theme, email, configurable document ID formats.
- **Integrations**: outbound webhooks, WhatsApp notifications via Evolution API.
- **Bulk import** wizard and generated documents.

## Tech stack

| Layer        | Technology                                              |
| ------------ | ------------------------------------------------------- |
| Runtime / PM | Bun 1.3.6                                               |
| Monorepo     | Turborepo 2                                             |
| API          | Fastify 5, Zod, Swagger                                 |
| Database     | PostgreSQL 16 + Drizzle ORM                             |
| Cache        | Redis 7                                                 |
| Web          | Next.js 15 (App Router, Turbopack), React 19            |
| UI           | Tailwind CSS 3, Radix UI, Lucide, Framer Motion, Sonner |
| Data / state | TanStack Query v5, Zustand, react-hook-form, Axios      |
| Containers   | Docker Compose                                          |

## Repository layout

```
wareflow/
├── apps/
│   ├── api/          # Fastify REST API          (@wareflow/api)
│   └── web/          # Next.js frontend          (@wareflow/web)
├── packages/
│   ├── db/           # Drizzle schema, migrations, client (@wareflow/db)
│   ├── shared/       # Shared constants, permission catalog, validators (@wareflow/shared)
│   ├── types/        # Shared TypeScript types   (@wareflow/types)
│   └── config/       # Shared ESLint / TS / Prettier configs (@wareflow/config)
├── docker/           # Postgres init script and Docker notes
├── specs/            # Architecture, standards and module specs
├── docker-compose.yml
└── turbo.json
```

API modules live in `apps/api/src/modules/<module>/` as `route → controller → service → repository`, with a `validator` (Zod) and `types` file next to them.

## Prerequisites

- [Bun](https://bun.sh) 1.3.6+
- Node.js 20 (see `.nvmrc`, used by Next.js tooling)
- Docker (for Postgres and Redis), or local PostgreSQL 16 and Redis 7

## Getting started

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Set `JWT_SECRET` in `apps/api/.env` to a random string of at least 32 characters, and change the `OWNER_*` credentials.

### 3. Start infrastructure

```bash
docker compose up -d postgres redis
```

On first start, `docker/postgres/init.sql` enables the required extensions and creates the `wareflow_app` role.

### 4. Run migrations

```bash
cd packages/db && bun run db:migrate
```

Migrations run as the owner role (`MIGRATION_DATABASE_URL`). The app itself connects as `wareflow_app`, which cannot bypass row-level security.

### 5. Start the apps

```bash
bun run dev
```

| Service  | URL                        |
| -------- | -------------------------- |
| Web      | http://localhost:3000      |
| API      | http://localhost:3001/api  |
| API docs | http://localhost:3001/docs |

On boot the API runs its seeders: owner account, default roles, units, unit categories, product types, theme and branding. Sign in with the `OWNER_USERNAME` / `OWNER_PASSWORD` from `apps/api/.env`.

To load demo data:

```bash
cd apps/api && bun run seed:demo
```

## Environment variables

### API (`apps/api/.env`)

| Variable                 | Description                                                         |
| ------------------------ | ------------------------------------------------------------------- |
| `NODE_ENV`               | `development` / `production` / `test`                               |
| `HOST`, `PORT`           | Bind address and port (default `0.0.0.0:3001`)                      |
| `DATABASE_URL`           | Runtime connection, as `wareflow_app` (RLS enforced)                |
| `MIGRATION_DATABASE_URL` | Owner connection, used only for migrations                          |
| `REDIS_URL`              | Redis connection string                                             |
| `ALLOWED_ORIGINS`        | Comma-separated CORS origins                                        |
| `LOG_LEVEL`              | Pino log level                                                      |
| `JWT_SECRET`             | JWT signing secret (32+ chars)                                      |
| `JWT_EXPIRES_IN`         | Token lifetime, e.g. `1d`                                           |
| `ALLOW_DEMO_OTP`         | When `true`, `DEMO_OTP` is accepted. **Never enable in production** |
| `DEMO_OTP`               | Fixed OTP for demos                                                 |
| `OWNER_*`                | Name, username, email and password of the seeded owner account      |
| `UPLOAD_DIR`             | Local directory for uploaded files (default `uploads`)              |
| `PUBLIC_URL`             | Public base URL used to build file links                            |
| `EVOLUTION_API_URL`      | Evolution API base URL for WhatsApp                                 |
| `EVOLUTION_API_KEY`      | Evolution API key (may be empty if auth is disabled)                |
| `WEBHOOK_ALLOW_PRIVATE`  | Allow webhooks to private/local addresses (tests only)              |

### Web (`apps/web/.env.local`)

| Variable                 | Description                                              |
| ------------------------ | -------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`    | API base URL. `/api` is proxied through Next.js rewrites |
| `API_ORIGIN`             | Server-side target for the `/api` rewrite                |
| `NEXT_PUBLIC_HEALTH_URL` | Optional health-check endpoint override                  |
| `NEXT_PUBLIC_APP_NAME`   | Display name                                             |

## Scripts

Run these from the repo root:

| Command              | What it does                    |
| -------------------- | ------------------------------- |
| `bun run dev`        | Start API and web in watch mode |
| `bun run build`      | Build all apps                  |
| `bun run lint`       | Lint all packages               |
| `bun run type-check` | Type-check all packages         |
| `bun run format`     | Format with Prettier            |

Database (`packages/db`):

| Command               | What it does                             |
| --------------------- | ---------------------------------------- |
| `bun run db:generate` | Generate a migration from schema changes |
| `bun run db:migrate`  | Apply migrations                         |
| `bun run db:studio`   | Open Drizzle Studio                      |

## Testing

API tests use `bun test` against a real database:

```bash
cd apps/api && bun run test
```

`scripts/test.sh` clones the dev database into `wareflow_test`, then runs the tests as `wareflow_app` so row-level security is enforced. It needs `createdb`, `dropdb`, `pg_dump` and `psql` on your `PATH` and a local Postgres on `localhost:5432`. The suites cover auth/registration, RBAC on every route, and tenant isolation.

## Architecture notes

- **Tenant isolation**: each request sets the tenant context, and Postgres RLS policies filter every tenant table. Composite foreign keys keep cross-tenant references impossible.
- **Permissions**: the permission catalog lives in `@wareflow/shared`. Every API route declares `requirePermission(...)`, and the web uses `<Can>` / `useCan` for the same checks.
- **Stock changes**: every inventory change (GRN, returns, sales, adjustments) goes through the central stock-movement recorder, which writes the ledger and updates balances in one transaction.
- **Items**: raw, semi-finished, finished and consumable items share one `products` table, filtered by `item_category`.

More detail is in [`specs/`](specs).

## Docker

To run the full stack in containers:

```bash
docker compose up -d --build
```

See [`docker/README.md`](docker/README.md) for service details and commands.

## Contributing

1. Branch off `master`.
2. Keep `bun run lint`, `bun run type-check` and the API tests green.
3. Husky and lint-staged run Prettier on commit.
4. Use conventional commit messages (`feat:`, `fix:`, `chore:`, …).

## License

Proprietary. All rights reserved.
