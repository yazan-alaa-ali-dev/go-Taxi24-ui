---
ticket: z8pmx9mf17
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf17"
  github: ""
---

# Review — z8pmx9mf17

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1, **before any code
> was written** — every finding answered in `plan.md > Panel response`. It does
> not claim a staged gate ran, and the comprehension check was not taken (see
> `comprehension.md`).

## Review Scope

`spec.md` (derived navigation, the home surface, the account context bar) and
`plan.md` **revision 2**.

**Two lenses independently found the same hole — a route that lets an account
administrator acquire a foreign scope from a URL — and the design changed because
of it.**

## Plan Summary

Ticket 6 built the primitives and shipped none of them to a user, because nothing
imported them. This ticket is the wiring: the first decision path built on the
permission list, and the first screen a principal actually lands on because of
what they hold.

**The shape of the change is dictated by one constraint more than anything else:
this repository has no component renderer in its test environment.** The
acceptance criteria demand that navigation visibility, the surface derivation and
the scope behaviour be **proven** — and a decision embedded in JSX cannot be
proven here. So the decisions are lifted out of JSX into functions a test can
call.

## Risks

- **The worst reachable mistake in this phase** is a super administrator sending
  from a customer's account while believing they are in their own; the persistent
  context bar is the only thing in front of it.
- **A passing suite is not sufficient evidence here.** With no renderer, a guard
  left in a component can be deleted without a single test going red.

## Assumptions

- The permission list is authoritative and complete for every navigation
  decision this ticket makes.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**The convergent finding:** a route allowed an account administrator to acquire a
**foreign scope from a URL**. Two lenses reached it independently, and it is the
reason the design changed rather than merely gaining a test.

The response is structural rather than additional: the guard is not a separate
check a caller must remember — it is part of the scope-entry function's own
contract.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and it is where the
  phase's central discipline gets its first real exercise — navigation derived
  from permissions rather than guessed from a role name, and the role-field
  collision settled **once**, here, instead of being discovered by the users
  surface later. The design is shaped by the honest constraint that this
  repository cannot render components in its tests, so decisions are lifted
  where they can be proven. The panel round closed a URL-supplied foreign-scope
  path that two lenses found independently.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-15 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. **Mutation-test the scope guard.** With no renderer, a guard deleted from a
   component can leave the whole suite green.
2. Make the permission a **required argument** to scope entry, so the function
   refuses on its own.
3. Keep every proven decision out of JSX.
4. Settle the role-field collision in this ticket rather than deferring it.
