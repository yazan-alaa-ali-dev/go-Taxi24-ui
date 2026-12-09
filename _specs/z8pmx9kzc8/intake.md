---
ticket: z8pmx9kzc8
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc8"
  github: ""
---

# Intake — 17 · Carry `account_id` and `transport` in the outbound webhook

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands (see `ticket.md > Delivery note`). Reconstructed from
> `spec.md` and `plan.md`; it does **not** claim an `/intake` stage ran on
> 2026-08-25.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9kzc8` |
| Title | 17 · Carry `account_id` and `transport` in the outbound webhook |
| Owner | developer |
| Created | 2026-08-25 |
| ClickUp | https://app.clickup.com/t/z8pmx9kzc8 |

> **Depends on:** 16 · **Blocks:** 18

## Goal

Ticket 16 gave devices an account and a transport, but nothing outside the
database can see either. An integrator receiving a webhook knows which JID the
event arrived on and nothing about the operator it belongs to, so any per-account
reasoning costs a round trip back to the server — **on every message**.

Carry both values in the event, taken from a device row the path **already
reads**.

## User story

> As **an integrator consuming the outbound webhook**, I want **each event to
> tell me which account and which channel it arrived on**, so that **my agent can
> reason about the account without querying the server back**.

## Scope as qualified

Purely additive: every existing top-level field keeps its value **byte for byte**,
so no current consumer breaks. Two fields on the webhook payload and the same two
on the agent request — and **no additional storage read** on the forward path.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (CON-1). Branch cut from `ticket/z8pmx9kzc7` (the account layer), not
`main`.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Where do the two values come from?**
   **Answer: a device row the forward path already reads** — no third query. The
   forward path runs on a **per-event goroutine** that already performs an
   indexed lookup (a second in the fallback case) plus an HTTP call; a third read
   buys nothing.

2. **Does a device with no dashboard webhook report its account?**
   **Answer: yes — and getting this wrong was the whole risk.** A device attached
   to an account with no `webhook_url` has *no webhook config* (correctly — the
   caller falls back to the global `WHATSAPP_WEBHOOK` list) and *a perfectly good
   account*. Conflating the two questions would have shipped `account_id: ""` for
   the **majority** deployment (AC-5).

3. **What happens when the device cannot be resolved to a row?**
   **Answer: the event still forwards**, `account_id` reads as absent — not as an
   error — and the case is **logged**, so it is documented behaviour rather than
   a gap found later (AC-8, AC-9). `GetDeviceRecordByJID` refuses the ambiguity
   of two companion slots rather than guessing a sibling, and that behaviour is
   load-bearing and unchanged (CON-3).

4. **Is a stored `transport` outside the closed list echoed through?**
   **Answer: no.** It passes through the closed list on read and reports
   `whatsmeow`, because a consumer may branch on it (AC-1).

5. **Is anything added to `agentResponse`?**
   **Answer: no** — asserted structurally (AC-4).

6. **Is the agent payload withheld when signing is off?**
   **Owner decision: no — the fields are sent regardless.** The review panel
   proposed withholding them when the endpoint is per-device and
   `AGENT_WEBHOOK_SIGN` is false. Signing is switched off **deliberately as a
   testing configuration** in this deployment, and withholding data from that
   configuration defeats its purpose. The mitigation is therefore **operational**
   — turn signing on outside testing — not conditional. The residual exposure is
   stated in `verify.md > Known and accepted`.

7. **Does anything read `account_id` to make a routing decision?**
   **Answer: no — that is ticket 18.**

## Readiness Status

`READY`
