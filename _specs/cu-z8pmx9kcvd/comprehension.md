---
ticket: cu-z8pmx9kcvd
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/8             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvd"
  github: ""
---

# Comprehension — cu-z8pmx9kcvd

> Single-owner gate control (ADR-009 / CG-1..CG-4). At each gate the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**. The gate records its decision **only if 100% of answers are
> correct** (CG-4). Each question's options are listed **alphabetically** — the
> correct answer's position must carry no signal.
>
> **Backfilled record (2026-09-19).** This ticket was delivered without the
> staged gate commands, so the comprehension check was never taken. The questions
> below are generated from the real artifacts (`plan.md` + `spec.md` for the
> review gate; `implement.md` + `spec.md` for the verify gate), exactly as CG-2
> requires — but the **Owner's answer** column is deliberately empty, and the
> correct option is not marked. An answer written by anyone other than the owner
> is not a comprehension check; it is the thing the check exists to prevent.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | All three lenses rejected the draft's single unbounded `DELETE`. The index was already there — so what exactly did it fail to do? (`plan.md > [P-1]`; NFR-1) | (a) It bounds the **write**, not the read: SQLite has one writer, so the first sweep deletes the whole unpruned backlog in one transaction, behind which every concurrent write queues on the 30 s busy timeout and then fails `database is locked` — while the WAL holds every dirty page in one commit; (b) It fails to use the index at all, because `created_at` is stored as text and the comparison casts it; (c) It deletes rows of one device only, since the index leads with `device_id`; (d) It cannot report a count, which AC-8 requires | | |
| 2 | Why is `DELETE … LIMIT` not used for the batching? (`plan.md > [P-1]`) | (a) Because `LIMIT` without `ORDER BY` is non-deterministic across SQLite versions; (b) Because mattn does not compile `SQLITE_ENABLE_UPDATE_DELETE_LIMIT`, so the clause is unavailable — batching goes through a rowid sub-select instead; (c) Because it would hold the writer lock for the whole limit rather than per row; (d) Because the modernc driver used under `purego` rejects it | | |
| 3 | The draft would have registered the route "on `apiGroup`". Why is that wrong in Fiber v3? (`plan.md > [P-2]`) | (a) Because `apiGroup` is created after basic auth, so the route would be public; (b) Because `apiGroup.Group("", DeviceMiddleware(dm))` is not a group-object binding — it installs the middleware for **every route registered after it**, so a deployment-wide call would answer `400 DEVICE_ID_REQUIRED`; (c) Because Fiber v3 requires a path prefix on every group, and `""` silently drops the registration; (d) Because the device middleware runs before basic auth, inverting the intended order | | |
| 4 | Why must the setting be bound unconditionally once the key is set? (`plan.md > [P-4]`; AC-7) | (a) Because viper caches the first read and a conditional binding would never refresh it; (b) Because the repo's numeric idiom (`if IsSet { if n := GetInt(k); n > 0 }`) means `0`, `-1` and `abc` — which `GetInt` casts to 0 — never reach the config variable, so the startup failure AC-7 requires never fires; (c) Because the flag and the env var are bound separately and only one honours the guard; (d) Because a positive default already exists, so the guard is unreachable | | |
| 5 | Why does the scheduled sweep **not** adopt the REST trigger's "refuse without `APP_BASIC_AUTH`" posture? (`plan.md > [P-10]`; AC-11) | (a) Because the worker has no request context from which to read credentials; (b) Because refusing there would leave the deployment with **no authentication** — whose payloads are the most exposed — as the only one with no retention; (c) Because the scheduler runs before configuration is parsed; (d) Because MCP mode has no basic auth at all, and the worker must behave identically in both modes | | |
| 6 | Why is there no `?days=` parameter on the manual trigger? (`plan.md > [P-19]`) | (a) Because the value would have to be re-validated on every request, duplicating the startup validator; (b) Because a caller-supplied cutoff turns an authenticated — or CSRF'd — request into an **evidence-destruction primitive**: `cutoff=now` wipes every diagnostics row; (c) Because the window is needed at index-build time, before any request exists; (d) Because REQ-5 fixes the policy at the deployment level and a per-request value would be per-device | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | `src/cmd/root_test.go` was listed as a new file but already existed. What happened, and how was it resolved? (`implement.md > Deviations 1`) | (a) It was briefly overwritten during implementation and restored from `HEAD` immediately; the three retention tests were then **appended**, and `git diff` shows additions only; (b) It was left overwritten and ticket 05's tests were rewritten from the spec; (c) The new tests were moved to a separate `root_retention_test.go` to avoid touching it; (d) The plan was amended to list it as modified, and no code changed | | |
| 2 | Migration 48 broke a test that pins the migration count. Was the test weakened? (`implement.md > Deviations 2`) | (a) It was extended, not weakened: the count expects 48 and the new index is checked by the same one-statement and PostgreSQL-portability assertions as ticket 03's four — migrations 44-47 stay in their original positions, which is the property the test guards; (b) The count assertion was replaced with a `>= 47` check so future migrations do not break it; (c) The test was skipped under `purego`, where the count differs; (d) The index was added to migration 47 instead, so the count did not change | | |
| 3 | Why were AC-12's assertions run under the `purego` build tag? (`implement.md > Deviations 4`) | (a) Because the mattn driver does not expose `EXPLAIN QUERY PLAN`; (b) Because the index is only created under the modernc driver's schema path; (c) Because this machine has no cgo toolchain, so the mattn driver is a stub and every SQLite-backed test fails on it — and the second driver also proves the timestamp binding and the index plan hold; (d) Because `purego` is the profile's configured tag for all storage tests | | |

- Score: **not taken.**
