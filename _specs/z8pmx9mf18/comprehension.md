---
ticket: z8pmx9mf18
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/6
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf18"
  github: ""
---

# Comprehension — z8pmx9mf18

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
| 1 | Why is the delete "not a button with a confirmation"? (`spec.md > Business goal`) | (a) Because it is asynchronous and the result arrives over the socket; (b) Because it is the first surface in this phase that **destroys data that cannot be recreated from this product** — purging a device destroys its WhatsApp session keys and re-pairing needs physical access to the customer's phone — and because the endpoint legitimately answers `200` **having deleted nothing**, so the confirmation is two-step over a **partial-execution report**; (c) Because the endpoint requires two separate calls; (d) Because the confirmation must be typed twice to satisfy the acceptance criterion | | |
| 2 | How does one screen serve both a super administrator and an account administrator? (`spec.md > REQ-1`) | (a) A client branch renders a reduced column set for the narrower audience; (b) **The server scopes the response** — the listing already returns every account to a global caller and only the caller's own to everybody else — so the account administrator's view is the same component with one row in it, and **no branch produces that**; (c) Two components share a layout but differ in their query; (d) The narrower audience is redirected to the detail route instead | | |
| 3 | Why is building a second "admin" screen rejected? (`spec.md`) | (a) Because the route tree has no room for it behind the permission; (b) Because **two screens doing the same job diverge within a quarter**; (c) Because the bundle budget forbids a second page chunk; (d) Because the permission check would have to be duplicated | | |
| 4 | Why is the account **name** the wrong string to confirm a purge against? (`plan.md`, `implement.md > D-1`) | (a) Because it may be empty for a newly created account; (b) Because it is **not unique** — only the id is, and two accounts of one customer are routinely near-identical — **and** it is **server-controlled text** whose Unicode control and bidi-override characters the surface formatter already strips, precisely because they reorder what is rendered around them; (c) Because it is localised and may not match what the operator sees; (d) Because it is mutable, so a rename mid-confirmation would invalidate the typed value | | |
| 5 | Two findings changed the **specification**, not just the plan. Which? (`plan.md`) | (a) The confirmation string became the account **id**, and a criterion was **added** for the account an operator can lock themselves out of; (b) The listing gained a client-side filter, and the create form gained an inline account definition; (c) The delete became asynchronous, and the report became optional; (d) The screen split into list and detail, and the permission was narrowed | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 departs from the original ClickUp acceptance criterion. What makes that acceptable rather than scope drift? (`implement.md`) | (a) It was raised by the advisory panel's security lens and folded into **both `spec.md` and `plan.md` before any code was written**, with the three supporting facts recorded — so the criterion was amended deliberately, not quietly satisfied differently; (b) It is a smaller change than the criterion asked for, so it falls within the small-change rule; (c) The criterion was ambiguous and either reading satisfies it; (d) The owner waived it during implementation | | |

- Score: **not taken.**
