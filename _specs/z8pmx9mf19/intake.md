---
ticket: z8pmx9mf19
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf19"
  github: ""
---

# Intake — 9 · Build the account devices surface

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf19` |
| Title | 9 · Build the account devices surface — membership, reply order, send state and webhook |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf19 |

> **Depends on:** 6 (typed clients), 7 (the route), 8 (the account detail page)

## Goal

The reply path of an account is currently something an operator **infers from
behaviour**. Which devices an account owns, which is tried first, which is
blocked, and whether a device's webhook is even switched on — **none of those
questions has a screen.** The account detail page renders a device *count* and an
empty state.

## The two traps this screen is built around

Both are traps rather than features, and both are the reason it is worth building
carefully.

**1 — Two endpoints answer "which devices does this account own", and only one of
them is right.** One reads the **device rows** — which is what the reply path
itself reads — and the other reads the **live registry**, which carries
connection state but **cannot show a row the registry did not load**. Building
the membership list from the registry **silently drops devices** — and the *next*
thing an operator does is change the order, which then submits a list missing
those devices and is **refused**. The join must be a **left join on the rows**.

**2 — Two different operations both look like "turn the webhook off".** Emptying
the URL is a **deletion**: it erases the URL, the secret **and** the event list,
and the device's events then fall back to the **deployment-wide** webhook list —
so events keep going out, just somewhere else. Disabling the flag is **silence**:
nothing is delivered, nothing falls back, and the AI agent bridge is not called,
so no automatic reply reaches the customer.

**A UI that conflates them either leaks a customer's events to the wrong endpoint
or silently stops answering them.**

## User story

> As **an Account Administrator**, I want **to see, order, block, add and
> configure the devices of an account in one place**, so that the reply path is
> something I can read rather than infer.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** No dependency added; no runtime file touched.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Which endpoint backs the membership list?**
   **Answer: the rows** — with the registry left-joined for connection state.
   The reverse order silently drops devices and then breaks the reorder.

2. **Are the two "turn it off" operations distinguished?**
   **Answer: yes, explicitly** — deletion and silence are presented as different
   actions with different consequences.

3. **Does the generic device-creation action leave the device dashboard?**
   **Answer: no — and that was a specification change.** Removing it would have
   **replaced a working button with a guaranteed refusal** for the seeded
   ordinary role.

4. **Is the webhook secret rendered?**
   **Answer: never** — an added criterion.

5. **Does skipping TLS verification say what it costs?**
   **Answer: yes** — an added criterion; and a non-`https:` URL is **noticed**
   rather than silently accepted.

## Readiness Status

`READY`
