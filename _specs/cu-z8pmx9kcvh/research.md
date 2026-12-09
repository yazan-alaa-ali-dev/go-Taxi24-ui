---
ticket: cu-z8pmx9kcvh
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-22
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvh"
  github: ""
---

# Research — 14 · Migrate chat storage to PostgreSQL

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. The
> plan's own opening says three obstacles "were measured in the code before this
> plan was written" — that measurement is what this file records. It does not
> claim a `/research` command ran on 2026-08-22.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/chatstorage/sqlite_repository.go` | **3307 lines, 193 statements, every one in `?` form.** `lib/pq` requires `$N`. Also holds: the six `UPDATE`-then-`INSERT` upserts; `storeMessageEditExec`'s `INSERT … SELECT ?,?,…`; three boolean/integer comparisons (`is_read = 0`, `enabled = 1`, `archived` bound as `1`/`0`); the bare `LIKE` chat-name search; the `ON CONFLICT` idiom **already used** at `:926`, `:2416` and `:2695`; the ad-hoc `execer` interface at `:1969`; and `runMigration`, which commits **per migration**. |
| `src/cmd/root.go` | `initChatStorage()` at `:999` opens `sqlite.DriverName` **unconditionally** and always applies SQLite pragmas via `sqlite.FormatChatStorageURI`. `InitializeSchema`'s failure is `logrus.Errorf` and startup **continues** (`:1065`). `cobra.OnInitialize(initEnvConfig, initApp)` runs for **every** subcommand. |
| `src/config/settings.go` | `:101` — `ChatStorageURI` is a constant with **no** entry in `initEnvConfig()`, so source is the only way to set it. |
| `src/pkg/sqlite/` | `DriverName`, `FormatChatStorageURI`, and the pragma application that must become SQLite-only. |
| `src/infrastructure/chatstorage/` (Chatwoot queue) | `ListDueChatwootForwardEvents` — select-then-delete with **no claim**. On one SQLite file two workers cannot race; on a shared database every due event is forwarded once **per instance**. |
| `src/infrastructure/chatwoot/pgimport` | Already speaks PostgreSQL and owns its own connection — explicitly out of scope. |
| `src/infrastructure/chatstorage/*_test.go` | Several pin SQLite directly: `sql.Open("sqlite3", …)` in the edit test (which cannot run under `purego`), and `EXPLAIN QUERY PLAN` / `sqlite_master` assertions that have no PostgreSQL meaning. |
| `database.go` (`:37`) | An existing URI-detection routine this ticket's detector must either match or consciously diverge from. |
| `.env.example` (`:13`) | Carries a warning about echoing a URI in an error — directly relevant to the unsupported-URI abort message. |
| `src/views/` | Must remain untouched (AC-13). |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Pool constants, and the `ChatStorageURI` binding gap. |
| `.env.example` | Documentation of the new URI form and the migration variables. In scope. |
| `docs/chat-storage-postgresql.md` | To be created — the operator note. `docs/` alone is not an unambiguous "Files to change" entry under IM-4. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the three workflows | **Deployment runtime files — read only; never modified** (CON-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **New `pkg/dbdialect`** — detection, rebinding, driver name.
- **`infrastructure/chatstorage`** — a rebinding handle, the statements rebinding
  **cannot** fix, dialect-aware DDL, and the queue claim.
- **`cmd`** — the env binding, the dialect branch, pool tuning, the backend log,
  the schema-failure behaviour, and a new operator command.
- **Untouched by constraint:** every API response shape, `src/views/`, the
  whatsmeow session store, and the Chatwoot pg importer.

## Available validation commands  <!-- RS-3 -->

```
go build ./...                      # and -tags purego
go vet ./...                        # and -tags purego
go test -tags purego ./...          # the full suite on SQLite (the default path)
CHAT_STORAGE_TEST_POSTGRES_URI=… go test -tags purego ./infrastructure/chatstorage/... ./pkg/dbdialect/...
```

This environment builds with `CGO_ENABLED=0`, so `-tags purego` is required for
the SQLite-backed tests — pre-existing. **If no PostgreSQL instance is reachable
the run must be recorded as _skipped_ in `verify.md`, not claimed as passed.**

## Risks & unknowns  <!-- RS-4 -->

1. **Rebinding is syntax only.** The valuable part of the investigation is the
   list of things it *cannot* fix — each of which is a real defect that would
   otherwise ship:
2. **Untypable SQL.** `storeMessageEditExec` writes `INSERT … SELECT ?,?,…`.
   PostgreSQL infers parameter types from the target columns of a `VALUES` list
   but **not** through a `SELECT`, so the rebound statement is syntactically
   valid and dies at runtime with `could not determine data type of parameter $1`
   — on the **edit hot path**.
3. **Lost-update races.** Six sites do `UPDATE`, check `RowsAffected() == 0`,
   then `INSERT`. One SQLite file serialises that; a shared database — the entire
   point of this ticket — lets two instances both see 0 and both insert. One
   takes a unique violation, and inside `StoreMessagesBatch` that violation
   **aborts the whole history-sync transaction**.
4. **DDL.** `BLOB` and `INTEGER PRIMARY KEY AUTOINCREMENT` do not exist in
   PostgreSQL, and `BOOLEAN NOT NULL DEFAULT 1` is rejected. Migration 44 already
   documents the last of these.
5. **Silent type mismatches.** Three boolean-vs-integer comparisons SQLite
   accepts and PostgreSQL rejects; and two `INTEGER` columns are `int4` on
   PostgreSQL while holding 64-bit values (`file_length` is written from a proto
   `uint64`).
6. **Semantics drift.** `LIKE` is ASCII-case-insensitive on SQLite and
   case-**sensitive** on PostgreSQL, so chat-name search would silently change
   behaviour.
7. **Concurrency the storage change newly permits.** The Chatwoot forward queue
   has no claim — a customer-visible duplicate delivery per instance.
8. **A `Rebind` miscount fails _open_.** Same-typed arguments shift and the query
   reads **another device's** rows. Silent, and exactly the wrong failure mode.
9. **`TIMESTAMP` → `TIMESTAMPTZ` is a trap.** It would rename the `timestamp`
   **column** in migration 2 and its index, breaking ~15 queries.
10. **Every subcommand boots the whole gateway**, because `cobra.OnInitialize`
    is unconditional — so a data-migration command would start the WhatsApp
    service first.
11. **AC-16 is unreachable as the code stands:** a schema failure is logged and
    startup continues.
12. **"No partially migrated schema" is false:** `runMigration` commits per
    migration.
13. **The unsupported-URI error would echo the URI** — the exact bug
    `.env.example:13` warns about. `lib/pq` open/ping errors can echo it too.
14. **`--truncate` on a migration tool can silently destroy a live store**,
    including `api_token` rows; and `--from`/`--to` flags put a password in
    `argv` and in `ps`.
15. **Row counts pass cleanly while the copy loses data at the column level.**
    SQLite ignores a `VARCHAR(255)` length; PostgreSQL enforces it.
16. **A pool of 25 with idle = max and no lifetime** exhausts `max_connections`
    at four instances and hands out dead pooler connections.
17. **`ctid IN (subquery)` can degrade to a sequential scan.**
18. **A new index migration takes `ACCESS EXCLUSIVE`** and blocks every other
    instance.
19. **`text` is used as an identifier** (migration 49) — one keyword away from a
    runtime-only failure.
20. **A `$N` grep proves nothing.** Every real defect in this ticket is invisible
    to it, and several comments legitimately discuss `$N`.
21. **The rewritten conversation lookup is a cross-tenant routing control**, and
    has no test.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **Handle-level rebinding or a per-call-site rewrite?** → **Handle.** The
   repository holds an interface instead of `*sql.DB`, so the diff is confined to
   the handle, the genuinely dialect-specific statements, and startup wiring.
2. **What about the six upserts?** → Converted to `ON CONFLICT … DO UPDATE` —
   already this file's own idiom and portable since SQLite 3.24. It fixes the
   race, halves the round trips on the per-message write path, and removes the
   `LastInsertId` problem outright (`RETURNING id` works on both). Afterwards the
   repository's **queries** carry no dialect branch at all.
3. **How is a miscount caught?** → An **arity check** in the handle, because the
   failure would otherwise be silent and cross-device.
4. **Does `TIMESTAMP` become `TIMESTAMPTZ`?** → **No** — the rule is dropped.
5. **How does a subcommand avoid booting the gateway?** → An explicit guard, plus
   a test for it.
6. **What happens on a PostgreSQL schema failure?** → Fatal **on the PostgreSQL
   path only**, so AC-17 still holds for SQLite; and all pending migrations run
   in **one transaction** so nothing is half-applied.
7. **What does the unsupported-URI error say?** → The **scheme only**, with a
   test asserting the URI is absent. Open/ping errors are wrapped without it.
8. **How is the queue made safe on a shared database?** → A
   `FOR UPDATE SKIP LOCKED` lease claim on the PostgreSQL path.
9. **Does the migration tool have `--truncate`?** → **Removed.** It refuses a
   non-empty destination and explains; `--dry-run` is added; credentials come
   from the environment by default.
10. **How is the copy made fast and bounded?** → `pq.CopyIn`, streamed,
    committing every 5 000 rows — with per-column conversion named and a
    field-by-field spot check, because row counts alone would pass a lossy copy.
11. **Is the AC-15 source guard a grep?** → It has to parse, not grep: several
    comments legitimately discuss `$N`. And a **skipped** PostgreSQL run must be
    recorded as AC-15 **unverified**.
12. **Are the planner improvements taken while the schema is open?** → **No** —
    three are recorded as follow-up tickets. Appending to the index-positional
    migration list is the one part of this file that conflicts with the other
    in-flight ticket branches.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- The three measurements that shaped the whole approach — the unconditional
  driver open, the missing env binding, and the 193 `?`-form statements — were
  taken from the source, not assumed.
