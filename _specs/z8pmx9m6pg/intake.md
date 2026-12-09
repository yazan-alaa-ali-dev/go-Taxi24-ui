---
ticket: z8pmx9m6pg
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6pg"
  github: ""
---

# Intake — 28 · Fall back to SMS when every WhatsApp channel fails

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6pg` |
| Title | 28 · Fall back to SMS when every WhatsApp channel fails |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6pg |

## Goal

The service has exactly **one** delivery failover today, and it is narrow.

Ticket 19 gave the **AI agent reply path** the ability to re-send once from a
sibling device of the same account. When that sibling attempt also fails — or
when there is no sibling at all, which is **every deployment that has not
configured an account** — the reply is logged and abandoned.

The operator-facing send endpoints have **no failover whatsoever**: one client is
resolved from the request's device context and a WhatsApp error is returned to
the caller unchanged.

So the state an account admin actually hits — every WhatsApp number in the
account logged out, blocked, or refused — ends in a message that is not
delivered and, on the agent path, **is not even reported to anyone outside the
log**.

Add the one thing missing below the existing device chain: when every WhatsApp
channel available to the account has failed **and the failure proves nothing
reached WhatsApp**, deliver the same plain text to the recipient's dialable
number through an HTTP SMS gateway.

## User story

> As **an Account Admin**, I want **a text message that WhatsApp refused to
> accept from every number in my account delivered to the same recipient as an
> SMS through a configured SMS gateway**, so that **the customer still receives
> the message when the account has no usable WhatsApp channel left, instead of
> the message being silently dropped**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** One appended migration; the gateway is configured **entirely from the
environment**.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Where in the chain does SMS sit?**
   **Answer: last, never first** — below the existing device chain, not beside
   it.

2. **Who turns it on?**
   **Answer: per tenant.** A persistent account-level switch, defaulting **OFF**,
   independent of every other account and of every device. **An account that has
   not asked for it behaves bit-identically to today** (REQ-1).

3. **When is it allowed to fire?**
   **Answer: only when the failure proves nothing reached WhatsApp.** The same
   discipline ticket 19 established — a fallback after a possible acceptance is a
   duplicate delivery, not a rescue.

4. **How many gateways?**
   **Answer: one, deployment-level**, configured from the environment: URL,
   credential, sender id, timeout. The **credential never enters the database, a
   response, or a log line** (REQ-3).

5. **What can the switch endpoint change?**
   **Answer: the account and the boolean, and nothing else** — and the switch is
   readable through the existing account read route (REQ-2).

6. **Does the agent path report anything now?**
   **Answer: yes.** Today it logs and abandons; the stage gives both call sites
   one terminal exit with a recorded outcome.

## Readiness Status

`READY`
