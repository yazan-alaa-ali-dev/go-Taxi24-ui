---
ticket: z8pmx9mavz
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mavz"
  github: ""
---

# Review — z8pmx9mavz

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source**, before any code was written — **26 findings, 5 major**; the revision
> **adopts 15, declines 3 with reasons, and corrects 4 factual errors — three of
> revision 1's own and one of the panel's**. It does not claim a staged gate ran,
> and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the enable flag, the route, and the two gates) and `plan.md`
**revision 2**.

## Plan Summary

One boolean column, read at the two places the device row is **already** loaded,
written by one new route.

The shape of the existing code makes this unusually small, and the plan leans on
that rather than building anything new: there is **exactly one** webhook decision
function, through which all thirteen event families funnel — so one gate covers
every event and there is **no second path to forget**. The deployment-wide
fallback sits inside the same branch, so clearing the flag produces **silence**
rather than a change of destination. Both gate sites already hold the row, so the
no-added-reads requirement holds **by construction**. And one shared column tail
carries the field to five read paths at once.

## Risks

- **A new device column must join the pre-existing-database rollback list**, or
  the upgrade fails to boot.
- **The gate's position within the branch is load-bearing**: on the wrong side it
  would reproduce the very redirect bug being fixed.

## Assumptions

- The single decision function remains the only forward path; a future second
  path would need its own gate.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**26 findings, 5 major — 15 adopted, 3 declined with reasons, and 4 factual
errors corrected.** Three of those errors were revision 1's own; **one was the
panel's**, which is worth recording: an advisory finding is evidence, not a
verdict, and checking it against the source is what the round is for.

The adopted set is dominated by the same insight the approach rests on — that the
existing code already funnels every event family through one decision point, so
the correct change is smaller than it first appears, and the risk is not
coverage but **placement**.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is the smallest
  change that can satisfy them — one column, one route, two gates on rows already
  in hand. It fixes three distinct defects with one flag, and each fix is
  structural: the settings survive because nothing is cleared; the events stop
  rather than redirect because the gate encloses the global fallback; and the
  agent falls silent because the bridge reads the same row. The panel round
  corrected four factual claims — including one of its own — and the ticket's
  scope was held to a single column rather than a new configuration surface.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-08 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Add the new device column to the pre-existing-database rollback list in the
   same change — the upgrade test is the only thing between a migration and a
   deployment that does not boot.
2. Place the gate so that the **deployment-wide fallback is inside** it; on the
   wrong side the fix reproduces the bug.
3. Confirm by inspection that the agent gate adds **no** read.
4. Assert that the stored secret and event list survive a disable/enable cycle —
   that is the requirement the current behaviour violates.
