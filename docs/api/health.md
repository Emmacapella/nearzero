# Health

Whether Nearzero is up, which version it runs, and whether its database answers. This is the address for an uptime monitor.

Conventions (errors, `Cache-Control: no-store`) are those of [identity.md](identity.md).

## Who may do what

| Action | Who |
| --- | --- |
| Read the health of Nearzero | Anyone: no sign-in and no workspace |

## Endpoint

The addresses here are whole: the second one is outside `/api/v1`.

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/v1/health` | | `{ status, version, checks: { database } }`: 200 with `status: "ok"` and `database: "ok"` when the database answers, 503 with `status: "degraded"` and `database: "unreachable"` when it doesn't |
| `GET /api/health` | | The same answer. Point uptime monitors here, at the console's address: `https://<your console>/api/health` |

- The control plane asks its database `select 1` and waits at most 2 seconds, so a process that runs without its database isn't reported as healthy.
- `version` is the version that answered.
- The answer is never cached (`Cache-Control: no-store`) and says nothing about any workspace, service or person.

When all is well:

```json
{ "status": "ok", "version": "1.4.17", "checks": { "database": "ok" } }
```

When the database doesn't answer, with status 503:

```json
{ "status": "degraded", "version": "1.4.17", "checks": { "database": "unreachable" } }
```

When the console runs but can't reach the control plane within 5 seconds, `/api/health` answers for it, with status 503 and no version:

```json
{ "status": "unreachable", "checks": { "control": "unreachable" } }
```

## Code map

`apps/control/src/app.ts` (both routes), `databaseIsReachable` in `apps/control/src/db/database.ts`, `healthResponseSchema` in `packages/shared/src/http.ts`, and the console's own `/api/health` in `apps/console/src/pages/api/health.ts`. Tests: `apps/control/test/app.test.ts`.
