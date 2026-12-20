# Deployment guide (blocked pending SaaS implementation)

The production deployment target requested is Vercel (web), Render (NestJS API), and Supabase (PostgreSQL and potentially object storage). Prisma-backed API persistence is now implemented, but no Supabase database has been provisioned or verified. The web UI still uses browser storage and is not connected to the API, so deploying now would not satisfy shared persistence or cross-device access for the existing modules.

## Target provider settings (after blockers are resolved)

### Vercel web

- Import the GitHub repository and select `apps/web` as the application root (confirm against the provider's monorepo settings).
- Build command: `npm run build --workspace apps/web` from repository root, or the equivalent Vercel workspace command.
- Configure the public API base URL only after the web API client exists.
- Add no database, JWT, AI, or service-role secrets as `NEXT_PUBLIC_*` variables.

### Render API

- Create a Node web service rooted at the repository root so workspace dependencies resolve.
- Runtime: Node 22.12+ (required by Prisma 7.10).
- Build command: `npm ci && npm run api:build` (the build generates the Prisma client).
- Start command after production persistence is implemented: `node apps/api/dist/main.js` with provider-injected `PORT`; current package start script loads the local root `.env` file and should be replaced for cloud deployment.
- Set `WEB_ORIGIN` to the exact production web origin and set high-entropy private auth/database secrets through Render's secret environment UI.
- Add health/readiness checks only after health reports dependency state correctly. The current health endpoint reports local-file storage and is not a PostgreSQL readiness check.

### Supabase

- Create a separate staging project first.
- Apply the committed Prisma migration to staging before connecting public traffic.
- Configure Storage only after tenant-scoped authorization and private file policies are implemented.

## Release gate

Do not expose the current app as a production SaaS until the API is the shared source of truth for business records, authentication is consistent across web/API, tenant isolation is tested, private file access is enforced, and staging smoke tests pass. Provider signup, project authorization, secrets, production migration approval, and domain selection require the account owner.

## Current status

- Public frontend URL: **not deployed**
- API URL: **not deployed**
- PostgreSQL: **API integration implemented; no cloud database configured or verified**
- Cloud file storage: **not configured**
- CI/CD: **not configured**
- Web/API builds: passed locally on 20 December 2026
