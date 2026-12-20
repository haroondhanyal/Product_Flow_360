# Local API operations

The backup and restore commands in this guide operate only on the standalone NestJS API JSON development file. When `DATABASE_URL` is configured, the API uses Prisma/PostgreSQL instead; use provider-managed backups and a tested PostgreSQL restore process for that environment. The web application continues to store its product data in browser storage; neither API backup method includes browser-local records, browser IndexedDB attachments, or the separate project-invitation store.

## Create a backup

Stop the API before copying a store when possible, then create a new backup path. Existing backups are never overwritten.

```sh
npm run backup --workspace apps/api -- .data/backups/pf360-2026-11-29.json
```

Set `LOCAL_DATA_FILE` when the API uses a non-default file. The command validates the version and required collections before writing the backup.

## Restore a backup

Review the backup and stop API writers first. Restore requires an explicit `--confirm` argument, validates the source, saves the existing live store beside it as a timestamped `.pre-restore-…json` file, then atomically replaces the configured store.

```sh
npm run restore --workspace apps/api -- --confirm .data/backups/pf360-2026-11-29.json
```

Restart the API and verify `/health`, sign-in, workspace summary and representative records after restore. Keep another copy off the host for disaster recovery. The supplied scripts do not encrypt data, schedule backups, upload them off-host, or provide point-in-time recovery. Configure those controls in the deployment environment before production use.

## API role write matrix

The API checks role, entity and workspace on every create/update request. Super Admin and Admin can write every supported entity. Project Manager and Product Manager can write project/RFC/requirements/release/approval/risk collaboration data. QA Lead can write test, defect, document, link and approval records. QA Engineer can write test, defect, document and link records. Developer can write test runs, defects, documents and links. Viewer is read-only. Review this policy with product owners before real users or production data are connected.
