# SaaS security status

## Present controls found

- NestJS applies Helmet and configures CORS.
- The API requires a JWT for dashboard and entity routes, validates inputs with Zod, checks workspace IDs, and applies a role/entity write matrix.
- Password verification in the API uses Node `scrypt` and constant-time hash comparison.
- API bootstrap refuses to start without a sufficiently long `JWT_SECRET`.
- File type/size checks and UI-level permissions exist in parts of the browser application, but browser-local controls are not a server authorization boundary.

## Production gaps

- There is no unified API-backed auth path from the web app, and the API only exposes login. Registration, recovery, invitations and session revocation are not implemented in that API.
- Shared web business records are not protected by API-side RBAC because they remain in browser storage.
- The API's JSON-file persistence is not suitable for multi-instance cloud deployment and has no database transaction/tenant durability guarantees.
- Rate limiting and deployment-tested CORS/origin policies were not found in the current API bootstrap.
- No private cloud object storage or tenant-scoped storage policy is configured.
- No production audit/alerting, backup orchestration, incident response, or independent security review is verified.

## Handling rules

- Never place secrets in source control, screenshots, issue comments, or `NEXT_PUBLIC_*` variables.
- Use synthetic demo records only; do not load confidential PTCL/customer data into a public demo.
- Keep a staging environment separate from production and test cross-tenant denial before public signup.
- Treat deployment as blocked until authentication, tenant isolation and persistent storage are enforced on the server.
