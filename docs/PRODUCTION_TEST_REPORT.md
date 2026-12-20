# Production test report

**Run date:** 20 December 2026  
**Environment:** local repository build; no cloud environment configured

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Web production build | Passed | `npm run build` completed; Next.js generated 13 static pages and listed dynamic routes. |
| API TypeScript build | Passed | `npm run api:build` completed. |
| Prisma schema validation | Passed | Validated with a build-only placeholder URL; no DB connection. |
| API/local-store regression suite | Passed | `npm run test:api:allure`: 222 tests passed against its isolated JSON test store. |
| PostgreSQL connection | Not run / blocked | API supports Prisma/PostgreSQL with `DATABASE_URL`, but no cloud DB is configured. |
| Registration and recovery | Not verified | Nest API exposes login only; no production identity configuration. |
| Multi-user synchronization | Not verified | Web records are browser-local; UI does not call Nest API for business data. |
| Tenant isolation against database | Not run | No database-backed tenant runtime. Existing API-level workspace checks do not protect browser-local modules. |
| Cloud file storage | Not run | No provider integration or project configured. |
| Public routes/mobile on deployment | Not run | No deployed URL exists. |
| CI workflow | Added; GitHub-hosted run blocked | `.github/workflows/ci.yml` checks Prisma schema, web typecheck/build, API build, and the isolated API regression suite. GitHub reports the account is locked due to a billing issue, so the job did not receive a runner. |
| Provider deployment workflow | Not configured | No Vercel, Render or Supabase project is connected. |

## Conclusion

Local build and API database foundation checks are good. Production SaaS acceptance is **blocked** by the architecture gaps listed in `PRODUCTION_READINESS_REPORT.md`. No public deployment or cloud test is claimed.
