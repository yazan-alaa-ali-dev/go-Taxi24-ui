---
ticket: z8pmx9mf1a
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1a"
  github: ""
---

# Review — z8pmx9mf1a

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **28 findings**, every one answered in `plan.md > Panel response`,
> **17 of which changed the design**. It does not claim a staged gate ran, and
> the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (creation, editing, roles, disable, password reset) and `plan.md`
**revision 2**.

## Plan Summary

**The API layer already exists and is not touched.** Ticket 6 typed all six
endpoints, wrote the dirty-fields pruner the whole edit path depends on, modelled
the creation body as a **union so the both-or-neither shape does not compile**,
and added the query key. The rejection-message table already carries every
rejection this surface can produce.

So the ticket is the surface, and its difficulty is **entirely in the semantics
of four fields** — absent versus empty, the epoch bump with no grace window, the
role list replacing rather than merging, and the 72-**byte** password limit.

## Risks

- **Each field-semantics mistake reaches a customer** as "everyone was signed
  out" or "the operator lost their permissions", and **each is invisible from the
  outside until it happens**.
- **A password can reach the screen through the server's own rejection text.**

## Assumptions

- The pruner's absent/empty distinction is preserved end to end; the edit path
  has no meaning without it.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**28 findings; 17 changed the design.** The three most consequential outcomes:

1. **The rejection-message table is now not modified at all.** Revision 1 would
   have extended a file that already carried everything needed — a smaller diff
   reached by reading what was already there.
2. **A password can reach the screen through the server's own rejection text**,
   and is redacted **the way this repository already redacts two other
   credentials** — reusing an existing mechanism rather than inventing a third.
3. **Every operator-controlled string this surface renders is stripped of bidi
   overrides first** — because the hazard is the *interpolation into a sentence*,
   where the reordering acts on the surrounding text.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is correctly scoped
  as a surface over primitives already typed and tested — it touches neither the
  API layer nor the rejection table. Its real subject is the four field semantics
  that are destructive when got wrong, and it addresses them where they can be
  enforced rather than remembered. The panel round removed an unnecessary
  modification, closed a credential-disclosure path by reusing the existing
  redaction, and required bidi stripping on every operator-controlled string.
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

1. Measure the password limit in **bytes**, not characters.
2. Present the role selection as a **replacement**, not a toggle set.
3. Preserve the absent/empty distinction through the pruner end to end.
4. Warn that a change rejects every token that user holds, with **no grace
   window**.
5. Write the field semantics as **executable rules**, so a later edit that gets
   one wrong fails the build rather than a customer.
