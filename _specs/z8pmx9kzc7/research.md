---
ticket: z8pmx9kzc7
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc7"
  github: ""
---

# Research — 16 · Add the account layer above devices

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-25.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/chatstorage/sqlite_repository.go` | 3 600 lines. Holds the append-only, **index-positional** migration list and `runMigrationsAtomically` (`:3039`) — on PostgreSQL the whole pending batch runs in **one transaction**, so a single unportable statement means the server does not boot. Also holds the three explicit device `SELECT` lists that decide whether a new column is visible at all. |
| `src/infrastructure/chatstorage/dbhandle.go`, `debug_retention.go` | The package's own precedent: **one concern per file**, not more of the 3 600-line repository. |
| `src/domains/chatstorage/chatstorage.go` | `DeviceRecord`, and the existing `ChatwootDeviceConfig` whose `AccountID` field means a **Chatwoot** account — the name collision this ticket must avoid. |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | Every repository method needs a delegating twin here. |
| `src/infrastructure/whatsapp/webhook_forward.go` | `:101` → `getWebhookConfigForDevice` → `:170`, and `agent_bridge.go:404` — the call chain that reaches `GetDeviceRecordByJID` **on the per-event path**. The call site is the indirection `getDeviceRecordForTest`, which is why a naive grep reports zero callers. |
| `src/ui/rest/agent.go` | `:53` — the repo's existing answer to "what happens with no credentials configured": *reject the request*. `:83` — the audit-actor precedent (`basicauth.UsernameFromContext`). |
| `src/cmd/rest.go` | `:103-113` — basic auth is a flat `user:secret` list with **no per-credential scope**. `:146-152` — the `Group("", …)` middleware-leak hazard, documented at length in the file itself. `headerDeviceGroup` is what the account routes must be mounted **above**. |
| `src/usecase/` | Every usecase is a **file** in the flat `package usecase` (`device.go`, `agent.go`, …); a subdirectory package would be the only one of its kind. |
| `src/validations/AGENTS.md` | `:22` — validators use ozzo + `ValidateStructWithContext`, one per request DTO. |
| `src/infrastructure/chatstorage/AGENTS.md` | `:15` says "currently 29 migrations" — **already stale** before this ticket. |
| `src/infrastructure/chatstorage/migrations_dialect_test.go` | Its live-server case asserts the whole list applies, re-applies as a no-op, and leaves `schema_info` at `len(getMigrations())` — a **self-tracking** count assertion that needs no edit but must be in the run. |
| `docs/openapi.yaml` | `/agent/debug/toggle` at `:2428` and `/devices` at `:397` are both documented, so documenting new routes is a real convention, not an assumption. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Considered as a home for the token-reference prefix and deliberately **left out of this ticket** (see open question 6). |
| `.claude/project-config.yaml` | Profile `go-source`. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the three workflows | **Deployment runtime files — read only; never modified** (CON-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — eleven migrations, seven `DeviceRecord` fields, an `Account` row
  struct, eight repository methods, and the wrapper twins.
- **domain / usecase / validation / REST** — a new `domains/account`, one usecase
  file, one validation file, one thin handler file, one middleware.
- **`cmd`** — one usecase global and one guarded route group.
- **Deliberately not affected:** every send, receive and webhook path;
  `POST /devices`; `SaveDeviceRecord`; the device manager. **No runtime path
  reads any new column in this ticket.**

## Available validation commands  <!-- RS-3 -->

```
go build -C src ./...
go vet -C src ./...
go test -C src -tags purego ./...
CHAT_STORAGE_TEST_POSTGRES_URI=… go test -C src -tags purego ./infrastructure/chatstorage/...
```

This host has no cgo toolchain, so `go-sqlite3` compiles to a stub and `purego`
(modernc) is required for the SQLite suite to run for real. **Baseline at the
branch point: one pre-existing failure, `TestResolveDocumentMIME`** — the same
one ticket 14 recorded.

The PostgreSQL run is not optional here: the single highest risk is a migration
SQLite accepts and PostgreSQL rejects. Verified target: `postgres:16`.

## Risks & unknowns  <!-- RS-4 -->

1. **One unportable statement stops the server from booting**, not "a migration
   fails" — because the whole pending batch is one transaction on PostgreSQL.
2. **A migration that lands without the visibility work looks like it worked**
   and reads back zero values. This is a verification item, not a detail.
3. **The migration list is index-positional and append-only**, so after a revert
   `schema_info` still reads the new count — and **re-landing with any edit to
   those statements would be a silent no-op** on any database that already
   migrated.
4. **The account layer will be read as tenancy.** It is not: basic auth is flat,
   and any authenticated caller can act on any account. Tickets 17–20 are the
   direct consumers of that misreading.
5. **A blank `account_id` reaching SQL operates on the whole `''` fleet** — a
   land-grab primitive if only the handler guards it.
6. **The token-reference allowlist prefix is itself a hole.** A prefix of `"D"`
   reaches `DB_URI`; a prefix of `"A"` reaches `APP_BASIC_AUTH`. And a resolver
   that takes an arbitrary string can be handed a reference obtained elsewhere.
7. **`os.Getenv` on an unset name yields `""`, not an error** — a silent empty
   token. (And `os.Getenv` is case-insensitive on Windows, so the reference regex
   must not be relaxed later.)
8. **A 503 guard copy-pasted into each handler fails open on the next route** —
   and ticket 20 adds a sixth route on this exact prefix.
9. **`Group("", …)` leaks middleware onto every later route.** The file documents
   this hazard; a **non-empty** prefix is path-scoped and does not.
10. **Panicking with a driver error leaks schema and values** through the
    recovery middleware.
11. **A 503 refusal is indistinguishable from an outage** — `/health` also
    answers 503.
12. **`priority` has no stated direction**, and the default `100` collides with a
    generated `(i+1)*10` ordering.
13. **Two companion slots legitimately share one `jid`**, so a unique index there
    would break a real configuration.
14. **`GetDeviceRecordByJID` is on the per-event path** — today every forwarded
    event costs two **unindexed** scans of `devices`. A grep for callers misses
    it because of a test indirection.
15. **The migration batch takes ACCESS EXCLUSIVE + SHARE on `devices`** for its
    whole transaction, and `CONCURRENTLY` is neither possible nor needed inside
    one.
16. **`ListAccounts` without `ORDER BY`** returns PostgreSQL heap order, which
    shifts after an `UPDATE`.
17. **An oversized order list rejected *inside* the transaction** does work that
    a request validator could refuse for free.
18. **Zero-caller artefacts pulled forward from ticket 20** would be dead code
    shipped early.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **Reject the request or refuse to mount (AC-23)?** → **Reject**, following the
   `/agent/debug/toggle` precedent — and with **one middleware mounted once** on
   a path-scoped `Group("/accounts", …)`, not five copies. A test pins that a
   route registered *after* the group does not inherit the guard.
2. **Where does the usecase live?** → `src/usecase/account.go`, a file in the
   flat package, because that is the repo idiom. AC-21's actual requirement —
   the handler never touches `IChatStorageRepository` — holds either way.
   Recorded as a deliberate deviation rather than a silent one.
3. **How is the token reference made safe?** → **One door.** The column is never
   selected on any read path; the only statement that reads it lives inside
   `ResolveAccountMetaToken(accountID)`, which selects, re-validates against the
   allowlist, and calls `os.LookupEnv` — all in one function. A caller cannot
   hand it a reference obtained elsewhere, so "enforced on read and resolve"
   holds **by construction**. The prefix itself is validated (`^[A-Z][A-Z0-9_]*_$`,
   ≥ 6 chars), and the reference must be strictly longer than the prefix.
4. **Is the environment enumerated at boot into an allowlist set?** → **No.**
   That freezes the environment at boot and breaks a deployment that sets a
   variable later; a validated prefix plus a validated reference closes the same
   hole.
5. **Does attach assign a priority?** → **No** — AC-15 says attach never sets
   priority. The direction is stated instead (**lower = tried first**), and the
   residual collision is documented: a device attached after an ordering keeps
   100 and the operator re-runs the order call, which requires the complete list
   anyway.
6. **Does the prefix get a config global and a CLI flag?** → **No.** It is a
   package default overridable by one environment variable; a CLI flag would leak
   into `ps` and nothing varies it.
7. **Is an index added for `WHERE account_id = ?`?** → **No** — AC-1 fixes the
   migration set and AC-26 pins the resulting count, so a twelfth migration would
   contradict the criterion it is meant to serve. The scan is over tens of rows
   on an operator-triggered path. **Ticket 19 owns that index**, and the cost is
   stated rather than hidden.
8. **Does a "detach" or an expected-current-account parameter ship?** → **No.**
   Attach is defined as `{ device_id }` only, and a detach endpoint is out of
   scope. Attach is audit-logged instead.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- One premise was checked and **found wrong** here: the claim that the two new
  `devices` indexes serve a query with no production callers. The call chain runs
  through `webhook_forward.go` and `agent_bridge.go` on the per-event path; the
  grep missed it because of a test indirection.
