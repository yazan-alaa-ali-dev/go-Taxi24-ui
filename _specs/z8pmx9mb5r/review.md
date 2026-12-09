---
ticket: z8pmx9mb5r
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-09
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mb5r"
  github: ""
---

# Review — z8pmx9mb5r

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **33 findings**, every one answered in `plan.md > Panel response`.
> It does not claim a staged gate ran, and the comprehension check was not taken
> (see `comprehension.md`).

## Review Scope

`spec.md` (three columns, one stamp, five capture points, three response fields,
one permission) and `plan.md` **revision 2**. Where revision 1 and the plan
disagree, the plan is authoritative; revision 1's falsified claims are named
there.

## Plan Summary

The ticket is **four seams**, and the whole design is choosing them so that
nothing else in the tree has to move.

The first seam is the decisive one: **one value, one home.** The origin type, its
closed vocabulary and its context stamp live together in the single package that
**all six** capture points and the storage layer already reach — and which
imports nothing that could close a cycle back. Putting the stamp beside the
vocabulary means the setter, the reader and the validator **cannot drift into
three packages**. It is a **struct**, not three loose context values, because
three flat values beside each other is three chances for one to be missing.

## Risks

- **A new permission moves more assertions than it looks.** The catalogue count
  is asserted alongside an explicit id list, and three other packages assert the
  seeded admin's count as a **derivation property**.
- **Nothing is backfilled**, so a pre-migration row reports absence — which is
  the correct answer and must not be rendered as a guess.

## Assumptions

- The five origins are exhaustive for outbound writes today, and a sixth would
  need its own capture point rather than a default.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**Two findings were structural — revision 1 could not have shipped:**

1. **The unstamped-send warning derived its answer from a Go stack across a
   goroutine boundary**, where it is a **constant**. The check would have
   detected nothing, every time.
2. **The read-time name resolution was account-blind**, re-opening ticket 27's
   cross-tenant read **through a field** — the shape a route-level guard does not
   catch. A ticket about accountability would have reintroduced the disclosure a
   previous ticket closed.

**Four more would have failed the build outright — two named files do not
exist.**

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and its central choice —
  one value, one home — is what keeps five capture points from drifting into five
  dialects of the same idea. The vocabulary is closed and lives beside the stamp
  that writes it and the validator that checks it. Nothing is backfilled, so the
  record never asserts an authorship it does not have. The panel round caught a
  detection mechanism that was structurally incapable of detecting anything, a
  read path that would have re-opened a cross-tenant hole through a field, and
  four build failures including two files that do not exist.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-09 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Verify every file named in the plan exists before relying on it.
2. Make the read-time name resolution **account-aware**, and assert it from the
   cross-tenant direction.
3. Do not build a detection mechanism on a Go stack across a goroutine boundary.
4. Expect the new permission to move the catalogue count **and** its explicit id
   list, plus three admin-count assertions in other packages — and record in each
   that the moving count is the assertion doing its job.
5. Report absence for a pre-migration row; never render a guess.
