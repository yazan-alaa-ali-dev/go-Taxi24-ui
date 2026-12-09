---
ticket: z8pmx9kzc9
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc9"
  github: ""
---

# Intake — 18 · Resolve the account and enforce the transport check on the reply path

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran on 2026-08-25.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9kzc9` |
| Title | 18 · Resolve the account and enforce the transport check on the reply path |
| Owner | developer |
| Created | 2026-08-25 |
| ClickUp | https://app.clickup.com/t/z8pmx9kzc9 |

> **Depends on:** 16, 17 · **Blocks:** 19

## Goal

The reply to an inbound message already leaves from the device it arrived on.
What the reply path does **not** know is which account that device belongs to, or
which channel it speaks. So there is nowhere to stand when ticket 19 adds
failover: nothing bounds the fallback to the account, and nothing stops a Meta
Cloud number — stored with a synthetic `@s.whatsapp.net` JID and therefore
**syntactically indistinguishable** from a real one — from being handed to
`client.SendMessage` and failing silently on the wrong channel.

Make those two facts available at the point of delivery, and turn the second into
an **enforced gate**. This ticket ships no failover; it makes failover safe to
add.

## User story

> As **an operator**, I want **the reply path to know which account and channel
> it is sending on**, so that **a Meta number can never be sent to through
> whatsmeow, and a later ticket can add failover inside the account boundary**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (CON-1). Branch cut from `ticket/z8pmx9kzc8`, not `main`.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Where do the account and transport come from?**
   **Answer: the row `runAgentBridge` already reads once and uses twice.** A third
   consumer is added; the read is not repeated, not moved, not widened — which is
   what makes the "+0 reads" criterion true **by construction** rather than by
   measurement alone.

2. **Does the gate read the JID shape or the column?**
   **Answer: the column, always.** A Meta number is stored with a synthetic JID
   that is syntactically valid, so a shape check is precisely the wrong test
   (AC-5).

3. **Is the gate fleet-wide?**
   **Answer: no, and the scope is stated rather than implied.** It sits at the
   send exit of the **agent reply path**. `auto_reply.go` sends on the same client
   for the same inbound event and is **not** gated — it reads no device row, so
   gating it would add a read to a second path. Operator-initiated sends are
   excluded by CON-2 (AC-4).

4. **Can a `meta_cloud` row even exist today?**
   **Answer: not through any API.** Migration 53 defaults the column to `''` and
   the accounts API never sets it. The gate is a guard for rows written by ticket
   20 and by direct database access — **it must be correct before such a row can
   exist, not after** (CON-5).

5. **Can anything in the agent's response steer delivery?**
   **Answer: no.** A returned `account_id` or `device_id` is explicitly ignored;
   the selection inputs come solely from server state keyed by `message_id`, and
   the response supplies **reply text only** (AC-7, AC-9, NFR-2).

6. **What happens when no row resolves?**
   **Answer: the reply is still delivered.** An unresolved account is a routing
   gap, not a delivery outage (NFR-5, AC-8, TC-8).

7. **Is the stale row a problem?**
   **Answer: acceptable here, and explicitly not later.** The row may be up to
   `AGENT_TIMEOUT` (90s) stale by delivery time. That is fine as a *description of
   the arrival device* — the channel a device speaks does not change while an
   agent thinks — and is **not** acceptable as a freshness source for anything
   ticket 19 selects (CON-4).

## Readiness Status

`READY`
