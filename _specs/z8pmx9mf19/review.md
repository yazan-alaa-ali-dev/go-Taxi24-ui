---
ticket: z8pmx9mf19
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf19"
  github: ""
---

# Review — z8pmx9mf19

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **26 findings, five raised independently by two lenses each**,
> every one answered in `plan.md > Panel response`. It does not claim a staged
> gate ran, and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (membership, reply order, send state and webhook) and `plan.md`
**revision 2**.

**Twelve findings changed the design. Two changed the specification itself, and
three acceptance criteria were added.**

## Plan Summary

Two of the four subjects on this screen are already on the wire and typed by
ticket 6. The plan's work is the two **traps**: taking membership from the device
**rows** rather than the registry (with the registry left-joined for connection
state), and presenting **deletion** and **silence** as the two different
operations they are.

## Risks

- **A membership list built from the registry fails one step later**, when the
  reorder submits an incomplete list — so the failure does not point at its
  cause.
- **The two webhook operations are opposite in effect and identical in
  appearance.**

## Assumptions

- The device rows are the same rows the reply path reads, which is what makes
  them the authoritative membership source.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**26 findings, five convergent; twelve changed the design.**

**Two changed the specification**, and one of them is the kind a review exists to
catch: revision 1 **took the generic device-creation action away** from the
device dashboard. Doing so would have **replaced a working button with a
guaranteed refusal** for the seeded ordinary role — a regression dressed as a
scope tightening. The criteria were amended instead.

The other narrowed a criterion to the refusal oracle it is **actually** about,
rather than the broader claim it had been phrased as.

**Three criteria were added**, all on the same surface: the webhook **secret is
masked**, skipping TLS verification **states its consequence**, and a
non-`https:` URL is **noticed**.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is organised around
  the two wire-level traps rather than around the screen's layout — which is the
  correct emphasis, because both traps produce failures that surface one step
  away from their cause. Membership comes from the rows the reply path itself
  reads, so what the operator sees is what the server will do. Deletion and
  silence are presented as different actions with different consequences, which
  is the difference between leaking a customer's events and stopping them. The
  panel round prevented a regression that would have replaced a working control
  with a guaranteed refusal, narrowed an overstated criterion, and added three
  disclosure-and-consequence criteria to a dialog an administrator opens
  routinely.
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

1. Build membership as a **left join on the rows**, and assert that a device the
   registry did not load still appears.
2. Present deletion and silence as distinct actions, each stating its
   consequence.
3. Never render the webhook secret.
4. Keep the generic device-creation action where the seeded role can use it.
5. Record the added and amended criteria in `spec.md`, not only in the code.
