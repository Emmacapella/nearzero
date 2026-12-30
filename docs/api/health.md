# Health

Whether the control plane is up, which version it is running, and whether its database answers. This is the address uptime monitors point at. The [conventions](README.md#conventions) apply, except that this endpoint needs no sign-in.

## Who may call it

| Action | Who |
| --- | --- |
| Check the control plane's health | Anyone; no sign-in and no workspace |

## The endpoint

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /health` | — | `{ status, version, checks: { database } }`: `200` with `status: "ok"` and `database: "ok"` when the database answers, `503` with `status: "degraded"` and `database: "unreachable"` when it does not |
| `GET /api/health` | — | The same answer at the API's own address |

- The check is a real one, not just that the process is alive: the control plane asks its database to answer `select 1` and waits at most 2 seconds. If the database does not answer in time, the endpoint answers `503` rather than reporting the control plane healthy.
- `version` is the version of the control plane that answered, for example `"1.4.17"`.
- The answer is never cached: it carries `Cache-Control: no-store`, so a monitor always sees the control plane as it is now.
- Nothing is read from or stored in any workspace, and the answer says nothing about any workspace, service or user.

A healthy control plane answers:

```json
{ "status": "ok", "version": "1.4.17", "checks": { "database": "ok" } }
```

When its database does not answer, the same address answers `503`:

```json
{ "status": "degraded", "version": "1.4.17", "checks": { "database": "unreachable" } }
```

## Code map

The routes and the database check are in `app.ts` (`databaseIsReachable`); the answer's shape is `healthResponseSchema` in `schemas.ts`. Covered by `app.test.ts`.
