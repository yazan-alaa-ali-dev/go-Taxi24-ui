---
ticket: z8pmx9mf18
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf18"
  github: ""
---

# Intake — 8 · Build the accounts list and the account lifecycle

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf18` |
| Title | 8 · Build the accounts list and the account lifecycle |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf18 |

> **Depends on:** 6 (typed clients), 7 (the route)

## Goal

Onboarding a customer and offboarding one are today **operations of the
database**. There is no way to see which accounts exist, no way to create one,
and no way to end one — the account layer exists on the wire, ticket 6 typed it,
ticket 7 opened the route, and the screen still renders a placeholder.

## Why it is worth building carefully

**It is the first surface in this phase that destroys data, and what it destroys
cannot be recreated from this product.** Purging a device destroys its WhatsApp
session keys; re-pairing needs **physical access to the customer's phone**.

So the delete is **not a button with a confirmation** — it is a two-step
confirmation over a **partial-execution report**, because the endpoint
legitimately answers `200` having deleted nothing.

## The second goal, easy to get wrong

**One screen serves both audiences.** The listing already returns every account
to a global caller and only the caller's own account to everybody else, so the
account administrator's view is **the same component with one row in it**. No
branch produces that, and **no second "admin" screen is built — two screens doing
the same job diverge within a quarter.**

## User story

> As **a Super Administrator**, I want **to see every account, create one, and
> end one safely**, so that **onboarding and offboarding a customer are
> operations of the product rather than of the database**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** This ticket writes only the surface and modifies no module the earlier
tickets shipped.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Does the client branch on the audience?**
   **Answer: no.** The **server** scopes the response; the screen renders the
   rows it is given (REQ-1).

2. **Is a `200` from the delete a success?**
   **Answer: not necessarily** — the endpoint legitimately answers `200` having
   deleted **nothing**, so the confirmation is over a **partial-execution
   report**.

3. **What string confirms the destruction?**
   **Answer: the account id, not its name** — a deliberate deviation from the
   original acceptance criterion, settled **before any code was written**. The
   name is **not unique** (two accounts of one customer are routinely near
   identical) and it is **server-controlled text** that the surface layer already
   strips of Unicode control and bidi-override characters — precisely the
   characters that reorder what is rendered around them.

4. **Can an operator lock themselves out?**
   **Answer: yes — and it gained its own acceptance criterion** rather than being
   discovered in production.

## Readiness Status

`READY`
