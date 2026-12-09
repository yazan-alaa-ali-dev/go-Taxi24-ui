---
ticket: z8pmx9mf18
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf18"
  github: ""
---

# Review — z8pmx9mf18

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **30 findings, two raised independently by two lenses**, every one
> answered in `plan.md > Panel response`. It does not claim a staged gate ran,
> and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the list, the create, and the lifecycle end) and `plan.md`
**revision 2**.

**Eleven findings changed the design — and two changed the specification
itself**, both marked in `spec.md`: the confirmation now takes the account **id**
rather than the name, and a criterion was **added** for the account an operator
can lock themselves out of.

## Plan Summary

Everything on the wire already exists: ticket 6 typed and tested all nine account
calls, including the two shapes that make this ticket hard — the delete-options
union that cannot be under-filled, and the **partial-execution report**. Ticket 7
opened both routes behind the account-management permission and left them
rendering placeholders.

**This ticket writes only the surface**, and modifies none of those modules.

## Risks

- **The first data-destroying surface in the phase**, and what it destroys
  cannot be recreated from this product — re-pairing a purged device needs
  physical access to the customer's phone.
- **A `200` is not a success**; the endpoint legitimately answers it having
  deleted nothing.

## Assumptions

- The server's scoping of the account listing is reliable enough that the client
  needs no branch — which is what keeps one component serving both audiences.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**30 findings, eleven of which changed the design; two changed the spec.**

The security lens's finding on the confirmation string is the one worth naming,
because it rejects the ticket's own acceptance criterion on evidence: **the
account name is the wrong string to confirm an irreversible purge against.** It
is **not unique** — only the id is, and two accounts of one customer are
routinely near-identical — and it is **server-controlled text**, which the
repository's own surface formatter already strips of Unicode control and format
characters, **the bidi overrides that reorder what is rendered around them**.

Confirming destruction against a value that is neither unique nor trustworthy to
render is a confirmation dialog that does not confirm. The criterion was amended
**before any code was written**.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is correctly scoped
  as a pure surface change over primitives already typed and tested. Its two
  structural decisions are the right ones for a destructive screen: the
  confirmation is over a **partial-execution report** rather than a status code,
  and **one component serves both audiences** because the server already scopes
  the data — avoiding the second screen that would diverge within a quarter. The
  panel round overturned the ticket's own confirmation criterion on
  uniqueness-and-trust grounds and added a criterion for the self-lockout case.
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

1. Confirm the purge against the **account id**, and record the deviation from
   the original criterion in `spec.md` rather than in the code alone.
2. Render the **partial-execution report** — never treat the status code as the
   outcome.
3. Keep **one** component for both audiences; add no admin branch.
4. Cover the self-lockout case explicitly.
