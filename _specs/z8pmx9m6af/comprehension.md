---
ticket: z8pmx9m6af
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6af"
  github: ""
---

# Comprehension — z8pmx9m6af

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) from the artifact under review; recorded only at 100%
> (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Two lenses found that the rate limiter "would never have run". What was the mistaken belief, and why is the test angle the worse half? (`plan.md > Panel response`) | (a) The belief that Fiber v3 takes middleware as **trailing** variadic handlers — the opposite is true, the first argument runs first — and the planned test, built on the same assumption with a hand-built app, would have **passed and certified the defect**; (b) The belief that a limiter can be mounted on a group rather than a route; the test used a route and so diverged; (c) The belief that the limiter runs per process rather than per IP, so the test's single client never tripped it; (d) The belief that a returned response still calls `Next()`, which the test stubbed out | | |
| 2 | The "best single finding" defeats an acceptance criterion with a one-field request. How? (`plan.md > Adopted`) | (a) An empty username bypasses normalisation and matches the first row; (b) Password verification short-circuits to false **without bcrypt** when the password is empty, so `{"password":""}` returns in microseconds for a real user and ~300 ms for an unknown one — walking straight past the dummy verification ticket 22 shipped to close exactly this oracle; (c) A missing password field is treated as a valid empty hash, so any user logs in; (d) The bcrypt semaphore admits empty passwords without a slot, making them measurably faster | | |
| 3 | The 30-second cache ticker was rejected by all three lenses. Give the **security** reason. (`plan.md > Panel response`) | (a) It held the identity snapshot in memory past a user's disablement; (b) It polled over an unencrypted connection; (c) It was constructed in a path that runs for **every subcommand**, so a non-REST subcommand would poll identity tables forever while holding a verifier keyed on an empty secret; (d) It refreshed the signing secret, widening the window for a rotated key | | |
| 4 | Why is the refresh-family revocation given a grace window? (`plan.md > Adopted`) | (a) Because clock skew between replicas made the rotation timestamp unreliable; (b) Because two parallel XHRs from **one browser** would otherwise be read as token theft and log the user out **everywhere**; (c) Because the sweeper could delete a row mid-rotation; (d) Because the refresh token's digest is computed asynchronously | | |
| 5 | Why was the version-probe cache design declined as "moot"? (`plan.md > Declined`) | (a) Because it needs a column ticket 22 did not ship; (b) Because it optimises the ticker — and the ticker is gone; re-proposing it would reintroduce the polling all three lenses objected to, at a lower price; (c) Because a probe query is itself a per-request database call, breaking NFR-1; (d) Because the snapshot is immutable and cannot be versioned | | |
| 6 | Why must the token package import nothing from this repository? (`spec.md > C-1`) | (a) Because it is compiled into a separate binary for the CLI; (b) Because ticket 24 wires a permission constant into **every handler package**, and a leaf cannot be one half of an import cycle with any of them; (c) Because the bcrypt helpers must be usable before configuration is parsed; (d) Because the repository interface changes between tickets and would force a rebuild | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | The rotation concurrency test failed with **zero** successes. Why did that matter more than it looks? (`implement.md > D-1`) | (a) Because zero successes meant the statement was not atomic; (b) Because with zero successes the test **could not tell a working gate from a broken one** — a claim that always returned false would have passed it identically; the harness lacked the busy timeout a real deployment sets, so the fix retries only lock contention; (c) Because the ten goroutines shared one connection, serialising the test into meaninglessness; (d) Because SQLite cannot express the claim statement and the test proved only that | | |
| 2 | Why was byte truncation of the user agent rejected? (`implement.md > D-2`) | (a) Because the column is `TEXT` on PostgreSQL and `VARCHAR` on SQLite, so lengths differ; (b) Because it would split a multi-byte rune and store invalid UTF-8, which PostgreSQL rejects outright — turning a long non-ASCII user agent into a **failed login**; (c) Because the user agent is used as a cache key and must stay stable; (d) Because truncation loses the browser version needed for the audit line | | |
| 3 | D-3 matches on an error message string and says plainly that it is ugly. What is the justification, and what bounds the ugliness? (`implement.md`) | (a) The alternative — exporting a sentinel from ticket 22's file — would widen this ticket's diff into a file it has no other reason to touch; the match is confined to one function with the reasoning on it, and a test pins the behaviour so a future sentinel can replace it without changing the contract; (b) The error type is defined in a vendored dependency and cannot be asserted against; (c) The message is generated by the database driver and is stable across both engines; (d) It is temporary and scheduled for removal in ticket 24 | | |

- Score: **not taken.**
