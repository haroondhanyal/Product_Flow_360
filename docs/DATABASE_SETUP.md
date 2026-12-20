# Database setup status and plan

## Current repository state

The API now has a Prisma schema/client and uses PostgreSQL for login, dashboard reads and entity CRUD when `DATABASE_URL` is set. Without it, local development falls back to JSON. Production API startup refuses to run without the database URL. The browser UI still does not use the API as its business-data source, so this API work does not provide shared persistence for the complete web product.

## Intended production setup

1. Create a Supabase project in the intended region and keep its database credentials private.
2. Apply the versioned migration from `apps/api/prisma/migrations` with `npm run migrate --workspace apps/api` after setting the provider's `DATABASE_URL` in the environment.
3. Use a pooled connection URL for the long-running API service when required by the selected Supabase plan; retain a direct URL for schema migrations if the provider recommends that split.
4. Apply versioned migrations from CI or a controlled release job. Do not run destructive schema changes against production without a reviewed backup/restore plan.
5. Verify a real authenticated create/read/update flow and workspace-isolation tests against a non-production database before promoting.
6. Configure backups/retention and test restoration. A free tier may have limits or no production-grade recovery guarantees; verify current plan terms in the provider dashboard.

## Environment variable names to add only after implementation

These provider settings are required but are not configured in the current environment:

```text
DATABASE_URL=<private pooled PostgreSQL URL>
DIRECT_URL=<private direct PostgreSQL URL for migrations, if needed>
```

Do not commit actual values. Supabase connection and pooler options vary by deployment/runtime; follow the project dashboard's current connection instructions. Prisma 7.10 uses `@prisma/adapter-pg` for runtime PostgreSQL connections.

## Data migration warning

Existing browser storage is split across module-specific keys and may contain user-created data on individual devices. There is no current central export/import migration into the API database. Preserve any valuable local demo data using each module's available export before replacing local persistence. Do not assume the API JSON file contains the browser UI's records.
