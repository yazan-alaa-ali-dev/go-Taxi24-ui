---
ticket: z8pmx9md71
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-13
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md71"
  github: ""
---

# Intake — 5 · Expose a typed permissions layer from `/auth/me`

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9md71` |
| Title | 5 · Expose a typed permissions layer from `/auth/me` |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9md71 |

> **Depends on:** `z8pmx9md6x`–`z8pmx9md70` · **Blocks:** the phase-2 screens

## Goal

The four tickets before this one built a session — a same-origin proxy, a store
that owns the token pair, a login screen and a route guard, and a refresh layer
that keeps it alive. **All four answer one question: *who is this?***

**None of them answers the second one: *what may they do?***

`permissions[]` arrives on every principal read and is stored — the diagnostics
view even counts it — and then **nothing reads it**. Every control is rendered
unconditionally, so an ordinary account is shown a send box it will be refused
at, pin and archive buttons it cannot use, and device actions that end in a 403.

## The rule the backend forces

Permissions are **compile-time constants** in the backend; roles are **rows in a
database**, so an operator can compose a fourth role without a redeploy. The
golden rule that follows is one sentence: **rely on `permissions[]`, not on the
role name.**

## The quieter failure

The reference calls it "the thing that causes the most silent bugs": this backend
masks a field by **deleting the key**, not by nulling it. Comparing a masked
boolean to `false`, or defaulting a masked string with `||`, are **both wrong and
both look right**. The rule that replaces them — **check the key, not the value**
— has to be written down somewhere **executable** before any screen starts
reading a maskable field.

## Scope as qualified

The **foundation** and nothing on top of it:

1. the permission catalogue as **typed constants**, spelled exactly as the wire
   format spells them, with the two documented traps **in the catalogue itself**;
2. **checking primitives** — a hook, a composite check, and a component wrapper
   that **hides rather than disables**;
3. the **masked-field rule**, documented and given a helper;
4. **403 as a permission rejection, not an identity one** — a message a human can
   act on, and **provably no refresh and no logout**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.**

## Open questions

Recorded with the answers the delivered design embodies.

1. **Does the wrapper hide or disable?**
   **Answer: hides.** A disabled control advertises a capability the user does
   not have and invites the 403 the guard exists to spare them.

2. **Is 403 an identity failure?**
   **Answer: no — and proving it is part of the deliverable.** It must trigger
   **no refresh and no logout**, and the proof is executable rather than
   asserted.

3. **Can the 403 message be gated on an error code?**
   **Answer: no — the mitigation is not available.** The reference's error table
   gives the 403 row a code of **`—`**: there is no code to gate on. The finding
   behind the request is real, so the **other half** of its own suggestion is
   taken instead — and saying so is part of the response.

4. **How far does the 403 wiring go?**
   **Answer: it stops at the shared action-mutation hook** — the unanimous answer
   to one of the open questions.

5. **Do the composite props ship?**
   **Answer: no — cut.** Also unanimous across the lenses.

6. **Is the redaction rule folded into the permissions module?**
   **Answer: no — kept separate.** Key presence and permission are two different
   authorities and must not import each other.

## Readiness Status

`READY`
