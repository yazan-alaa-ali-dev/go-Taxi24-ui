---
ticket: cu-z8pmx9kcva
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/7             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcva"
  github: ""
---

# Comprehension — cu-z8pmx9kcva

> Single-owner gate control (ADR-009 / CG-1..CG-4). At each gate the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**. The gate records its decision **only if 100% of answers are
> correct** (CG-4). Each question's options are listed **alphabetically** — the
> correct answer's position must carry no signal.
>
> **Backfilled record (2026-09-19).** This ticket was delivered without the
> staged gate commands, so the comprehension check was never taken. The questions
> below are generated from the real artifacts (`plan.md` + `spec.md` for the
> review gate; `implement.md` + `spec.md` for the verify gate), exactly as CG-2
> requires — but the **Owner's answer** column is deliberately empty, and the
> correct option is not marked. An answer written by anyone other than the owner
> is not a comprehension check; it is the thing the check exists to prevent.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Finding `[P-1]` was raised by all three lenses. What would the draft have done under saturation, and why was it worse than in ticket 06? (`plan.md > Panel response`) | (a) It spawned the goroutine before admission and blocked on a deadline-less `context.Background()` — so `ctx.Done()` never fires and the webhook for that message would **never** be dispatched, silently breaking AC-9, AC-12 and REQ-7 rather than degrading; (b) It queued admissions unboundedly, so memory grew with the inbound rate until the process was killed; (c) It acquired the agent gate instead of its own, so a voice burst starved text replies; (d) It detached before the audio was downloaded, so the bytes were garbage-collected mid-request | | |
| 2 | Why did transcription need its **own** gate rather than reusing the agent bridge's? (`plan.md > [P-2]`) | (a) Because the agent gate is keyed on the reply, which does not exist yet at transcription time; (b) Because transcription is billed *before* the agent gate, so the existing per-chat-per-minute cap no longer bounds spend — a concurrency limit is not a rate limit, and one chat could drive unlimited **sequential** paid calls; (c) Because the agent gate's process-wide cap of 32 is too high for a 16 MiB payload; (d) Because sharing one gate would let a transcription slot be released by the agent's own completion | | |
| 3 | The webhook for an audio message is deliberately delayed. What does that buy, and what does it cost? (`plan.md > Approach`; AC-9, `[P-17]`) | (a) It buys a final `transcript_status` — never `pending` — and it costs latency on **Chatwoot** too, since the forward fans out to both; (b) It buys ordering against the agent call and costs nothing, since Chatwoot is dispatched separately; (c) It buys a single download and costs one extra write per voice note; (d) It buys rate-limit headroom and costs the ability to report `no_speech` | | |
| 4 | Why is the audio size checked before the download rather than after? (`plan.md > [P-6]`) | (a) Because the existing check runs only once the bytes have already materialised, and against `WhatsappSettingMaxDownloadSize` (500 MB) rather than the provider's limit; (b) Because `ExtractMedia` does not report the size it fetched; (c) Because the CDN charges per byte transferred rather than per request; (d) Because a large file would exceed the 30s stage budget before the check could run | | |
| 5 | Why does the transcript delete scope on `(chat_jid, message_id)` rather than copying `message_debug`'s `WHERE message_id = ?`? (`plan.md > [P-9]`) | (a) Because the transcript table has no `device_id` column to scope on; (b) Because it would both delete **another device's** transcript for a colliding id **and** full-scan, since neither the PK nor the chat index leads with `message_id`; (c) Because SQLite requires a two-column predicate on a table with a composite primary key; (d) Because the `messages` delete beside it already holds a lock on `chat_jid` | | |
| 6 | `AgentTimeout` is raised from 90s to 120s. What does the plan say that raise actually achieves for the voice path? (`plan.md > [P-16]`; AC-16) | (a) It absorbs the 30s transcription budget, which is charged against the agent's deadline; (b) It prevents a voice note's agent call from being cancelled while the multipart upload is still in flight; (c) **Nothing measurable** — `runAgentBridge` builds its own budget from a deadline-free context, so transcription latency never eats the agent's. AC-16 mandates the raise, so it is made and recorded as documentation-level; (d) It matches the provider's own 120s ceiling, so a slow transcription and a slow reply cannot compound | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | The plan proposed a parallel set of `...WithTranscription` functions. What shipped instead, and what did it preserve? (`implement.md > Deviations 1`) | (a) A context value carrying the transcript, which needed no signature change at all; (b) A variadic `...*inboundTranscription` parameter — same two goals (no existing call site changes, and the value stays a real parameter rather than a hidden context value) with four fewer functions; (c) The `...WithTranscription` wrappers as planned, plus a variadic shim for the tests; (d) A struct field on the event, populated before dispatch | | |
| 2 | `go test ./...` under cgo reported **98** failures. How is that reconciled with "no new failure"? (`implement.md > Validation run`) | (a) The purego run — where the SQLite tests actually execute — shows **4** failures, identical to the parent branch; the 11 extra cgo failures are the new SQLite tests hitting the same `CGO_ENABLED=0` stub as the 43 pre-existing chatstorage failures; (b) 98 is below the profile's tolerance for pre-existing failures; (c) The comparison was made against `main`, which carries 98 as well; (d) The 11 new failures were accepted as a known limitation and recorded in `verify.md` | | |
| 3 | `MaxAudioBytes` is exported from `infrastructure/elevenlabs` rather than kept package-private. Why? (`implement.md > Deviations 4`) | (a) Because `[P-6]` requires the **caller** to refuse before downloading, which means the caller needs the number; (b) Because the config binding reads it at startup to validate the flag; (c) Because the test package is external and cannot reach an unexported constant; (d) Because the readme generates its env table from exported constants | | |

- Score: **not taken.**
