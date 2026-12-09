---
ticket: cu-z8pmx9kcv9
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv9"
  github: ""
---

# Intake — 06 · Build the omni agent bridge for inbound messages

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-18.

## Ticket Reference

| Field   | Value                                                |
| ------- | ---------------------------------------------------- |
| Slug    | `cu-z8pmx9kcv9`                                      |
| Title   | 06 · Build the omni agent bridge for inbound messages |
| Owner   | developer                                            |
| Created | 2026-08-18                                           |
| ClickUp | https://app.clickup.com/t/z8pmx9kcv9                 |

> **Execution order:** 06 of 15 · **Depends on:** 03, 05 · **Blocks:** 07, 08, 10, 15
> **Reference:** `gowa-study-ar.html` §05, §08

## Goal

Join the two halves tickets 03 and 05 built — the `message_debug` store, and the
agent configuration plus phone-format helpers — into a working round trip: a
customer writes to a WhatsApp number and gets an AI answer back **from that same
number**, with no human in the loop and no conversation jumping to a second
number.

This is the ticket that makes the product work commercially.

## User story

> As **a CUSTOMER**, I want to **send a WhatsApp message and receive an AI answer
> from the same number I wrote to**, so that **I get help immediately without a
> human agent and without the conversation jumping to another number**.

## Scope as qualified

One new outbound path — not a reuse of the existing one. `submitWebhook` cannot
serve this: it is fire-and-forget, checks only the HTTP status, **discards the
response body**, and carries a 10-second budget with five retries. The omni API
returns `{reply, metadata_debug}` **inside** that body; an AI answer needs a
minute, not ten seconds; and it must never be retried, because a retry produces
two different answers to one question.

So the bridge is added beside the generic webhook, which is left untouched for
its other consumers.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No.** The deliverable is one new file under
`src/infrastructure/whatsapp/`, one refactor, one call line, and a `readme.md`
paragraph. No **deployment runtime file** is in scope, and `.env.example` stays
excluded exactly as in ticket 05.

**Dependency note carried forward:** ticket 05's configuration and phone helpers
are a hard dependency and are **not on `main`**. The branch is therefore cut from
`ticket/cu-z8pmx9kcv8` and the PR targets that branch, not `main`.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Can the existing webhook path carry the agent call?**
   **Answer: no, and the reasons are structural.** It discards the response body
   the agent's answer lives in; its 10-second budget is an order of magnitude too
   short; and its five retries would produce several different answers to one
   question. A separate path is the only correct shape.

2. **Does the bridge run inline on the event goroutine?**
   **Answer: no.** whatsmeow dispatches event handlers **synchronously**, so a
   90-second agent call would stall every subsequent event for that device —
   receipts, storage, webhook forwarding. It detaches, following
   `handleWebhookForward`'s existing precedent.

3. **How does the reply avoid leaving from the wrong number?**
   **Answer: it leaves on the exact `*whatsmeow.Client` that received the
   message.** No device lookup, no "default client" fallback (AC-1, NFR-1).

4. **What stops the bridge answering its own reply?**
   **Answer: `IsFromMe` is skipped** — and, as the panel later added, a sender
   that is itself a paired device on this server is skipped too, because
   `IsFromMe` alone does not stop two local devices messaging each other into an
   unbounded paid loop (AC-9, NFR-2).

5. **Is the agent call put behind an `AgentTransport` interface now, as
   `gowa-study-ar.html` §08 recommends?**
   **Answer: no — deferred to ticket 15.** One implementation, one caller, and an
   `httptest.Server` exercises the real signing header, status handling and
   transport behaviour that a mock would stub out. The interface is a mechanical
   refactor local to one file once a second implementation exists.

6. **Is `metadata_debug` written against the inbound message or the reply?**
   **Answer: the delivered reply's WhatsApp message id** — the id returned by
   `SendMessage`, which is the reading the ticket-04 read path needs (AC-7).

## Readiness Status

`READY`
