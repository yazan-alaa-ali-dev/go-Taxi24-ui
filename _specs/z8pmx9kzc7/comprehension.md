---
ticket: z8pmx9kzc7
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/7
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc7"
  github: ""
---

# Comprehension — z8pmx9kzc7

> Single-owner gate control (ADR-009 / CG-1..CG-4): the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**, and the gate records its decision only at 100% (CG-4). Options
> are alphabetical so position carries no signal.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The questions are generated from the real artifacts exactly as
> CG-2 requires, but the **Owner's answer** column is deliberately empty and the
> correct option is not marked — an answer written by anyone but the owner is the
> thing this check exists to prevent.

## Review gate

> Questions derived from `plan.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Why is one unportable migration statement described as stopping the **server**, not just a migration? (`plan.md > Approach`; CON-2) | (a) Because the list is index-positional, so a failure shifts every later migration; (b) Because on PostgreSQL the whole pending batch runs in **one transaction** via `runMigrationsAtomically`; (c) Because `schema_info` is written before the statements run, so a failure leaves an unrecoverable version; (d) Because SQLite and PostgreSQL migrate in opposite order | | |
| 2 | Why does the guard become one middleware on `Group("/accounts", …)` instead of a check in each handler? (`plan.md > Approach`; S9/SEC6) | (a) Because a non-empty prefix is cheaper to match than five string comparisons; (b) Because five copies **fail open on the sixth route** — and ticket 20 adds a sixth on this exact prefix; a non-empty prefix is path-scoped, so it avoids the documented `Group("", …)` leak; (c) Because Fiber v3 forbids returning 503 from a handler; (d) Because the handlers must stay thin to satisfy AC-21 | | |
| 3 | What makes AC-18's "enforced on read **and** resolve" hold by construction? (`plan.md > Approach`; SEC4) | (a) The column is never selected on any read path; the only statement that reads it lives inside `ResolveAccountMetaToken(accountID)`, which selects, re-validates and calls `LookupEnv` in one function — so a caller cannot hand it a reference obtained elsewhere; (b) The DTO omits the field, so JSON marshalling cannot emit it; (c) The allowlist prefix is compiled into the binary and cannot be overridden; (d) A database trigger rejects a row whose reference fails the prefix | | |
| 4 | Why is NFR-5 in the spec at all? (`spec.md > NFR-5`; SEC2/S12) | (a) Because basic auth is a flat `user:secret` list with no per-credential scope, so the `WHERE account_id = ?` clauses prevent **accidents, not privilege escalation** — and tickets 17–20 must not read membership as tenant isolation; (b) Because accounts become a tenancy boundary in ticket 20 and the NFR reserves the name; (c) Because the audit log needs a stated retention policy; (d) Because PostgreSQL row-level security is out of scope | | |
| 5 | Why is no unique index created on `devices(jid)`? (`spec.md > AC-4`, CON-3) | (a) Because `jid` is nullable during pairing; (b) Because the partial unique index on `meta_phone_number_id` already covers it; (c) Because two companion slots legitimately share one `jid` and differ only by `ad_jid`; (d) Because a unique index would take ACCESS EXCLUSIVE for the whole batch transaction | | |
| 6 | Finding P2 asked for an index on `account_id` and was declined. Why? (`plan.md > Panel response`) | (a) Because `account_id` is low-cardinality and the planner would ignore it; (b) Because AC-1 fixes the migration set at M-a…M-h and AC-26 pins the resulting count — a twelfth migration would contradict the criterion it is meant to serve; the scan is tens of rows on an operator-triggered path, and ticket 19 owns the index; (c) Because the index cannot be created inside the batch transaction; (d) Because `WHERE account_id = ?` appears only in tests | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation D-3 changed the route paths. What would the plan's snippet have served? (`implement.md`) | (a) `/accounts` twice, since Fiber v3 deduplicates identical prefixes; (b) `/accounts/accounts` — the plan showed `app.Post("/accounts", …)` under a group already mounted at `/accounts`; (c) Nothing, because the group's guard rejects unregistered paths with 503; (d) `/accounts` correctly, but without the guard, since it was registered on `app` rather than the group | | |
| 2 | Deviation D-5 replaced a manual step with a test. Why is that recorded as **strictly better**? (`implement.md`) | (a) Because the manual boot could not be performed without a production database copy; (b) Because the test seeds two companion slots, rolls the schema back, re-runs `InitializeSchema` and asserts the upgrade with rows intact — on PostgreSQL that second run is the single transaction all eleven statements share, the exact path a real first boot takes, and it runs on both engines and stays in CI; (c) Because a manual step cannot be recorded in `verify.md`; (d) Because the plan's manual step only covered SQLite | | |
| 3 | Why was a fifth sentinel error (`ErrAccountNotFound`) needed? (`implement.md > D-6`) | (a) Because the usecase could not distinguish a missing account from a missing device; (b) Because the existence check now runs on all three device endpoints (security finding SEC1), so an unknown account must answer 404 rather than report a routing change that did not happen; (c) Because the recovery middleware maps only typed errors and the fifth case was panicking; (d) Because `AccountExists` replaced `GetAccount` and lost its error type | | |

- Score: **not taken.**
