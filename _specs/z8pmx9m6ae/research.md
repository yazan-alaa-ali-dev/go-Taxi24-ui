---
ticket: z8pmx9m6ae
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-31
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ae"
  github: ""
---

# Research — 22 · Identity foundation

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Anchors, not line numbers

| Anchor | Symbol |
|---|---|
| "the migration list" | `getMigrations()` in `infrastructure/chatstorage/sqlite_repository.go` |
| "the schema entry point" | the `chatStorageRepo.InitializeSchema()` call inside `initApp` |
| "the seeder call site" | the statement immediately after it, inside `initApp` |
| "the wrapper" | `deviceChatStorage` in `infrastructure/whatsapp/chatstorage_wrapper.go` |

`InitializeSchema` has a **second** call site — the chat-storage migrate
subcommand — which `initApp` early-returns for. That path already omits
`accounts` and ticket 16's device columns from the tables it copies, so the
identity tables are likewise not copied. Pre-existing and out of scope; named so
the anchor is not read as "the only entry point".

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/chatstorage/sqlite_repository.go` | The index-positional, append-only migration list, and `runMigration` — which executes **a single statement and silently drops anything after a semicolon**. |
| `src/infrastructure/chatstorage/account_repository.go` | The pattern the new repository file follows exactly: same package, same "refuse the blank id" discipline, same comment style. |
| `postgresDDL` | Rewrites **only** `INTEGER PRIMARY KEY AUTOINCREMENT` and `BLOB`. Every other construct must be portable as written. |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | Every interface method needs a delegating twin. |
| `src/pkg/` | Holds **leaf helpers** (`error`, `sqlite`, `utils`, `dbdialect`) — not orchestration over the repository. |
| `src/pkg/utils/whatsapp.go` | **Already imports `domains/chatstorage`** — so the "import cycle" that would have justified a narrow seeder port does not exist. |
| `src/usecase/account.go` | Ticket 21's precedent: a usecase constructed over the whole repository interface. Every existing test fake embeds that interface, so new methods come for free. |
| Ticket 16's schema test | Rejects the literal `"DEFAULT 1)"` — a positional guard aimed at `BOOLEAN … DEFAULT 1`, which cannot be reused verbatim where an `INTEGER` legitimately defaults to 1. |
| `src/infrastructure/chatstorage/AGENTS.md` | Carries a migration count that this ticket moves. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/.env.example` | Where the bootstrap variable is documented — **name only**. |
| `src/go.mod` / `go.sum` | `golang.org/x/crypto` is already present and in the module cache; it is promoted to a direct dependency (C-4). |
| Deployment runtime files | **Read only; never modified** (C-3, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — eleven appended migrations, one new repository file, the domain
  types, the interface and the wrapper twins.
- **`pkg/auth`** — a dependency-free leaf holding the permission catalogue and
  the password helpers.
- **`usecase`** — the seeder and the bootstrap.
- **`cmd`** — one call site.
- **No HTTP surface at all.**

## Risks & unknowns  <!-- RS-4 -->

1. **Boot safety is the dominant property.** Eleven statements land in **one
   transaction** on PostgreSQL; a single unportable one stops the server booting
   against the live database.
2. **`runMigration` silently drops anything after a semicolon**, so a
   two-statement entry half-applies without an error.
3. **The migration slice is index-positional** — schema version *N* is entry
   *N-1* — so nothing may be inserted anywhere but the end.
4. **Four existing assertions hard-code the current migration count** and fail
   the moment a new one is appended.
5. **A positional string guard can be right for the wrong reason.** Ticket 16's
   `"DEFAULT 1)"` check catches `BOOLEAN … DEFAULT 1`, but an `INTEGER` column
   legitimately defaulting to 1 matches the same string.
6. **A per-row upsert seeder is ~61 statements, ~122 round trips and 61 commits
   against a remote database — on every boot.**
7. **Two processes can boot at once**, so the seeder and the bootstrap must be
   idempotent under concurrency, not merely under restart.
8. **A fatal seeder failure turns a cosmetic problem into an outage** while basic
   auth is still the only enforcer.
9. **A trimming bug in credential parsing silently stores a different password
   than the operator typed**, surfacing much later as "the password I set does
   not work".
10. **Normalising in two places drifts.** If the repository normalises a username
    and the bootstrap trims it, the log line names a different user than the row
    stored.
11. **Specifying methods a later ticket needs is guesswork.** Ten of the sixteen
    originally listed were ticket 23/24 surface the spec already excludes.
12. **Escalation — the identity tables land in a schema `anon` can read and
    write.** Probed against the live database and confirmed: full DML granted to
    the public-endpoint role, row-level security disabled. **Pre-existing** for
    message content, chat history and device webhook secrets; this ticket changes
    the **stakes** by adding password and refresh-token hashes. Not fixable here
    — a production privilege change, not portable to SQLite, and the owner's
    call.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the seeder live?** → `usecase/`, taking the repository interface
   **whole**, following ticket 21's precedent. The narrow-port rationale was
   checked and found **false** — there was never a cycle to avoid. With the
   seeder gone, `pkg/auth` collapses to a dependency-free leaf.
2. **How many repository methods ship?** → Exactly the ones the seeder and the
   bootstrap **actually call**. The invariants a later ticket needs are written
   into the **migration comments** rather than guessed at.
3. **How does the seeder write?** → **One transaction that writes only what
   differs**, not a per-row upsert on every boot.
4. **Is a seeder failure fatal?** → **No** — basic auth is still the enforcer, so
   a seeding problem must not become an outage.
5. **How does the bootstrap avoid a race?** → By a mechanism that cannot lose one,
   not by checking-then-writing.
6. **Is the password trimmed?** → **No.** The *is it set* question is asked on a
   trimmed copy; the credential itself is split **exactly as written**.
7. **Which username is logged?** → The **normalised** one the repository stored —
   not the raw input — and normalisation stays in one chokepoint.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- One premise from the review was checked in the source and found wrong: the
  import cycle that would have justified a narrow seeder port does not exist.
