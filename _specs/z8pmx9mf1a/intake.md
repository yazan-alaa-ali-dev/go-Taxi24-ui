---
ticket: z8pmx9mf1a
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1a"
  github: ""
---

# Intake — 10 · Build the users administration surface

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf1a` |
| Title | 10 · Build the users administration surface — creation, editing, roles |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf1a |

> **Depends on:** 3 (identity), 5 (permissions), 6 (typed clients), 8 (accounts)

## Goal

Granting and revoking access to this deployment is currently **an environment
variable that fires once at boot**. Phase 1 replaced the shared credential with a
real identity and a typed permission layer; phase 2 gave those identities an
account to live in. What is still missing is the operation that **creates** one:
there is no way, from the product, to add a customer's operator, disable a
departing one, or reset a forgotten password.

## Why it is the most delicate ticket in the phase

**Not because the endpoints are many** — there are six, all already typed — but
because **the semantics of the fields are not obvious, and every one of the
non-obvious ones is destructive when it is got wrong**:

- an **absent** field and an **empty** field are **different instructions**, and
  an empty account is an attempt to leave a user able to address **no device**;
- every non-empty change **bumps the token epoch** and rejects every access and
  refresh token that user holds, **with no grace window**;
- the role list **replaces** the set rather than merging into it, so a partial
  selection **silently revokes the rest**;
- the password limit is **72 bytes, not 72 characters** — so an Arabic password
  of 30 characters is over the limit while the string's own length says 30.

**Each of those reaches a customer as "everyone was signed out" or "the operator
lost their permissions", and each is invisible from the outside until it
happens.**

## User story

> As **an Account Administrator**, I want to create a customer's operator,
> disable a departing one, and reset a forgotten password from the product, so
> that access is something I manage rather than something a boot-time variable
> decided once.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** The API layer already exists and is **not touched**.

## Open questions

Recorded with the answers the delivered design embodies.

1. **How does the edit path express "leave this alone"?**
   **Answer: through the dirty-fields pruner ticket 6 already wrote** — absent
   and empty stay **different instructions**, and the whole edit path depends on
   that distinction being preserved end to end.

2. **Is the role selection additive?**
   **Answer: no — it replaces.** A partial selection silently revokes the rest,
   so the UI must present it as a replacement rather than a toggle set.

3. **Is there a grace window on a change?**
   **Answer: none.** Every non-empty change rejects every token that user holds,
   immediately.

4. **How is the password length measured?**
   **Answer: in bytes.** Measuring characters accepts a password the server will
   refuse — and for non-Latin scripts the two numbers diverge sharply.

5. **Can a password reach the screen?**
   **Answer: yes — through the server's own rejection text**, which is why it is
   redacted **the way this repository already redacts two other credentials**
   rather than by a new mechanism.

6. **Are operator-controlled strings rendered as-is?**
   **Answer: no.** Every one this surface renders is **stripped of bidi
   overrides first**.

## Readiness Status

`READY`
