---
ticket: z8pmx9mf1b
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1b"
  github: ""
---

# Intake — 11 · Add account settings and wrap the operational screens in the account

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf1b` |
| Title | 11 · Add account settings and wrap the operational screens in the account |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf1b |

> **Closes phase 2.**

## Goal

Phase 2 built an account layer and **left the screens that predate it
untouched**. The result is a dashboard that is **correct on the wire and
dishonest on screen**:

- an ordinary user is offered a composer that **every submit will refuse**;
- a message that left over **SMS** is reported as a WhatsApp message **with a
  WhatsApp id**;
- a user who belongs to **no account** is told they have **no devices yet**.

Close the phase by making the existing screens tell the truth about two things —
**which account you are working in**, and **what you are allowed to do** — and by
adding the one account setting the backend exposes.

## User story

> As **a user of any role**, I want **the screens I already use to be honest
> about the account I am working in and about what I am allowed to do**, so that
> **I am never offered a control that will be refused, and never told a message
> was sent on WhatsApp when it left over SMS**.

## Readiness checks

- [x] Single focused outcome — three concerns sharing **one sentence**.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** The settings client was typed in ticket 6 and has had **no caller
since**.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Why do three concerns share one ticket?**
   **Answer: because they share one sentence** — *the screens must be honest
   about the account and about what you may do*. Two further candidates were cut
   as **scope creep**.

2. **What shape must the settings body have?**
   **Answer: a real JSON boolean.** A string, a number or an omitted field is
   refused and **nothing is written** — so **no code path may produce one**.

3. **What is shown while the current value is unknown?**
   **Answer: not a default.** The switch must not present a guessed state while
   the account list is still pending.

4. **What is the defect the panel found three times over?**
   **Answer: a successful write leaving the switch showing a stale value** —
   raised independently by all three lenses, which is the finding that most
   justifies the exercise.

5. **What was cut?**
   **Answer: two additional surfaces**, both as scope creep, with the reasons
   recorded rather than the work quietly dropped.

## Readiness Status

`READY`
