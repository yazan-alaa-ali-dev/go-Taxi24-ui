---
ticket: z8pmx9mb5r
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-09
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mb5r"
  github: ""
---

# Intake — 29 · Record and return who sent each outbound message

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mb5r` |
| Title | 29 · Record and return who sent each outbound message |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mb5r |

## Goal

Every outbound message this server produces is stored through one write reached
from **five different origins** — the send endpoints, the MCP tools, the Chatwoot
outbound agent reply, the AI agent bridge, and the static auto-reply — and it
stores the same identity for all of them: the sending **device's** own JID.

The device is already its own column, so that field adds nothing, and the
**authorship** of the message is discarded at the moment it is written.

The result: an account admin reviewing what a customer was told sees one
anonymous "from me" on a human reply, on an AI agent reply, and on a static
auto-reply alike. Neither a person nor an automation can be held accountable for
a specific message, and there is no way to tell a machine answer from a human one
without reading the AI diagnostics — which are themselves permission-gated and
exist only when diagnostics were collected.

**The information is present at send time on every one of those paths and is
simply dropped on the floor.**

## User story

> As an **Account Admin**, I want **to see, for every message this server sent to
> a WhatsApp number, which origin produced it — a named API user, an MCP tool
> call, a Chatwoot agent, the AI agent webhook reply, or the static auto-reply —
> and to get that origin back on the message-listing endpoint**, so that **I can
> tell a human reply apart from a machine reply and hold a specific person or
> automation accountable for what a customer was told**.

## Scope as qualified

Three additive columns, one context stamp, five capture points, three response
fields and one permission.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** Three appended columns.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Are historical rows backfilled?**
   **Answer: no — and never guessed.** A row written before the migration reads
   back "origin not recorded", and is **never rendered as a guess**.

2. **Where does the origin value live?**
   **Answer: one value, one home.** The origin type, its closed vocabulary and
   its context stamp live **together**, in the one package all six capture points
   and the storage layer already reach — and which imports nothing that could
   close a cycle back. Putting the stamp beside the vocabulary means the setter,
   the reader and the validator **cannot drift into three packages**.

3. **A struct or three loose context values?**
   **Answer: a struct.** Three flat values beside each other is three chances for
   one of them to be missing.

4. **Is the origin readable by everyone?**
   **Answer: no** — it is gated by a new permission of its own.

5. **Is the name resolved at read time?**
   **Answer: it must be account-aware if it is.** A read-time resolution that is
   account-blind re-opens the cross-tenant read ticket 27 closed — through a
   field rather than a route.

## Readiness Status

`READY`
