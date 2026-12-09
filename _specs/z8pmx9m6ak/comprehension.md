---
ticket: z8pmx9m6ak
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
  clickup: "https://app.clickup.com/t/z8pmx9m6ak"
  github: ""
---

# Comprehension — z8pmx9m6ak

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
| 1 | Why does the user-administration ceiling fail to stop one customer's administrator reaching another's? (`spec.md > Business goal`) | (a) Because it bounds a caller by the target's **permission set** and never by the target's **account** — and two administrators of different customers hold the same seeded role, so their sets are identical and the ceiling passes; (b) Because the guard is mounted on the group and a later route escapes it; (c) Because the ceiling runs after the handler resolves the target; (d) Because the seeded role holds the account-management permission, which bypasses the ceiling entirely | | |
| 2 | The spec calls every existing identity guard "vertical". What does this ticket add? (`spec.md`) | (a) A second vertical rung above the administrator; (b) The missing **horizontal** guard — tenant isolation between two callers standing on the **same** rung; (c) A per-route audit trail, so the vertical guards become attributable; (d) A time-bounded elevation, so vertical climbs expire | | |
| 3 | Why do the existing permissions keep their meaning rather than being redefined? (`spec.md > REQ-2`) | (a) Because redefining them would require a migration; (b) Because they remain the **route guards** answering "may you use this surface at all", while the new tier answers "may you leave your own account" — the two questions stay separate; (c) Because the seeded roles are immutable once created; (d) Because the boot assertion keys on the existing constant names | | |
| 4 | Which finding "would have shipped a broken product", and how was it found? (`plan.md`) | (a) The list bound, found by the performance lens through a query plan; (b) Redefining the admin permission set without noticing that the **MCP system principal is built from it with a blank account** — so every MCP tool call would have resolved nothing; found **independently by all three lenses**; (c) The account rule placed in the leaf, creating an import cycle, found at compile time; (d) The non-disclosing refusal, which returned a different status code and was found by a matrix test | | |
| 5 | Which finding "would have shipped a new hole while closing one"? (`plan.md`) | (a) Moving the device escape hatch to the global tier, which widened the seeded admin's reach; (b) The list bound passing a pointer to the caller's own account — so a **blank-account** caller would query the empty account and receive **every accountless user**, the exact wildcard the non-empty conjunct exists to forbid; (c) The account-minting restriction, which locked out the bootstrap administrator; (d) The byte-identical refusal, which made a genuine not-found indistinguishable from a server error | | |
| 6 | Why must both list endpoints be bounded in the query rather than filtered afterwards? (`spec.md > REQ-7`) | (a) Because filtering a global page still **reads the other tenant's rows** and paginates wrongly; (b) Because the usecase layer has no access to the caller's account; (c) Because the repository caches pages and a filtered page would poison the cache; (d) Because the boot assertion inspects the SQL for an account predicate | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | D-1 declined a planned optimisation for the account listing. What was the trade? (`implement.md`) | (a) The repository has **no account-row read** — it carries an existence check precisely because "the paths that need it do not need the row" — so the planned branch meant a new interface method **plus** its wrapper mirror, to avoid scanning a table with one row per tenant; the filter is three lines and the finding's real half is fully implemented; (b) The indexed read would have bypassed the account bound entirely; (c) The read would have needed a migration to add an index; (d) The optimisation applied only to the user listing, which is already bounded in SQL | | |
| 2 | D-2 moved the defaulting step above the validator. What was wrong with the planned placement? (`implement.md`) | (a) The validator refuses a blank account outright, so the defaulting placed after it was **dead code** and the obvious call — create a user with only a username and password — was refused; (b) The validator runs on a copy, so the default never reached the statement; (c) The tenant bound had not yet resolved the caller's account at that point; (d) The default collided with an inline account definition supplied in the same body | | |
| 3 | D-4 ships an **empty** exempt set. Why keep it rather than delete it? (`implement.md`) | (a) Because the boot assertion dereferences it and would panic on nil; (b) So a future exemption is a **reviewable edit in the established shape, with a written reason beside it**, instead of a quiet deletion of the assertion; (c) Because ticket 25's device exempt set is non-empty and the two must stay symmetrical; (d) Because a later ticket already needs one and the entry is reserved | | |

- Score: **not taken.**
