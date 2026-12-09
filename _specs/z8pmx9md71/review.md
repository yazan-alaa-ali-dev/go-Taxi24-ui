---
ticket: z8pmx9md71
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-13
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md71"
  github: ""
---

# Review — z8pmx9md71

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **40 findings, 5 major**, every one answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the catalogue, the primitives, the masked-field rule and the 403
reading) and `plan.md` **revision 2**.

**Six findings changed the design and one changed the spec. Three defects were
found independently by two or more lenses, and the unanimous answer to all three
of revision 1's open questions was the same in each case.**

## Plan Summary

`permissions[]` already arrives, is already typed, and is already validated as a
string array before it is trusted. What is missing is everything that reads it.

The ticket builds the foundation only: a typed catalogue spelled exactly as the
wire spells it (with the two documented traps carried **in the catalogue
itself**), checking primitives that **hide rather than disable**, the
masked-field rule made executable, and 403 read as a **permission** rejection
rather than an identity one — with **no refresh and no logout**, provably.

## Risks

- **The masked-field rule is the quiet one.** Both natural readings are wrong and
  both look right, so the rule has to be executable before any screen reads a
  maskable field.
- **One requested mitigation is unavailable**, and the response says so rather
  than substituting something that looks equivalent.

## Assumptions

- The catalogue's spellings match the wire format exactly; a typo here is a
  permanently-hidden control.

## Open Questions

- None. The three the plan carried were each answered **unanimously**.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**40 findings, 5 major.** Three defects were found independently by two or more
lenses, and the unanimous answer to all three of revision 1's open questions was:
**cut the composite props, keep the redaction module separate, and stop the 403
wiring at the shared action-mutation hook.**

**One of the panel's mitigations turned out not to be available, and saying so is
part of the response.** The security lens asked that the 403 message gate on the
response envelope's code. The reference's error table gives that row a code of
**`—`** — there is **no code to gate on**. The finding is real; the fix is the
other half of its own suggestion, and revision 2 takes that half. Recording the
unavailability is what keeps the disposition honest rather than appearing to
adopt something that was not adopted.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is deliberately a
  foundation — it builds what later screens will stand on and changes none of
  them. Its three design commitments each close a documented trap rather than a
  hypothetical one: the catalogue removes role-name checks, the wrapper hides
  rather than disabling, and the masked-field rule becomes executable before any
  screen can get it wrong. The 403 reading is the difference between a control
  the user may not use and a session they no longer have. The panel round was
  unanimous on all three open questions, and the one mitigation it could not
  supply is recorded as unavailable rather than papered over.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-13 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Prove 403 causes **no refresh and no logout** — executably, not by assertion.
2. Keep key presence and permission in **separate** modules; they are two
   authorities and must not import each other.
3. Spell every catalogue constant exactly as the wire does; a typo hides a
   control permanently.
4. Exercise the primitives against the **real** store — and note that with no
   renderer, that requires exposing pure selectors rather than testing hooks.
5. Record the unavailable 403 code in the artifacts, so the next ticket does not
   re-propose it.
