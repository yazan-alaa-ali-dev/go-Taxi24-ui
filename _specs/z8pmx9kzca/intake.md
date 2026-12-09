---
ticket: z8pmx9kzca
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzca"
  github: ""
---

# Intake — 19 · Fail over by priority inside a single account

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran on 2026-08-25.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9kzca` |
| Title | 19 · Fail over by priority inside a single account |
| Owner | developer |
| Created | 2026-08-25 |
| ClickUp | https://app.clickup.com/t/z8pmx9kzca |

> **Depends on:** 16, 17, 18 · Branch cut from `ticket/z8pmx9kzc9`

## Goal

Ticket 18 taught the reply path which account the arrival device belongs to and
which channel it speaks, and put a mandatory transport gate at the send exit. It
shipped **no failover**: when the arrival device cannot send, the reply is simply
not sent.

Add the failover — **and the four guards that make it safe rather than harmful.**

## The dangerous version, named up front

The harmful version of this feature is easy to write and hard to notice. It:

- retries a send that WhatsApp **already accepted**, so the customer receives the
  same answer twice, from two different numbers;
- walks out of the account and answers from **a stranger's number**;
- re-reads the fleet on **every green message**;
- writes `UPDATE devices` on **every transient socket drop**.

So the deliverable is not "a retry". It is a **pure ordering function**, a
**lazy** sibling read confined to the failure branch, an account boundary
enforced **in SQL**, and a switch rule that fires only on failures that happen
**before** anything was sent.

## User story

> As **an operator whose first number got blocked**, I want **the reply to go out
> from the next number in the same account**, so that **the customer still gets
> an answer instead of silence — and never from a number belonging to someone
> else**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (CON-1). `ui/rest/send.go` and `ui/mcp/send.go` are untouched (CON-2), and
`getMigrations()` is not extended.

## Open questions

Recorded with the answers the delivered design embodies.

1. **What proves it is safe to try a second send?**
   **Answer: an enumerated allowlist of conditions that prove the first wrote
   nothing** — and nothing else. Every other failure, **including an unrecognised
   one**, ends the message. One lost message beats two contradictory ones
   (NFR-2).

2. **Is the account boundary a Go filter?**
   **Answer: no — a SQL predicate.** A sibling of another account, or an
   implicit-account (`account_id = ''`) row, is **never returned by the query**,
   so the boundary survives a coding mistake (REQ-2, NFR-3).

3. **When is the sibling read issued?**
   **Answer: lazily** — only when the arrival device cannot send, and only after
   the agent has answered. The green path pays **+0 device-row reads and +0
   fleet snapshots** against the ticket-18 baseline (REQ-3, NFR-1).

4. **Does a failing device get marked blocked?**
   **Answer: only after a repeat threshold on a *terminal* signal, and only when
   the stored value actually changes** (REQ-8, NFR-4). `send_state = 'blocked'`
   is never cleared automatically, so its default must be "do not write".

5. **Can the operator surface and the send path disagree?**
   **Answer: no — the eligibility a device is shown with is computed by the same
   function the send path consults** (REQ-10, NFR-6).

6. **Is there load balancing?**
   **Answer: no.** Priority exists for **failure only** (CON-6).

7. **Is a new `domains/routing` package created?**
   **Answer: no.** Every `src/domains/*` package today is DTOs and interfaces
   with no algorithms; the ordering function is unexported, beside its single
   caller (CON-7, AC-1).

8. **Does the account boundary prevent privilege escalation?**
   **Answer: no — accidents only, and this is stated rather than implied.** Basic
   auth is a flat credential list, so any authenticated caller can attach any
   device to any account, and after this ticket that action reroutes live
   customer traffic. It grants **no new capability** — the same credential can
   already send from any device directly — but the user story's "never from a
   number belonging to someone else" means "never outside the `account_id`
   column", and that column is writable by anyone holding the shared credential.
   The mitigation available today is setting `send_state=blocked` (CON-8).

## Readiness Status

`READY`
