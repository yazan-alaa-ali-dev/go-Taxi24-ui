---
ticket: z8pmx9m6ah
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-02
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ah"
  github: ""
---

# Intake — 25 · Scoping and leak closure

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6ah` |
| Title | 25 · Scoping and leak closure — device ownership, debug/transcript redaction, WebSocket fan-out |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6ah |

> **Depends on:** 22, 23, 24 · **Blocks:** 26

## Goal

Ticket 24 made every route state the permission it requires. A permission answers
*what* a caller may do; it says **nothing about whose data**.

Today an authenticated user holding the read permissions can read **every**
account's devices, address **every** account's device by id, and — over a single
WebSocket connection — receive **every** account's events and the complete device
table of the deployment.

Close that gap.

## Why three leaks in one change

They are **one property**: the data a caller receives must match the account they
belong to. The WebSocket half ships here deliberately — a REST layer that claimed
isolation while the socket broadcast everything would make the claim **false**.

## User story

> As the operator of a gateway that fronts several customers' WhatsApp numbers, I
> want a user of account A to be unable to see, address, or receive events about
> a device of account B — and to be unable to read diagnostic fields their role
> does not carry — so that one deployment can host two customers without either
> being able to observe the other.

## Readiness checks

- [x] Single focused outcome (one property, three surfaces).
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** **No schema change and no data migration** either — rollback is a revert
of one commit, and the previous binary behaves exactly as before (NFR-2).

## Open questions

Recorded with the answers the delivered design embodies.

1. **Can the ownership check cost a query?**
   **Answer: no — zero additional queries on any authorization or fan-out path.**
   The owning account is cached on the in-memory device instance. The WebSocket
   filter runs **inside a per-event loop on the whatsmeow event path**, where a
   query is a defect, not a slowdown (REQ-1, NFR-1).

2. **How many places may express the rule?**
   **Answer: exactly one.** A single pure function over a principal and an
   account id, called by every site. **A second copy of "does this principal own
   this device" is the defect this ticket exists to prevent recurring** (REQ-2,
   NFR-4).

3. **Does a refusal reveal that the device exists?**
   **Answer: no — indistinguishable from a device that does not exist** (REQ-4).

4. **May a caller-supplied account filter widen the set?**
   **Answer: never.** It may narrow, never widen (REQ-5).

5. **Are redacted fields fetched and discarded?**
   **Answer: no — the storage fetch is *skipped***, not performed and thrown away
   (REQ-6).

6. **What happens to a caller the server cannot identify?**
   **Answer: fail closed** — treated as holding neither diagnostic permission
   (REQ-7). And because of that, the non-HTTP entry point must present an
   **explicit system identity**, so fail-closed redaction does not silently strip
   fields from a surface that has no HTTP principal to stamp (REQ-8).

7. **Is it enough to route a broadcast to the right recipients?**
   **Answer: no.** A payload that embeds a device list must be narrowed **per
   recipient**, not merely delivered to the right ones (REQ-10).

8. **Does the wire format change?**
   **Answer: no**, except the single field explicitly named in the acceptance
   criteria (NFR-3).

## Readiness Status

`READY`
