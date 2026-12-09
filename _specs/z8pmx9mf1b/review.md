---
ticket: z8pmx9mf1b
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1b"
  github: ""
---

# Review — z8pmx9mf1b

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **35 findings**, every one answered in `plan.md > Panel response`,
> **14 of which changed the plan**. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the settings tab, and the honesty of the operational screens) and
`plan.md` **revision 2**.

**Three lenses raised the same defect independently — a successful write leaving
the switch showing a stale value — which is the finding that most justifies the
exercise.**

## Plan Summary

Three concerns share one ticket **because they share one sentence**: *the screens
must be honest about the account and about what you may do*. The settings client
was typed in ticket 6 and has had **no caller since**; a third tab calls it.

**The panel cut a fourth and a fifth candidate surface as scope creep**, with the
reasons recorded.

## Risks

- **A stale switch after a successful write** is the failure mode this feature
  invites, and it was found three times over.
- **The body must be a real JSON boolean**; anything else is refused and nothing
  is written.

## Assumptions

- The permission layer from ticket 5 is authoritative for deciding which controls
  to offer.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**35 findings; 14 changed the plan.**

**The convergent finding:** a successful write leaving the switch showing a stale
value — raised **independently by all three lenses**. A settings toggle that
reports the value it just failed to refresh is worse than one that does not
exist, because the operator acts on it.

**The scope findings:** two further surfaces were **cut as scope creep**, with
the reasoning recorded in the plan rather than the work quietly dropped. Holding a
closing ticket to its one sentence is what keeps it from becoming a
miscellaneous-fixes ticket.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and its scope test is
  explicit — three concerns share the ticket because they share one sentence, and
  two more were cut for failing that test. The subject is the gap between what
  the wire supports and what the screens admit, which is the right way to close a
  phase that added a layer and left the older screens alone. The panel round
  caught a stale-value defect three times over and enforced the scope boundary.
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

1. Ensure a successful write refreshes the displayed value — the defect three
   lenses found.
2. Send a **real JSON boolean**; no code path may produce a string, a number or
   an omission.
3. Show no guessed state while the current value is unknown.
4. Keep the two cut surfaces out, and keep their reasons recorded.
5. Write the per-row invariants as **separate** rules, so a failure names the
   problem rather than a list.
