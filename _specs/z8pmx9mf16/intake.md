---
ticket: z8pmx9mf16
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-14
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf16"
  github: ""
---

# Intake — 6 · Add the account scope store and the accounts/users API layer

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf16` |
| Title | 6 · Add the account scope store and the accounts/users API layer |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf16 |

> **Blocks:** the four phase-2 administrative screens

## Goal

Phase 2 adds three administrative surfaces — accounts, account devices, and
users. Four tickets will build those screens. **This one builds the two things
all four of them stand on, and changes no screen at all**: the primitive that
owns *which account the operator is looking at*, and the typed request layer for
the endpoints those screens call.

## Why one ticket rather than the first slice of four

A single fact about the backend, and the whole phase rests on it:

> **The account is not a scope on the wire.**

There is no account header, no impersonation request and no account-switch
endpoint. **Exactly one thing carries scope to the server — the device id** — and
the backend derives the account from the ownership of that device. Everything the
UI calls "the current account" is therefore a **client-side lens**: it narrows
the list of devices the operator may pick from, and the device selection does the
rest.

## The consequence, which is the phase's most expensive possible bug

If the lens changes but the device selection does not, the very next request
leaves carrying a device belonging to the **previous** account — and the backend
answers `404 DEVICE_NOT_FOUND`, **byte for byte the same body** it gives for a
device that never existed, because a `403` there would confirm the device exists.

**The operator sees a dashboard that has silently gone blank with no diagnosis
available anywhere.**

So the lens and the device selection must move in **one** state write.

Building this once, centrally, is also what keeps four later tickets from each
inventing their own answer to "which devices am I looking at", and then
disagreeing.

## User story

> As **a Frontend Engineer**, I want **the account scope primitive and the typed
> API clients for accounts and users**, so that the four screens built on them
> share one answer instead of four.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** Ten files added, seven edited, **no screen touched**.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Does the account travel on the wire?**
   **Answer: no.** It is a client-side lens only; the device id is the sole
   carrier of scope.

2. **Can the lens change independently of the device selection?**
   **Answer: it must not.** One action, one synchronous state write, clearing the
   device selection in the same call — because the alternative is a silent blank
   dashboard with no diagnosis.

3. **Why is a mismatch undiagnosable?**
   **Answer: because the backend deliberately returns the same body** for "not
   yours" as for "never existed" — a `403` there would confirm the device exists.

4. **Are the wire shapes guessed?**
   **Answer: no — they are documented, and that was the decisive correction.**
   The first design declared four shapes "undocumented" and chose a defensible
   reading for each. **All four are documented**: the reference carries a
   complete embedded API specification that the first pass never read, having
   stopped at the prose sections. **One of the four guesses was outright wrong**
   and would have made every device reorder fail.

## Readiness Status

`READY`
