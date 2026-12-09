---
ticket: cu-z8pmx9kcvd
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-19
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvd"
  github: ""
---

# Review — cu-z8pmx9kcvd

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses reviewed the first draft of the plan **before any code
> was written**, and every finding is answered in `plan.md > Panel response`.
> This file consolidates that real event into the review-gate shape. It does
> **not** claim a staged gate ran, and it does not claim the comprehension check
> was taken — see `comprehension.md`, where the questions are recorded as **not
> yet answered**.

## Review Scope

`spec.md` (12 acceptance criteria, 13 test cases, 8 functional and 4
non-functional requirements, 4 constraints) and `plan.md` **revision 2**, plus
the source files named in "Files to change". The advisory panel ran read-only
over **revision 1**; revision 2 is the artifact its findings produced.

**Scope reduction confirmed at the gate:** the card's webhook-signing half was
removed on 2026-08-19 — enabling `AGENT_WEBHOOK_SIGN` needs no code. This ticket
is the retention cleanup only.

**Dependency status:** the branch is cut from `ticket/cu-z8pmx9kcvb` (ticket 08,
PR #6), not `main`; the regression baseline is measured against that parent.

## Plan Summary

Three small pieces bolted onto machinery that already exists, each following the
grain of the thing it attaches to.

**One repository method, deleting in bounded batches.** The statement names
exactly one table, which is how AC-5 holds *structurally* rather than by test
alone: `message_debug` declares no foreign key, nothing references it, no trigger
exists, and `PRAGMA foreign_keys` is off in production — there is nothing to
cascade.

**One scheduler in the shape the repo already uses** — a context-cancelled ticker
goroutine started from `cmd` through a `helpers.go` helper, matching the two
existing background workers.

**One admin route inside the surface AC-11 confirms** —
`POST /agent/debug/retention/run`, registered after basic auth and **before** the
device middleware, reusing ticket 08's posture: with no `APP_BASIC_AUTH`
configured the route refuses to act, because every route degrades to "open" in
that deployment and this one deletes data. The **scheduled** sweep is unaffected
by that refusal.

The window is counted from `created_at`, not `updated_at`: retention bounds how
long a payload may be *kept*, and `updated_at` would let the `ON CONFLICT` path
restart a row's clock and outlive the policy.

## Risks

- **Any `APP_BASIC_AUTH` account can trigger a deployment-wide purge** — the
  credential list is flat, with no roles. Documented, not fixed; building an
  authorization mechanism is out of scope (CON-4).
- **The manual trigger is REST-only**, so MCP mode gets the scheduler alone.
- **Retention bounds growth without shrinking the database file** — deleted pages
  go to the freelist and the high-water mark stays. Said plainly in the
  documentation so "retention" is not misread.
- **AC-11's second clause is vacuously true today.** Nothing under `src/ui/`
  returns `metadata_debug` yet, so the confirmation must say so explicitly —
  otherwise tickets 12/13 inherit a confirmation that was never exercised.

## Assumptions

- `message_debug` has never been pruned since migration 44, so the first sweep
  after upgrade faces the entire backlog.
- `time.Local` pinned to UTC at startup makes every driver-written timestamp
  share one format and one offset.
- The 30-day default is the right policy default; the sweep interval is only how
  promptly the policy is applied, and a sweep that finds nothing is one index
  seek.

## Open Questions

- None blocking. The flat credential list, the MCP gap and the freelist behaviour
  are each carried as documentation obligations rather than open questions.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding list is in `plan.md > Panel response`.

**Six majors adopted, sixteen minors adopted, four declined with reasons.**

`[P-1]` was raised by **all three lenses** and is the finding that reshaped the
ticket: the draft's single unbounded `DELETE` does **not** satisfy NFR-1. The
index makes *finding* rows cheap; it does not bound the **write**. SQLite has one
writer, and the first sweep after upgrade would delete the entire unpruned
backlog in one transaction, behind which every concurrent write queues on the
30 s busy timeout and then fails with `database is locked` — while the WAL holds
every dirty page of that delete in a single commit, a multi-hundred-MB spike on a
table whose payload cap is 256 KiB. **The opposite of the disk goal.** Adopted: at
most `limit` rows per call, each its own short transaction, with the sweeper
looping and pausing between batches. (`DELETE … LIMIT` itself is unavailable —
mattn does not compile `SQLITE_ENABLE_UPDATE_DELETE_LIMIT`.)

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-2]` | senior | The route placement was simply **wrong**: `apiGroup.Group("", DeviceMiddleware(dm))` is not a group-object binding in Fiber v3 — it installs the middleware for every route registered **after** it, so a deployment-wide route would answer `400 DEVICE_ID_REQUIRED`. Verified independently: `middleware/device.go:21` carries a `path == "/"` escape hatch for exactly this leak | Registered before that line, beside the file's other non-device-scoped routes, and still after basic auth |
| `[P-3]` | security | Stated as a hard constraint rather than left to inference: the route must never land in the pre-auth section holding `/health`, `/statics` and the Chatwoot webhooks — **a destructive route there is an open delete endpoint** | Asserted against a chain built in `cmd/rest.go`'s order, not a hand-built app |
| `[P-4]` | senior | Binding "in the existing agent block's style" **defeats AC-7** — the repo's numeric idiom means `0`, `-1` and `abc` never reach the config variable and the startup failure never fires | Bind unconditionally once the key is set, and let the validator reject it |
| `[P-5]` | senior | The run guard only works if worker and handler hold the **same** sweeper. A handler building its own would make the test pass while AC-9 silently failed in production | `cmd` constructs exactly one sweeper and injects that pointer into both |
| `[P-6]` | performance | The manual endpoint ran the sweep on the request context, whose deadline is 45 s — if it reached `ExecContext` the statement would be interrupted and the whole delete **rolled back**, so repeated manual calls would never make progress | Its own deadline off `context.Background()`, plus a report of whether the table drained |

Among the minors, four are worth naming: `[P-9]` identified the **CSRF** shape —
a bodyless `POST` is a "simple request", so an auto-submitting attacker form
replays cached basic-auth credentials — and answered it with a required content
type (forcing a preflight the credentialed cross-origin request cannot pass) plus
an explicit confirmation flag; `[P-10]` established that the **scheduled** sweep
must **not** adopt the REST trigger's no-credential refusal, since that would
leave the least-protected deployment as the only one with no retention; `[P-12]`
caught that a `context.Background()` worker could fire a DELETE at a pool already
closed by SIGTERM; and `[P-19]` recorded why there is no `?days=` parameter — a
caller-supplied cutoff turns an authenticated or CSRF'd request into an
**evidence-destruction primitive**.

**Four declined**, each argued:

1. **A per-run row cap on the scheduled sweep** (performance). With a paced batch
   loop the writer lock is already released between batches, so an uncapped
   scheduled run yields continuously — and a cap would leave a large backlog
   draining at cap-per-hour for days.
2. **Detach the manual run and answer 202** (performance). AC-6 requires the
   trigger to *report what it deleted*, which a detached run cannot. `[P-6]`
   solves the real problem without giving up the report.
3. **`VACUUM` after a sweep** (performance, and the lens agreed). A whole-file
   rewrite under an exclusive lock is a far worse stall than the one `[P-1]`
   removes. Documented instead.
4. **Normalize timestamps on write / compare via `datetime()`** (security).
   `datetime(created_at)` defeats the index this same ticket adds, and rewriting
   existing rows is out of scope. `[P-18]` shows the residual risk is bounded and
   points only in the **safe** direction — a `DEFAULT CURRENT_TIMESTAMP` row
   could be deleted marginally early, never retained past its window.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 12 acceptance criteria and every test
  case, and each of its three pieces follows an existing precedent rather than
  inventing one. AC-5 holds structurally, not just by assertion. The panel round
  replaced a deletion strategy that would have caused the exact outage the NFR
  forbids, corrected a route placement that would have broken the endpoint on
  real deployments, and caught a config-binding idiom that would have silently
  disabled a whole acceptance criterion. The four declines are each argued
  against an acceptance criterion, an index the same ticket adds, or a worse
  stall.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-19 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Assert the route's position with a test that mirrors `cmd/rest.go`'s real
   registration order — above basic auth it would be public; below the device
   group it would demand an `X-Device-Id` for a deployment-wide call.
2. Extend `TestMessageDebugSchemaIsAppendedNotEdited` rather than weakening it:
   the count moves to 48 and the new index gets the same one-statement and
   portability assertions, so what the test guards still holds.
3. Run the SQLite-backed tests under `-tags purego`; this machine has no cgo
   toolchain, and the second driver also proves the timestamp binding and the
   index plan.
4. Make the plan assertion (TC-11) populate the table and pick a cutoff matching
   a clear minority of rows, then assert the plan **names** the index — not that
   `SCAN` is absent.
5. Record the grep obligation for AC-11's second clause, and say explicitly in
   `verify.md` that it is **vacuously** true today.
6. Document the flat credential list, the REST-only trigger, and the freelist
   behaviour in `readme.md`.
