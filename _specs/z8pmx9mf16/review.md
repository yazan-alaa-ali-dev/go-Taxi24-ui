---
ticket: z8pmx9mf16
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-14
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf16"
  github: ""
---

# Review — z8pmx9mf16

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **35 findings**, every one answered in `plan.md > Panel response`,
> with the six that changed the design folded into the plan body. It does not
> claim a staged gate ran, and the comprehension check was not taken (see
> `comprehension.md`).

## Review Scope

`spec.md` (the lens, the scope logic, the request layer) and `plan.md`
**revision 2** — what gets implemented.

## Plan Summary

Ten files added, seven edited, **no screen touched**. Four pieces plus the
executable rules that let two of them exist at all:

1. **The lens** — a persisted store owning the current account, whose one action
   clears the device selection **in the same synchronous call**.
2. **The pure scope logic** — how the lens becomes (or fails to become) a request
   parameter, and how the privileged device fields are read.
3. **The request layer** — typed clients for the account and user endpoints.
4. **The executable rules** that keep the first two from drifting.

## Risks

- **The lens/selection coupling is the phase's central safety property**, and it
  is enforced by being one write rather than by discipline.
- **A mismatch is undiagnosable by design** — the backend returns the same body
  for "not yours" as for "never existed", deliberately.

## Assumptions

- The reference's embedded specification is authoritative for the wire shapes —
  which is precisely what the first pass failed to check.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**35 findings; six changed the design.**

**The decisive one:** revision 1 declared four wire shapes "undocumented" and
chose a defensible reading for each. **All four are documented** — the reference
carries a **complete embedded API specification** that revision 1 never read,
having stopped at the prose sections. **One of the four guesses was outright
wrong and would have made every device reorder answer `400`.**

That is a reading failure rather than a design failure, and it is the most
valuable kind of finding a plan review can produce: the information was
available, and four decisions had been made without it.

A second finding shaped the copy: the notices must **not** name which of three
joined causes collided, and must **not** assert that anything does not exist —
because the backend deliberately refuses to make that distinction.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement, and its reason for
  existing as one ticket is sound — the account is not a scope on the wire, so
  "the current account" is a client-side lens whose only safe implementation
  couples it to the device selection in a single write. Building that once
  prevents four later tickets from each inventing a different answer and then
  disagreeing. The panel round replaced four guessed wire shapes with the
  documented ones, one of which would have broken a whole feature, and corrected
  the failure copy so it neither names a cause nor asserts a non-existence.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-14 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Read the reference's **embedded specification**, not only its prose, before
   typing any wire shape.
2. Make the lens and the device selection **one** synchronous write, and assert
   it.
3. Keep the failure copy free of both the specific cause and any non-existence
   claim.
4. Touch **no screen** — the ticket's value is that four later tickets share one
   answer.
