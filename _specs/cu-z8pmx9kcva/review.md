---
ticket: cu-z8pmx9kcva
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-20
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcva"
  github: ""
---

# Review — cu-z8pmx9kcva

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses reviewed the first draft of the plan **before any code
> was written**, and every finding is answered in `plan.md > Panel response`.
> This file consolidates that real event into the review-gate shape. It does
> **not** claim a staged gate ran, and it does not claim the comprehension check
> was taken — see `comprehension.md`, where the questions are recorded as **not
> yet answered**.

## Review Scope

`spec.md` (19 acceptance criteria, 7 functional and 5 non-functional
requirements, 6 constraints) and `plan.md` **revision 2**, plus the source files
named in "Files to change". The advisory panel ran read-only over **revision 1**;
revision 2 is the artifact its findings produced.

**Dependency status at the gate:** ticket 03's storage pattern and ticket 06's
agent bridge are hard dependencies and neither is on `main`. The branch is cut
from `ticket/cu-z8pmx9kcvd` (ticket 10, PR #7) and the PR targets that branch.
The regression baseline is therefore measured against **that parent branch**, not
`main`.

## Plan Summary

Transcription is a **new stage inserted between message storage and the two
existing outbound paths** — the agent bridge and the webhook forward — and only
for inbound **direct** audio. Everything else in `handleMessage` is untouched.

Four properties drive it. **Ordering:** AC-9 requires a final status, so the
webhook for an audio message runs after the attempt resolves. **Non-blocking:**
`handleMessage` is on whatsmeow's event goroutine, so a network round trip there
would stall inbound processing for the whole device. **Admission before
detachment:** the gate is taken on the event goroutine and **refuses rather than
queues**, so neither goroutines nor provider spend grow with the inbound rate.
**One download:** `buildMediaFields` already fetches the audio, and since the
webhook now waits, downloading twice would double both CDN traffic and the
latency the consumer sees.

## Risks

- **The webhook — and therefore Chatwoot — is deliberately delayed** for audio
  messages. Accepted as the cost of AC-9's final status, bounded at 30s for the
  whole stage, documented in the readme rather than discovered in production.
- **Voice audio is sent to a third-party processor.** A DPA fact distinct from
  anything the store already does; documented in the readme so it is a visible,
  decided exposure.
- **Memory is bounded but not small:** 16 MiB × 8 in flight, doubled by the
  multipart copy, is a ~256 MiB worst case. A real WhatsApp voice note is under
  1 MiB, so the practical ceiling is ~16 MiB. Recorded as a measured decision.
- **The new worst case for a voice message** is 32 × 120s agent concurrency plus
  30s STT and 30s delivery per voice note. Stated in `verify.md` rather than
  offset by re-tuning ticket 06's ceiling.
- **Raising `AgentTimeout` has no measurable effect on this flow** (see
  `[P-16]`). AC-16 mandates it, so it is made — and the artifacts say plainly
  that it is documentation-level rather than claiming a benefit that does not
  exist.

## Assumptions

- `WHATSAPP_AUTO_DOWNLOAD_MEDIA` is enabled; with it off the audio bytes are
  never fetched and transcription is unavailable by construction (C-1).
- Scribe v2's auto-detection is trustworthy enough that forcing a language is
  the worse default.
- A transcript's lifetime is its message's lifetime — it is removed by every
  message, chat and device delete path (six sites).

## Open Questions

- None blocking. The retention question is deliberately answered "no sweep" with
  the position recorded rather than left to inference; if a retention window is
  wanted it belongs in its own ticket, next to a decision about the audio files
  themselves.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding list is in `plan.md > Panel response`.

**Five majors adopted, seventeen minors adopted, five declined with reasons.**

The round's decisive finding, `[P-1]`, was raised by **all three lenses
independently**: the draft spawned the goroutine *before* admission and then
blocked for a slot on a deadline-less `context.Background()`. That is precisely
the failure mode ticket 06 documents in its own source — and it is **worse**
here, because `ctx.Done()` never fires while waiting, so under saturation the
webhook for that message would **never** be dispatched. AC-9, AC-12 and REQ-7
would have broken **silently** rather than degraded. Adopted in full: admission
is synchronous, non-blocking, and refuses rather than queues; a refused message
still resolves to `failed` without a provider call, so the webhook still carries
a final status.

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-2]` | security + performance | Transcription is billed *before* the agent gate, so ticket 06's per-chat-per-minute cap no longer bounds spend — **a concurrency limit is not a rate limit**, and one chat could drive unlimited sequential paid calls | Transcription gets its own gate instance (per-chat in-flight + per-chat/minute + process-wide), reusing the type rather than re-deriving the bound |
| `[P-3]` | security | The provider's text is untrusted third-party input heading for SQLite, the webhook JSON, `MessageInfo` **and** the agent prompt — with none of the discipline `sanitizeAgentReply` applies to the other model output crossing the same boundary | `sanitizeTranscript`: UTF-8 validity, C0/DEL stripped (keeping `\n`/`\t`), trimmed, rune-boundary truncation; the language code separately charset-bounded |
| `[P-4]` | senior | Three existing test files **would not compile** — 12 `buildEventPayload` call sites and two `handleWebhookForward` calls | The new parameter rides on the existing functions with zero test churn, and stays compiler-enforced rather than hidden in a context value |
| `[P-5]` | senior | `TestMessageDebugSchemaIsAppendedNotEdited` hard-asserts `len(migrations) != 48`; appending two turns it into a **new** failure, which the plan's own bar forbids | The test file joins "Files to change"; the count becomes 50 and the slice is pinned to `[43:48]`, so what the test exists to guard still holds |

Among the minors, four are worth naming because each closes a real hole rather
than tidying: `[P-6]` moved the size check **before** the download (the existing
one fires only after the bytes materialise, against a 500 MB ceiling); `[P-8]`
replaced sender-controlled multipart part headers with an allowlisted content
type and an `[A-Za-z0-9._-]` filename, because Go's `escapeQuotes` escapes `"`
and `\` but **not CR/LF**; `[P-9]` scoped the transcript delete on
`(chat_jid, message_id)` rather than copying `message_debug`'s `message_id`-only
delete, which would both hit another device's row and full-scan; and `[P-21]`
extracted the chat-shape guards into a shared helper so transcription refuses
**exactly** the set the agent bridge refuses — closing spend that could never
produce the answer the business goal names.

**Five declined**, each argued rather than waved away:

1. **Stream the multipart body through `io.Pipe`** (performance). A piped body is
   sent chunked with no `Content-Length`, and this is a third-party API whose
   acceptance of that cannot be verified from here. Trading a known-good upload
   for an unverifiable one, to save memory that is already bounded, is the wrong
   direction. The bound is recorded explicitly instead.
2. **Write `pending` only "when it buys crash visibility"** (performance). AC-5
   requires it, and it **is** the crash-visibility record: a process that dies
   mid-transcription leaves a diagnosable row rather than none.
3. **A retention sweep for `message_transcript`** (security). A transcript is not
   diagnostics — it is display data meant to be read next to a message that is
   itself unbounded. Deleting it while the audio remains playable would make the
   record incoherent and destroy the only readable form of what the customer
   said. The DPA fact is documented instead.
4. **Trim `agentMaxInFlight` to offset the `AgentTimeout` raise** (both lenses).
   Re-tuning ticket 06's ceiling is not what AC-16 asks for, and would change the
   behaviour of every **text** message for reasons unrelated to transcription.
5. **Drop the `ELEVENLABS_API_BASE_URL` surface as a test-only var** (senior).
   **Partially adopted**: the "test seam" justification is withdrawn — the tests
   use it incidentally, not as their rationale. The setting is kept on the
   residency argument alone, which the same lens accepted as standing on its own.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 19 acceptance criteria, and its shape —
  a stage inserted between existing stages, touching nothing else in
  `handleMessage` — is the smallest one that can satisfy AC-9's ordering
  requirement. It reuses ticket 06's admission type rather than deriving a second
  bound, shares one definition of "an inbound customer message" with the bridge
  rather than duplicating the guards, and adds the webhook fields additively so
  AC-8 holds structurally. The panel round caught a defect that would have
  **silently** broken three acceptance criteria under load, two compile failures,
  and three separate paths by which untrusted or sender-controlled data reached a
  sink unchecked. The five declines are each argued against a named alternative,
  a verifiability limit, or an explicit scope boundary.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-20 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Take admission **before** the `go` statement, non-blocking; verify by test
   that a refused message still reaches the webhook with a final status.
2. Measure the regression baseline against the **parent branch**, not `main`, and
   compare package by package — under `-tags purego` as well as under cgo.
3. Update `sqlite_repository_debug_test.go` to 50 in the same change, with the
   slice pinned to `[43:48]`, and cover 49–50 with their own test.
4. Check the audio size **before** downloading, and release the byte slice before
   the agent and webhook stages.
5. Refuse a non-`https` provider endpoint at the point of use, not only at
   startup, with a loopback carve-out so `httptest` still works.
6. Recover the transcription stage and the agent call separately, so
   `handleWebhookForward` is reached on every path including a panic.
7. State in `verify.md` that the `AgentTimeout` raise is documentation-level for
   this flow, and give the new worst-case latency figure.
8. Keep the live API key out of every tracked file, log line and test.
