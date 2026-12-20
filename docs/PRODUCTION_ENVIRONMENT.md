# Production environment checklist

No production environment is currently configured. Put values only in the relevant hosting provider's encrypted environment settings.

| Variable | Consumer | Status / guidance |
| --- | --- | --- |
| `JWT_SECRET` | Nest API | Required by current API bootstrap; use a unique random value of at least 32 characters. Rotate and never commit it. |
| `PORT` | Render API | Render supplies this. API currently binds to `0.0.0.0` and reads `PORT`. |
| `WEB_ORIGIN` | Nest API | Set exact Vercel/custom web origin(s); current API splits comma-separated values. |
| `DATABASE_URL` | Future API/Prisma | Not consumed by current API. Do not claim database is active until repository integration exists. |
| `DIRECT_URL` | Future Prisma migration job | Not consumed currently; only add if the selected Prisma/Supabase setup requires it. |
| `NEXT_PUBLIC_API_URL` | Future web API client | No current API client uses this variable. |
| AI provider keys | Existing Next server routes, as applicable | Keep server-only. AI features must remain usable when keys are absent. |
| Supabase storage credentials | Future server-side storage integration | Never expose service-role credentials to the browser. |

The local `.env` file is ignored by Git. Do not copy local development values to production without review and rotation.
