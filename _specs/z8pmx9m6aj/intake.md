---
ticket: z8pmx9m6aj
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-03
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6aj"
  github: ""
---

# Intake — 26 · User and account administration

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6aj` |
| Title | 26 · User and account administration — admin creates an account and its users |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6aj |

> **Depends on:** 22, 23, 24, 25

## Goal

Tickets 22–25 built an identity layer that **nobody can populate**. There is a
users table, a role/permission catalogue, a login endpoint, an enforcement guard
and a scoping rule — and exactly **one** way to create an identity: an
environment variable that fires once, only on an empty table, and produces a
single administrator with a **blank** account.

That administrator can create accounts and attach devices, but **cannot create a
second person**. So a deployment either has one god-user or it has nobody — and
the tenant isolation ticket 25 shipped **has no tenants to isolate**: the only
principal in the system holds the account-management permission, which the device
rule grants every device by definition.

Close the loop.

## User story

> As the operator of a gateway that fronts several customers' WhatsApp numbers, I
> want to log in as the bootstrap administrator and create a customer's account
> together with its first user in a **single atomic call**, give that user a role,
> and attach a device to the account — so that the customer's user can log in and
> see exactly their own account's devices and chats, cannot send, and cannot read
> the diagnostic fields their role does not carry.

## Why it matters

**It is the ticket whose acceptance criteria describe the end-to-end outcome the
whole programme exists to deliver.**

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

1. **Can a user and a new account be created together?**
   **Answer: yes, atomically.** The creation endpoint accepts **either** an
   existing account **or** an inline account definition, and both rows are
   committed together or neither is written (REQ-1).

2. **When does a change take effect?**
   **Answer: on the very next request** — not at the next token expiry and not at
   the next restart. Any change to a user's roles, account, status or password
   **bumps the token epoch in the same transaction as the change that motivates
   it**, and the in-memory principal cache is rebuilt after any committed
   identity write (REQ-4, REQ-5).

3. **What happens to a deleted user's sessions?**
   **Answer: every refresh-token family is revoked in the same transaction as the
   delete** (REQ-6).

4. **Can a user hold more than one role?**
   **Answer: yes** — the effective permission set is the **union** of their
   roles' grants (REQ-3).

5. **Can this surface ever return a password hash?**
   **Answer: no — structurally.** No type this surface returns has a field
   **capable** of carrying the hash (REQ-8).

6. **Is an account one user?**
   **Answer: no** — the account column is deliberately **not** unique (REQ-9).

7. **What is the recovery path if the last administrator is lost?**
   **Answer: there is none at the API level.** The bootstrap variable **cannot**
   fire against a populated table — it is skipped whenever any user exists. That
   turns the last-admin interlock from a nicety into the only thing standing
   between a mistyped id and an unadministrable deployment, and it is recorded
   here rather than discovered later.

## Readiness Status

`READY`
