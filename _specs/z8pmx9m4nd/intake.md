---
ticket: z8pmx9m4nd
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-27
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m4nd"
  github: ""
---

# Intake — Make Hamsa the primary speech-to-text provider, with ElevenLabs Scribe v2 and OpenAI as ordered fallbacks

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m4nd` |
| Title | Make Hamsa the primary STT provider, with ElevenLabs Scribe v2 and OpenAI as ordered fallbacks |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m4nd |

## Goal

Voice-note transcription today has exactly **one** engine and no way to change it
without a rebuild. Five couplings name the vendor directly in the message path.
When that vendor's key expires, its quota runs out, its region block trips, or it
is simply down, **every inbound voice note in the deployment silently becomes
`failed`** — and the only remedy is an engineer, a commit and a redeploy.

Remove the vendor from the message path. Transcription becomes an **ordered chain
declared in configuration**: the first provider that returns text wins, any
failure advances to the next, and swapping the primary — including to a vendor
that is implemented but currently unused — becomes an `.env` edit.

## User story

> As **an operator running voice-note transcription in production**, I want
> **Hamsa to transcribe first and another engine to take over silently the moment
> Hamsa fails — for whatever reason**, so that **a customer's voice note still
> becomes text when a key expires, a quota runs out, a region is blocked or the
> vendor is simply down — and so that replacing the primary vendor later is an
> `.env` edit, not a code change and a redeploy**.

## Scope as qualified

Deliberately confined to the **inbound voice-note transcription path**. No
outbound behaviour, no new public endpoint, no new stored column.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (C-1). `src/.env.example` is documentation and is in scope; the
vendor-specific ElevenLabs client is deliberately **not** touched.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Hamsa's documented contract is async and URL-based; our path is synchronous
   and holds decrypted audio in memory. Is there a direct-upload route?**
   **Answer: yes — it is documented, on a different page from the batch API.**
   The Realtime HTTP API takes the bytes **inside the request** and returns the
   text **in the response**. This collapses the ticket's entire "architectural
   collision" section: the three candidate mechanisms it proposed
   (submit+poll, callback, WebSocket) are each rejected, because one synchronous
   `POST` answers the question and the customer's recording is **never placed at
   any URL**.

2. **Does a "no speech" result advance the chain?**
   **Answer: no — that is a success.** The chain stops there and no further
   vendor is called (REQ-14).

3. **Is failover a retry?**
   **Answer: no.** Each provider is attempted **at most once** per message and is
   never re-entered later in the same chain (REQ-16).

4. **Is there a second opinion or a comparison?**
   **Answer: no.** The first provider that returns text stops the chain
   immediately (REQ-15).

5. **What happens to a provider named in the chain with no credentials?**
   **Answer: skipped with one startup warning** — not a startup failure and not a
   per-message error. An **unknown** name, by contrast, stops the process at
   startup naming the offending entry (REQ-9, REQ-10).

6. **Does an upgrade require an `.env` edit?**
   **Answer: no.** Existing `ELEVENLABS_*` variables keep working unchanged, and
   a deployment upgraded without any edit still transcribes through ElevenLabs
   (REQ-12). A chain with no provider configured is the disabled state, and it is
   **silent** — observationally identical to today's empty key (REQ-11).

7. **What does a webhook consumer wait, worst case?**
   **Answer: one operator-visible ceiling for the whole stage**, not the sum of
   the per-provider budgets (REQ-21).

8. **When every provider fails?**
   **Answer: today's outcome** — `failed` status, transcript row persisted,
   webhook still dispatched. **No path ends without a final status** (REQ-19).

## Readiness Status

`READY`
