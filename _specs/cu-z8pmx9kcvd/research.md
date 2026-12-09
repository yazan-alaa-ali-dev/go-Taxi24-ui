---
ticket: cu-z8pmx9kcvd
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-19
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvd"
  github: ""
---

# Research — 10 · Harden debug retention

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-19.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/chatstorage/sqlite_repository.go` | Owns `message_debug`: the payload cap of **256 KiB** (`:2312`), `SetMessageDebug` (which always writes `created_at` explicitly), the migration list (**ending at 47**), and `InitializeSchema`'s version loop (`:2585-2598`) — which is why re-running an older migration set is a no-op rather than a re-run. |
| `src/infrastructure/chatstorage/sqlite_repository_debug_test.go` | `TestMessageDebugSchemaIsAppendedNotEdited` **pins the migration count at 47**. Any new migration fails it. |
| `src/infrastructure/chatstorage/` (workers) | `ListDueChatwootForwardEvents` — the existing precedent for comparing a bound `time.Time` with plain `<`. |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | Every `IChatStorageRepository` method must be mirrored here; a deployment-wide method needs a name that makes the missing device scope unmissable at the call site. |
| `src/cmd/rest.go` | The registration order this ticket depends on: `/statics` (`:61`), `/health` (`:75`), the Chatwoot webhooks (`:96`, `:99`) — **all pre-auth**; basic auth at `:113`; `apiGroup.Group("", middleware.DeviceMiddleware(dm))` at **`:145`**; the Chatwoot routes at `:151-156`; and the SIGTERM path that closes `chatStorageDB` at `:206-210`. |
| `src/middleware/device.go` | `:21` carries an explicit `path == "/"` escape hatch — direct evidence that the middleware at `:145` leaks onto routes registered after it. |
| `src/middleware/timeout.go` | `DefaultRequestTimeout` is **45s** (`:12`). |
| `src/cmd/helpers.go` | `:27`, `:77` — both existing background workers start through a shared helper, one behind a `sync.Once`. The pattern a third worker must follow. |
| `src/cmd/root.go` | `:71` sets `time.Local = time.UTC`; the numeric-setting binding idiom at `:148-152` and `:206-215`; and `:851`, where `InitializeSchema()`'s error is **discarded**. |
| `src/ui/rest/agent.go` | Ticket 08's posture: `actor=%q` from `basicauth.UsernameFromContext` (`:44`, `:83`), and the refusal-without-credentials stance this ticket reuses. |
| `src/pkg/sqlite/sqlite_cgo.go` | `:23` — the 30 s `_busy_timeout` that a long write transaction would exhaust for every concurrent writer. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Where the retention setting lands. Every other name here is prefixed `APP_`/`WHATSAPP_`/`CHATWOOT_`/`AGENT_`. |
| `docs/openapi.yaml`, `readme.md` | The documentation surfaces; an unlisted file cannot be touched under IM-4. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, `.github/workflows/*` | **Deployment runtime files — read only; never modified** (CON-3, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — one new repository method, one new migration (an index), and a
  sweeper living beside the table it maintains.
- **`cmd`** — one setting, one flag, one validator, one worker start point shared
  by both server modes, and one route registration.
- **`ui/rest`** — one admin route.
- **Explicitly not affected:** messages, chats, media, and every other table.
  `message_debug` declares **no foreign key**, nothing references it, no trigger
  exists, and `PRAGMA foreign_keys` is off in production — so AC-5 holds
  *structurally*, not only by test.

## Available validation commands  <!-- RS-3 -->

Run from `src/`:

```
go build ./...
go vet ./...
go test ./infrastructure/chatstorage/... ./ui/rest/... ./cmd/...
go test ./...            # compared against the same command on the parent branch
```

**Environment caveat:** this machine has `CGO_ENABLED=0` and no gcc, so the mattn
driver is a stub and **every** SQLite-backed test in the repository fails on it —
pre-existing. The SQLite-backed tests must therefore be run under `-tags purego`
(the modernc driver), which has the side benefit of proving the timestamp binding
and the index plan hold on the **second** driver the repo supports.

## Risks & unknowns  <!-- RS-4 -->

1. **An unbounded `DELETE … WHERE created_at < ?` does not satisfy NFR-1.** The
   index makes *finding* rows cheap; it does not bound the **write**. SQLite has
   one writer, and the first sweep after upgrade deletes the **entire backlog** —
   the table has never been pruned since migration 44 — in one transaction,
   behind which every concurrent write queues on the 30 s busy timeout and then
   fails with `database is locked`. It also forces the WAL to hold every dirty
   page of the delete in one commit: on a table whose payload cap is 256 KiB,
   a multi-hundred-MB WAL spike — the opposite of the disk goal.
2. **`DELETE … LIMIT` is unavailable.** mattn does not compile
   `SQLITE_ENABLE_UPDATE_DELETE_LIMIT`, so batching must go through
   `WHERE rowid IN (SELECT rowid … LIMIT ?)`.
3. **Route placement is not a group binding in Fiber v3.**
   `apiGroup.Group("", middleware.DeviceMiddleware(dm))` at `:145` installs the
   middleware **for every route registered after it**. A deployment-wide route
   registered "on `apiGroup`" would still traverse it and answer
   `400 DEVICE_ID_REQUIRED` on any deployment with no resolvable default device.
4. **The pre-auth section is a live hazard.** `/health`, `/statics` and the
   Chatwoot webhooks sit above basic auth; a destructive route landing there by
   accident is an **open delete endpoint**.
5. **The existing numeric-binding idiom defeats AC-7.** Every numeric setting
   uses `if viper.IsSet(k) { if n := viper.GetInt(k); n > 0 { … } }` — with that
   guard, `0`, `-1` and `abc` (which `GetInt` casts to 0) never reach the config
   variable and the startup error never fires.
6. **A run guard only works on a shared instance.** A handler that builds its own
   sweeper makes the concurrency test pass in a unit test while the criterion
   **silently fails in production**.
7. **Running the manual sweep on the request context is wrong.** If the 45 s
   deadline reaches `ExecContext` the statement is interrupted and the whole
   delete rolled back — repeated manual calls never making progress.
8. **A `Fatalf` on any invalid value turns a typo in one non-critical knob into a
   crash loop with WhatsApp relaying stopped.**
9. **No actor would be recorded for a destructive admin action**, though ticket
   08 already established the pattern.
10. **CSRF.** `POST` with no body and no custom header is a "simple request", so
    an auto-submitting form on an attacker page replays the browser's cached
    basic-auth credentials.
11. **A `context.Background()` worker could fire a DELETE at a closed pool during
    shutdown**, since SIGTERM closes `chatStorageDB`.
12. **Sweeping immediately at worker start stacks a large delete on top of the
    new index build, device reconnects and history sync** — all on the same
    SQLite file.
13. **`InitializeSchema()`'s error is discarded**, so a failed index migration
    would be silent and the sweep would degrade to a full scan forever.
14. **`DEBUG_RETENTION_DAYS` would be the only unprefixed setting** in the file,
    and reads as related to the unrelated `APP_DEBUG` log-level flag.
15. **A plan-shaped assertion is planner-dependent** and can fail a correct
    implementation.
16. **Timestamp comparison is driver-specific.** Two facts bound it: `time.Local`
    is pinned to UTC so every driver-written value carries `+00:00` and
    lexicographic order is chronological; and the column's
    `DEFAULT CURRENT_TIMESTAMP` shape (no offset suffix) sorts *below* an equal
    offset-suffixed value — so such a row could only be deleted **marginally
    early**, never retained past its window. That is the safe direction for a
    hardening ticket, and no such row exists today anyway.
17. **Any `APP_BASIC_AUTH` account can trigger a deployment-wide purge** — the
    credential list is flat, with no roles.
18. **The manual trigger is REST-only**, so MCP mode gets the scheduler alone.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **How is the delete bounded?** → At most `limit` rows per call via a
   rowid sub-select, each its own short transaction, with the sweeper looping and
   **pausing between batches** until the table is drained.
2. **Where is the route registered?** → After basic auth (`:113`) and **before**
   the device middleware (`:145`), beside `InitRestDevice`/`InitRestAppInfo` —
   the file's existing home for non-device-scoped routes.
3. **How is the setting bound so AC-7 can fire?** → Bind unconditionally once the
   key is set, and let the validator reject it. Non-numeric input is rejected by
   parsing the **raw string**, not by being silently coerced to 0 and reported as
   "0".
4. **Is the startup failure unconditional?** → No: it fires only when the
   operator actually **set** the key. An unset key keeps the 30-day default and
   can never abort startup.
5. **How is the run guard shared?** → `cmd` constructs exactly **one** sweeper
   and injects that pointer into both the worker and the handler — the shape the
   Chatwoot handler already uses.
6. **What context does the manual run use?** → Its own deadline derived from
   `context.Background()`, so a client disconnect cannot discard committed work;
   and it reports whether the table was drained.
7. **How is CSRF addressed?** → The endpoint requires
   `Content-Type: application/json` **and** a `{"confirm":true}` body. The content
   type forces a CORS preflight a cross-origin credentialed request cannot pass
   (the CORS config sends no `Allow-Credentials`); the flag makes the intent
   explicit at the call site.
8. **Is the scheduled sweep capped per run?** → **No.** With a paced batch loop
   the writer lock is released between every batch, so an uncapped scheduled run
   already yields continuously — and a cap would leave a large backlog draining
   at cap-per-hour for days. The manual path keeps a deadline; the worker drains.
9. **Is the manual run detached with a 202?** → **No.** AC-6 requires it to
   *report what it deleted*, which a detached run cannot.
10. **Is `VACUUM` run after a sweep?** → **No**, and the lens agreed: a whole-file
    rewrite under an exclusive lock is a far worse stall than the one being
    removed. Documented instead.
11. **Are timestamps normalised on write, or compared via `datetime()`?** → **No**
    — `datetime(created_at)` defeats the index this same ticket adds, and
    rewriting existing rows is outside scope. The residual risk is bounded and
    points only in the safe direction; the invariant is recorded in the migration
    comment and pinned by a test.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- Two facts were verified here rather than assumed, and both changed the design:
  the Fiber v3 middleware-installation semantics at `cmd/rest.go:145`, and the
  numeric-binding guard that would have silenced AC-7.
