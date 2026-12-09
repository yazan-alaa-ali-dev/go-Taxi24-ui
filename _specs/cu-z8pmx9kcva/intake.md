---
ticket: cu-z8pmx9kcva
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-20
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcva"
  github: ""
---

# Intake — 07 · Transcribe voice messages to text via ElevenLabs Scribe v2

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-20.

## Ticket Reference

| Field   | Value                                                       |
| ------- | ----------------------------------------------------------- |
| Slug    | `cu-z8pmx9kcva`                                             |
| Title   | 07 · Transcribe voice messages to text via ElevenLabs Scribe v2 |
| Owner   | developer                                                   |
| Created | 2026-08-20                                                  |
| ClickUp | https://app.clickup.com/t/z8pmx9kcva                        |

> **Execution order:** 07 of 15 · **Depends on:** 03, 06 · **Blocks:** 11

## Goal

A customer who sends a voice note today reaches a dead end. WhatsApp forbids a
caption on a voice note, so `messages.content` is **structurally** empty —
measured: **480 audio rows, all empty** — the omni AI agent has nothing to
answer, and the webhook consumer receives a media path it cannot read.

Transcribing the recording turns a voice note into a question the AI can answer
and an operator can read, **without taking anything away from either**: the audio
stays stored, playable and downloadable exactly as it is today.

## User story

> As **a customer**, I want to send a voice note in my own language and still be
> understood and answered by the AI, so that I can ask hands-free while the
> operator reviewing the chat can still play my original recording and read what
> it said.

## Scope as qualified

A new stage inserted **between** message storage and the two existing outbound
paths (the agent bridge and the webhook forward), for inbound **direct** audio
only. It adds a dedicated `message_transcript` table, sends the transcript to the
agent in the same field a typed message uses, and adds three webhook keys
additively.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No.** Nothing under `docker-compose.yml`, `docker/golang.Dockerfile`,
`docker/entrypoint.sh` or `.github/workflows/` is in scope.

**Dependency note carried forward:** ticket 03's storage pattern and ticket 06's
agent bridge are both hard dependencies and **neither is on `main`**. The branch
is cut from `ticket/cu-z8pmx9kcvd` (ticket 10, PR #7) and the PR targets that
branch.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Does the transcript go into `messages.content`?**
   **Answer: never.** It lives in its own table keyed by
   `(device_id, message_id)`, like every other message-scoped table, and carries
   a processing status. Overwriting `content` would destroy the structural fact
   that a voice note has no caption (REQ-2, C-5).

2. **Is the spoken language assumed or detected?**
   **Answer: detected.** `language_code` is **omitted** from the provider request
   by default so Scribe v2 auto-detects, and the detected code travels with the
   transcript. Hard-coding `language_code=ar` is explicitly not acceptable — an
   English voice note must come back as English, untranslated and
   untransliterated (C-2, AC-10, AC-11).

3. **Is the webhook allowed to change shape?**
   **Answer: additive only.** `body` keeps its current value, `audio` keeps its
   path/url shape, and nothing existing is substituted (C-3, AC-8).

4. **May the webhook be delayed to wait for the transcript?**
   **Answer: yes — that is the deliberate trade.** AC-9 requires
   `transcript_status` to be **final**, never `pending`, so the webhook for an
   audio message dispatches after the attempt resolves. The cost, recorded rather
   than discovered, is that Chatwoot is delayed too.

5. **What happens to the audio when transcription fails?**
   **Answer: nothing.** Every failure mode still delivers the audio and still
   dispatches the webhook — `failed` or `no_speech` — and
   `GET /message/{id}/download` is untouched (REQ-7, C-4, AC-17).

6. **Is group audio transcribed?**
   **Answer: no.** A group voice note is billed but can never produce the AI
   answer the business goal names, so transcription refuses **exactly** the chats
   the agent bridge refuses — one shared definition of "an inbound customer
   message" (C-6).

7. **Are the 480 historical audio messages backfilled?**
   **Answer: no** — explicit in the ticket.

## Readiness Status

`READY`
