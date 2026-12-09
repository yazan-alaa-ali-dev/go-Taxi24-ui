---
ticket: z8pmx9mf16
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
  clickup: "https://app.clickup.com/t/z8pmx9mf16"
  github: ""
---

# Comprehension — z8pmx9mf16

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
| 1 | What single backend fact does the whole phase rest on? (`spec.md > Business goal`) | (a) That the account is derived from the JWT's `account_id` claim; (b) **That the account is not a scope on the wire** — there is no account header, no impersonation request and no switch endpoint; exactly one thing carries scope, the device id, and the backend derives the account from that device's ownership; (c) That every account endpoint requires the account id in the path; (d) That the device list is already filtered server-side by the caller's account | | |
| 2 | Why must the lens and the device selection move in **one** state write? (`spec.md`) | (a) Because zustand batches writes and a second would be dropped; (b) Because otherwise the next request carries a device from the **previous** account, and the backend answers `404` with **byte-identical** content to a device that never existed — so the operator sees a dashboard that has **silently gone blank with no diagnosis available anywhere**; (c) Because the persisted store would otherwise serialise a half state on reload; (d) Because the device list query key includes both, and two writes would refetch twice | | |
| 3 | Why does the backend not return `403` for a device belonging to another account? (`spec.md`) | (a) Because a `403` would confirm the device **exists**; (b) Because the device middleware runs before authorization; (c) Because `403` is reserved for permission failures and this is a scope failure; (d) Because the account is not known at that point in the request | | |
| 4 | What was the decisive panel finding? (`plan.md`) | (a) The lens should be derived from the principal rather than persisted; (b) Revision 1 declared four wire shapes "undocumented" and chose a reading for each — **all four are documented** in an embedded API specification revision 1 never read, having stopped at the prose sections, and **one guess was outright wrong** and would have made every device reorder fail; (c) The API clients duplicated the existing HTTP layer's error handling; (d) The persisted lens would survive a logout, leaking the previous operator's scope | | |
| 5 | What must the failure notices avoid saying? (`plan.md`) | (a) The device id, which is a scope carrier; (b) **Which of three joined causes collided**, and **any assertion that something does not exist** — hence "not found, or not available to your account" rather than "no such account or role"; (c) The account name, which is operator-visible; (d) The HTTP status, which is an implementation detail | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 dropped the plan's most elaborate mechanism. What removed the need for it? (`implement.md`) | (a) The lexer could not be made non-destructive, so a simpler substring scan replaced it; (b) **Writing the copy**: once the notices could not name which cause collided and could not assert a non-existence, no role name appeared in the copy at all — so the exemption scanner that existed to allow one became unnecessary; (c) The role names moved to a translation file outside the scanned globs; (d) The rule was folded into the existing source policy, which already had an exemption mechanism | | |

- Score: **not taken.**
