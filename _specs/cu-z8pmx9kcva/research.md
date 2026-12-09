---
ticket: cu-z8pmx9kcva
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-20
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcva"
  github: ""
---

# Research — 07 · Transcribe voice messages to text via ElevenLabs Scribe v2

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-20.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/event_message_handler.go` | `handleMessage`, dispatched **synchronously** on whatsmeow's event goroutine (`event_handler.go:55`). `handleWebhookForward` is called last (`:63`) and detaches internally — which is exactly the ordering AC-9 has to change for audio. `handleImageMessage` (`:91`) writes to `config.PathStorages`. |
| `src/infrastructure/whatsapp/event_message.go` | `buildEventPayload` and `buildMediaFields` (`:267`), which **already downloads** the audio — and writes to `config.PathMedia`, not `PathStorages`. The two paths differ, and picking the wrong one silently changes the `audio` path the webhook emits. |
| `src/infrastructure/whatsapp/agent_bridge.go` | Ticket 06's bridge: `agentGate` (the admission type to reuse), `agentSkipReason` (`:476`, which already drops groups), `sanitizeAgentReply` (`:442-465`, the discipline the *other* model output crossing this boundary gets), `runAgentBridge` (`:273`, which builds its own budget from a deadline-free context), the detached-context pattern (`:244-247`), and the documented note at `:204-208` that **admission must not be detached**. |
| `src/pkg/utils/whatsapp.go` | `ExtractMedia` — and, at `:848-857`, a size check against `WhatsappSettingMaxDownloadSize` (500 MB) that runs **after** the bytes have already materialised. |
| `src/infrastructure/chatstorage/sqlite_repository.go` | The migration slice, `message_debug`'s `DeleteMessage` at `:715` (scoped `WHERE message_id = ?`) beside the `messages` delete at `:718` (scoped on `(chat_jid, message_id)`), and migration 47's index at `:2956`. |
| `src/infrastructure/chatstorage/sqlite_repository_debug_test.go` | `TestMessageDebugSchemaIsAppendedNotEdited` (`:576`) **hard-asserts `len(migrations) != 48`**. |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | The device-scoped wrapper every new repository method must be mirrored on. |
| `src/domains/chat/chat.go`, `src/usecase/chat.go` | `MessageInfo` and the per-page hydration point — where a transcript must be read **once per page**, not once per message. |
| `src/infrastructure/whatsapp/event_message_test.go`, `event_message_handler_test.go` | 12 `buildEventPayload(...)` call sites, and `handleWebhookForward(ctx, evt, client)` at `:108` and `:115`. Any signature change here is test churn, or a compile failure. |
| `src/cmd/root.go` | `logAgentEndpointURL` (`:455-468`) — the startup-logging precedent for a redacted external endpoint. |
| `src/infrastructure/whatsapp/webhook_forward.go` | `forwardPayloadToConfiguredWebhooks` (`:139-141`) fans out to the webhook **and Chatwoot**. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Where the `ElevenLabs*` settings land, and where `AgentTimeout` lives. |
| `.gitignore` (`:32`) | `src/.env` is ignored — the only place a live key may sit for manual validation. |
| `.claude/project-config.yaml` | Profile `go-source`. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, `.github/workflows/**` | **Deployment runtime files — read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **New package `infrastructure/elevenlabs`** — the provider client, isolated so
  the HTTP contract has one home.
- **`infrastructure/whatsapp`** — a new transcription stage, an audio branch in
  `handleMessage`, transcript fields on the webhook payload, and four small
  changes to the agent bridge (including extracting the shared chat-shape guards).
- **`infrastructure/chatstorage` + `domains/chatstorage`** — two migrations, one
  new table, two repository methods, and **six** cleanup sites.
- **`domains/chat` + `usecase/chat`** — three `MessageInfo` fields and one batch
  hydration per page.
- **Untouched by constraint:** `GET /message/{id}/download`, media storage on
  disk, and every field the webhook sends today.

## Available validation commands  <!-- RS-3 -->

| Check | Command |
|-------|---------|
| build | `go build -C src ./...` |
| vet | `go vet -C src ./...` |
| test | `go test -C src ./...` (and `-tags purego` for the SQLite-backed tests) |

**Baseline:** the parent branch carries a known **67** pre-existing failures under
cgo, measured at tickets 06, 08 and 10. Under `-tags purego` the sqlite-backed
tests run for real and the figure drops to **4**. The bar is **no new failure**,
measured by running the same command on the parent branch — not against `main`,
which does not carry the dependencies.

## Risks & unknowns  <!-- RS-4 -->

1. **Spawning the goroutine before admission is the documented anti-pattern** —
   and it is worse here than in ticket 06. Blocking for a slot on a deadline-less
   `context.Background()` means `ctx.Done()` never fires, so under saturation the
   webhook for that message would **never** be dispatched: AC-9, AC-12 and REQ-7
   would break **silently** rather than degrade.
2. **A concurrency limit is not a rate limit.** Transcription is billed *before*
   the agent gate, so ticket 06's per-chat-per-minute cap no longer bounds spend —
   one chat could drive unlimited **sequential** paid calls.
3. **The provider's response is untrusted third-party input** heading for SQLite,
   the webhook JSON, `MessageInfo` **and** the agent prompt — with none of the
   discipline `sanitizeAgentReply` applies to the other model output crossing the
   same boundary.
4. **Three existing test files would fail to compile** if the payload builders'
   signatures change: 12 `buildEventPayload` call sites and two
   `handleWebhookForward` calls.
5. **`TestMessageDebugSchemaIsAppendedNotEdited` hard-asserts the migration count
   is 48.** Appending two migrations turns it into a **new** failure — which this
   plan's own bar forbids.
6. **The 16 MiB cap must run before the download, not after.** The existing check
   fires only once the bytes have materialised, against a 500 MB ceiling.
7. **A non-`https` provider base URL would ship the API key and the customer's
   voice in clear text.** String concatenation with no scheme check makes a typo
   sufficient.
8. **The multipart part headers would be built from sender-controlled values** —
   the mimetype and a filename from the message — and Go's `escapeQuotes` escapes
   only `"` and `\`, **not CR/LF**.
9. **Copying `message_debug`'s `WHERE message_id = ?` delete would be wrong
   twice:** it would delete another device's transcript for a colliding id, and
   it would full-scan, since neither the PK nor the chat index leads with
   `message_id`.
10. **A panic in the new path would kill the process**, where today the webhook
    dispatch is unconditional.
11. **Downloading twice doubles CDN traffic and latency** — and since the webhook
    now *waits*, the consumer pays for it. On a **failed** download the naive
    shape issues a second `ExtractMedia` against the same already-failed object.
12. **Group audio would be transcribed and billed** although the bridge drops
    groups — spend that can never produce the AI answer the business goal names.
13. **Raising `AgentTimeout` is inert for this flow.** `runAgentBridge` builds its
    own budget from a deadline-free context, so transcription latency never eats
    the agent's. AC-16 still mandates the raise; the honest record says it is
    documentation-level.
14. **Delaying the webhook delays Chatwoot too.** The forward fans out to both.
15. **Voice audio leaving for a third-party processor is a DPA fact**, distinct
    from anything the store already does.
16. **Line citations drift.** Several in the first draft were already stale.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **Where is admission taken?** → **Synchronously in `handleMessage`, before
   `go`**, non-blocking, refusing rather than queuing. A refused message still
   takes the audio path and resolves immediately to `failed` **without** a
   provider call, so the webhook still carries a final status.
2. **How is spend bounded?** → Transcription gets its **own** `agentGate`
   instance (per-chat in-flight + per-chat/minute + process-wide), reusing the
   type rather than re-deriving the bound.
3. **How is the provider text handled?** → `utf8.ValidString`, C0/DEL stripped
   (keeping `\n` and `\t`), trimmed, then truncated **on a rune boundary**. The
   language code is separately charset-bounded before reaching a `VARCHAR(32)`.
4. **How is test churn avoided?** → The new parameter rides on the existing
   functions without changing any call site, and stays a **real parameter**
   rather than a hidden context value.
5. **Which storage path?** → `config.PathMedia`, matching `buildMediaFields` —
   stated explicitly rather than left to be discovered.
6. **What is the timeout, and what does it bound?** → **30s**, bounding the
   **whole stage** (slot handling, download and provider call), not just the HTTP
   request — so 30s is the true worst case a webhook consumer can wait.
7. **What does `duration_ms` mean?** → The **audio** duration (the cost driver
   AC-18 names), engine-reported when present. Wall-clock latency is log-only and
   never enters the column.
8. **Which language codes are mapped?** → `ara → ar`, `eng → en`; everything else
   passes through sanitised. A broader speculative table was rejected.
9. **Is the multipart body streamed?** → **No.** A piped body is sent chunked with
   no `Content-Length`, and this is a third-party API whose acceptance of that
   cannot be verified from here. The memory is bounded explicitly instead (16 MiB
   × 8, doubled by the copy ≈ 256 MiB worst case; a real voice note is under
   1 MiB).
10. **Is there a retention sweep?** → **No, deliberately.** A transcript is not
    diagnostics; it is display data meant to be read *next to* a message that is
    itself unbounded. Deleting it while the audio remains playable would make the
    record incoherent and would destroy the only readable form of what the
    customer said. Its lifetime is its message's lifetime — removed by all six
    delete paths. The DPA fact is documented in the readme instead.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- The measured fact behind the business goal — **480 audio rows, all with empty
  `content`** — was established here, not assumed.
