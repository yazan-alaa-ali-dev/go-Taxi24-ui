---
ticket: z8pmx9mf17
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
  clickup: "https://app.clickup.com/t/z8pmx9mf17"
  github: ""
---

# Comprehension — z8pmx9mf17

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
| 1 | The spec names a narrower goal "an operator would name first". What is it? (`spec.md > Business goal`) | (a) That an ordinary user should not see administrative navigation; (b) That **a super administrator must never be able to send a message from a customer's account while believing they are in their own** — the worst operational mistake this phase makes reachable, with the persistent account context bar the only thing in front of it; (c) That the home surface must load in one request; (d) That an account administrator must not see other accounts in the switcher | | |
| 2 | Why is a condition written against a role name wrong by construction? (`spec.md`) | (a) Because the role field is optional on the principal; (b) Because permissions are compile-time constants while **roles are rows in a database** an operator can recompose without a redeploy — so the condition **will lie the first time somebody composes a fourth role**; (c) Because role names are localised per deployment; (d) Because the role is derived from the permission set, making the check circular | | |
| 3 | The repository already fails the build when a shipped file names the role field. Why is that a problem this ticket must settle? (`spec.md`) | (a) Because the rule has an exemption mechanism that must be exercised at least once; (b) Because the **role list is a wire field** the API sends and receives, so the users surface will eventually collide with the rule — and this ticket is where that collision is settled, once, on the first real decision path; (c) Because the rule's glob does not cover the new files; (d) Because the rule was added by ticket 5 and is untested | | |
| 4 | What constraint dictates the shape of this change more than anything else? (`plan.md > Approach`) | (a) The single-file bundle budget; (b) **No component renderer in the test environment** — the criteria demand that visibility, derivation and scope behaviour be **proven**, and a decision embedded in JSX cannot be proven here; (c) The account lens being persisted, which forces a hydration order; (d) The permission list arriving asynchronously after the first render | | |
| 5 | What did the two lenses find independently? (`plan.md`) | (a) That the home surface could render before permissions loaded, briefly showing admin navigation; (b) **A route that lets an account administrator acquire a foreign scope from a URL**; (c) That the context bar could be dismissed and not restored; (d) That the device list query key omitted the account, so a switch served stale rows | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 moved the permission *inside* the scope-entry function. What did the mutation pass show? (`implement.md`) | (a) That the two functions were called in the wrong order, so the guard ran after the scope was set; (b) That both functions were written, unit-tested and passing — and then deleting the guard from the effect left **every test in the repository green**, with the scope hole open again; the fix is structural, making the permission a **required argument** so the function refuses on its own; (c) That the guard threw instead of returning, so the effect swallowed it; (d) That the permission was read from a stale closure, so it was always true on first render | | |

- Score: **not taken.**
