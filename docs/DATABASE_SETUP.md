# Database setup status and plan

## Current repository state

The API uses a JSON file via `apps/api/src/local-store.ts`. `apps/api/migrations/001_initial.sql` is a PostgreSQL bootstrap script, but the runtime does not connect to PostgreSQL and there is no Prisma schema in the repository. The browser UI does not use the API as its business-data store. Setting `DATABASE_URL` alone would not change either fact.

## Intended production setup

1. Create a Supabase project in the intended region and keep its database credentials private.
2. Implement and review the Prisma schema, migrations, and API repository layer before pointing production traffic at the database.
3. Use a pooled connection URL for the long-running API service when required by the selected Supabase plan; retain a direct URL for schema migrations if the provider recommends that split.
4. Apply versioned migrations from CI or a controlled release job. Do not run destructive schema changes against production without a reviewed backup/restore plan.
5. Verify a real authenticated create/read/update flow and workspace-isolation tests against a non-production database before promoting.
6. Configure backups/retention and test restoration. A free tier may have limits or no production-grade recovery guarantees; verify current plan terms in the provider dashboard.

## Environment variable names to add only after implementation

The current application does **not** consume these as an active database integration. They are design targets, not configured functionality:

```text
DATABASE_URL=<private pooled PostgreSQL URL>
DIRECT_URL=<private direct PostgreSQL URL for migrations, if needed>
```

Do not commit actual values. Supabase connection and pooler options vary by deployment/runtime; follow the project dashboard's current connection instructions.

## Data migration warning

Existing browser storage is split across module-specific keys and may contain user-created data on individual devices. There is no current central export/import migration into the API database. Preserve any valuable local demo data using each module's available export before replacing local persistence. Do not assume the API JSON file contains the browser UI's records.
