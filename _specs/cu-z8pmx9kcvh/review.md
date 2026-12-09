---
ticket: cu-z8pmx9kcvh
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-22
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvh"
  github: ""
---

# Review — cu-z8pmx9kcvh

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review of `plan.md` revision 1, **before any code was written** — 35 findings,
> every one answered in `plan.md > Panel response`. This file consolidates that
> real event into the review-gate shape. It does **not** claim a staged gate ran,
> and it does not claim the comprehension check was taken — see
> `comprehension.md`, where the questions are recorded as **not yet answered**.

## Review Scope

`spec.md` (20 acceptance criteria, 9 functional and 4 non-functional
requirements, 4 constraints) and `plan.md` **revision 2**, plus the source files
named in "Files to change". The advisory panel ran read-only over **revision 1**;
revision 2 is the artifact its findings produced.

**Branch note:** cut from `fix/stream-replaced-kills-process` (`a4526a7`), the
tip carrying migrations 48–50, which `main` does not have.

## Plan Summary

Three obstacles were measured in the source before the plan was written: the
driver is opened unconditionally as SQLite with SQLite pragmas; `ChatStorageURI`
has **no** env binding at all; and the repository writes all **193** statements
in `?` form while `lib/pq` requires `$N`.

Rewriting 193 statements by hand is the expensive, error-prone answer. The plan's
central move is to make the placeholder form a property of the **handle** rather
than of each call site: the repository keeps its `?` source form — readable, and
still the SQLite form — and a thin handle rebinds immediately before the driver
sees the query. The repository holds an interface instead of `*sql.DB`, so **not
one of the 193 call sites changes**.

The rest of the plan is the list of things rebinding **cannot** fix, each an
explicit step: the untypable `INSERT … SELECT`, the six lost-update upserts, the
DDL, the silent type mismatches, the `LIKE` semantics, and the Chatwoot queue
that a shared database newly makes racy. Converting the six upserts to
`ON CONFLICT … DO UPDATE` — already this file's own idiom — fixes the race,
halves the round trips on the per-message write path, and removes the
`LastInsertId` problem outright. After it, the repository's **queries** carry no
dialect branch at all; only the queue claim, the DDL and startup do.

Data movement is a separate operator command, not a startup step.

## Risks

- **Pre-existing device-scope gaps remain.** `GetChats` is device-scoped only
  when the caller supplies a filter, and `DeleteChat` has no device predicate.
  Unchanged here, and stated so the AC-7 result is not read as a clean bill of
  health.
- **Remaining single-instance assumptions.** The retention sweeper's in-process
  mutex lets two instances sweep concurrently (idempotent — duplicate work, not
  data loss), and index migrations take `ACCESS EXCLUSIVE` and briefly block
  every instance. Documented in the operator note rather than solved.
- **A failed data migration leaves the destination partly populated.** The tool
  refuses a non-empty destination, so a failed run leaves only tables it created
  and rows it committed — the error names them and the operator drops that
  database. Restoring a destination that already held data needs a backup taken
  beforehand, and the operator note says so.
- **Query plans are carried across untuned.** The 50 index migrations were
  designed for SQLite's planner; three specific improvements are follow-ups.

## Assumptions

- `ON CONFLICT` is available on both engines (SQLite ≥ 3.24) and is already the
  file's own idiom in three places.
- The default `CHAT_STORAGE_URI` is unchanged, so the SQLite path is the same
  code path it is today — which is what makes AC-17 structural.
- The data migration opens the SQLite source **read-only** and never writes to
  it, so the source side needs no rollback.

## Open Questions

- None blocking. One is deliberately left conditional: if no PostgreSQL instance
  is reachable at verification time, the PostgreSQL run is recorded as
  **skipped** and AC-15 as **unverified** — not claimed as passed.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding tables are in `plan.md > Panel response`.

**31 adopted, 4 declined.** The panel's most valuable contribution was not a
single finding but a category: **the list of things rebinding cannot fix.**
Eleven findings are recorded by the plan itself as "would have shipped a defect":

| Ref | Lens | Finding | Change |
|---|---|---|---|
| 1 | senior | `storeMessageEditExec` writes `INSERT … SELECT ?,…`; PostgreSQL cannot infer parameter types through a `SELECT`, so rebinding produces **valid-but-dead SQL on the edit hot path** | Rewritten to `VALUES … ON CONFLICT DO NOTHING` |
| 4 | senior + performance | Six `UPDATE`-then-`INSERT` upserts race on a shared database; inside `StoreMessagesBatch` one collision **aborts a whole history sync** | All six become `ON CONFLICT … DO UPDATE` |
| 10 | security | A `Rebind` miscount fails **open** — same-typed args shift and the query reads **another device's** rows | An arity check in the handle |
| 8 | performance | The Chatwoot forward queue has no claim; on a shared database every instance forwards every due event — a customer-visible duplicate | `FOR UPDATE SKIP LOCKED` lease claim on the PostgreSQL path |
| 2 | senior | `TIMESTAMP` → `TIMESTAMPTZ` would rename the `timestamp` **column** in migration 2 and its index, breaking ~15 queries | Rule **dropped** |
| 3 | senior | `cobra.OnInitialize` runs for every subcommand, so the migrate command would boot the whole gateway first | Explicit guard, plus a test |
| 5 | senior + security | **AC-16 was unreachable:** a schema failure is `logrus.Errorf` and startup continues | Fatal on the PostgreSQL path only, so AC-17 still holds |
| 6 | security | **AC-16's "no partially migrated schema" was false:** `runMigration` commits per migration | One transaction for all pending migrations on PostgreSQL |
| 7 | security | The unsupported-URI error would echo the URI — the exact bug `.env.example:13` warns about | The error carries the scheme only; a test asserts the URI is absent |
| 9 | senior | `file_length INTEGER` is `int4` on PostgreSQL and is written from a proto `uint64` | Source changed to `BIGINT` (also `chatwoot_config_id`) |
| 11 | senior | The handle interface missed `Close()` and the ad-hoc `execer` at `:1969` | Both listed |

Two findings in the hardening set are worth naming because they attack the
**evidence** rather than the code: finding 22 observed that the planned AC-15
`$1` grep **proves nothing** — every real defect in this ticket is invisible to
it — and required that a skipped PostgreSQL run be recorded as AC-15
*unverified*; and finding 17 required the rendered DDL to be **executed** against
a real PostgreSQL rather than asserted by token absence, which is also what
covers `text`-as-an-identifier (finding 29).

Three more changed the operator surface rather than the code path: `--truncate`
was **removed** entirely because it could silently destroy a live store including
`api_token` rows (12); credentials moved out of `argv` (14, 15); and a
post-migration `setval` assertion was added because it is the control that stops
an id collision mis-scoping Chatwoot links (19).

**Four declined**, each argued:

| Ref | Lens | Finding | Why declined |
|---|---|---|---|
| A | performance | Add a `messages(device_id, chat_jid, timestamp DESC)` index while the schema is open | Real, but no AC needs it — and appending to the index-positional migration list is the one part of this file that **conflicts with the other in-flight ticket branches**. Recorded as a follow-up |
| B | performance | Drop `idx_chats_name` — unusable behind a leading `%`, pure write cost | Same reason, plus dropping an index is a separate, independently reversible decision |
| C | security | `GetChats` is device-scoped only with a filter; `DeleteChat` has no device predicate | Pre-existing and unchanged. Stated plainly in `spec.md > Out of scope` **and** in `verify.md`, so AC-7 is not read as a clean bill of health |
| D | performance | Collapse `CreateMessage`'s two chat lookups | A behaviour-preserving refactor of a function this ticket otherwise does not touch — scope creep against the small-change philosophy |

The three "recorded as a follow-up" declines are notable together: each is a real
improvement, and each was refused on the same ground — that a storage-port ticket
is the worst possible place to also change query plans.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 20 acceptance criteria, and its central
  decision — rebinding at the handle — is what keeps a 3307-line file's diff
  reviewable. What makes it approvable rather than merely clever is that the plan
  is organised around the **limits** of that trick: every defect rebinding cannot
  fix is an explicit, separately testable step. AC-17 holds structurally because
  the default path is the same code path. The panel round converted two
  acceptance criteria from unreachable to reachable (AC-16, twice over), caught
  a silent cross-device read, a duplicate-delivery path, and a rename that would
  have broken fifteen queries — and it attacked the ticket's own evidence where
  it was weak.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-22 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Execute the rendered DDL against a real PostgreSQL; token-absence assertions
   are not evidence.
2. Run the existing repository suite against PostgreSQL through a dual-engine
   harness. If no instance is reachable, record the run as **skipped** and AC-15
   as **unverified** — never as passed.
3. Make the AC-15 source guard parse rather than grep; comments in the file
   legitimately discuss `$N`.
4. Confirm any remaining failure is pre-existing by running it in a worktree at
   the base commit.
5. Spot-check the migrated data **field by field**, not only by row count.
6. State the pre-existing device-scope gaps in `verify.md` alongside the AC-7
   result.
7. Record the three declined planner improvements as follow-up tickets rather
   than letting them disappear.
