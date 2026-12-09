---
ticket: z8pmx9m4nd
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-27
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m4nd"
  github: ""
---

# Research — Hamsa as the primary STT provider, with ordered fallbacks

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. The plan's own heading — *"The research finding that decides
> the design"* — names what this stage produced; that finding is recorded below.
> It does not claim a `/research` command ran.

## The finding that decides the design  <!-- RS-4 -->

The ticket's largest stated risk was that Hamsa's documented contract is **async
and URL-based** while this path is **synchronous and holds decrypted audio in
memory**, and it offered three candidate mechanisms. The question was whether a
direct-upload route exists.

**It does, and it is documented — on a different page from the batch API.**

| | Batch API (what the ticket describes) | Realtime API (what the plan uses) |
|---|---|---|
| Endpoint | `POST /v1/jobs/transcribe` | `POST /v1/realtime/stt` |
| Audio delivery | `mediaUrl` — a URL Hamsa fetches | the bytes, base64, **in the request** |
| Result | `{jobId}`, then webhook or poll | the text **in the response** |
| Language | `ar` \| `en`, defaults to `ar` | `ar` \| `en`, defaults to `ar` |

Sources: `docs.tryhamsa.com/speech-to-text/quickstart`, `…/real-time`,
`…/websocket/websocket-stt`, `…/guides/supported-languages`.

This collapses the entire "architectural collision" section:

- **Submit + poll — rejected.** Still needs a reachable `mediaUrl`, so it carries
  the whole media-exposure problem, and adds polling latency inside a budget a
  webhook consumer is waiting on. There is no documented polling endpoint either.
- **Callback — rejected.** Breaks the final-`transcript_status` guarantee, needs
  a new public inbound endpoint, and still needs a `mediaUrl`.
- **WebSocket — rejected.** Solves media exposure but is a second protocol, a
  persistent connection and a per-message handshake, for a request a plain `POST`
  already answers synchronously.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/transcription.go` | The message path, and the **five couplings** that name the vendor: the transcribe seam, `Enabled()`, `Engine()`, `MaxAudioBytes`, and the sentinel-error classification switch. All five must go through a neutral layer. |
| `src/infrastructure/elevenlabs/stt.go` | Today's only engine — and deliberately **not** moved. An adapter wraps the untouched client. |
| `src/infrastructure/whatsapp/transcription_test.go` | Mutates `config.ElevenLabsAPIKey` directly and **never runs a startup path** — which is why a configure-once snapshot of provider state would report "disabled" here. |
| `src/config/settings.go` | The `ELEVENLABS_*` block, the pattern each new provider's settings must follow. |
| `src/cmd/root.go` | `logSpeechToTextConfiguration` — carrying ticket 07's ElevenLabs diagnostics (base-URL validity, plaintext refusal, proxy usability, language pinning) that must survive. |
| `readme.md` (`:277-280`) | States a latency sentence tied to the single-provider timeout — **wrong** once a chain exists. |
| `.gitignore` (`:32`) | Covers `.env` at any depth — so `src/.env` is **not** tracked, contrary to an assumption made during review. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go`, `src/cmd/root.go` | Settings, binds, flags. |
| `src/.env.example` | Names and **empty values only** — in scope. |
| Deployment runtime files | **Read only; never modified** (C-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **New neutral `infrastructure/stt` package** — interface, neutral failure
  kinds, an un-forgeable reason string, the HTTP guards, the registry and the
  chain runner, plus three provider implementations.
- **`infrastructure/whatsapp`** — six couplings repointed; the vendor import
  removed from the test file.
- **`config` / `cmd`** — settings, binds, flags, startup reporting.
- **Not touched:** the ElevenLabs client itself, any outbound path, any public
  endpoint, any stored column.

## Risks & unknowns  <!-- RS-4 -->

1. **The timeout model is where this feature silently fails.** A ceiling with
   full per-provider budgets **starves the fallback in the default
   configuration**: a hung primary consumes the whole ceiling and the runner
   never starts providers 2 and 3. That ships a failover which works for a vendor
   returning `401` and does **not** work for a vendor that hangs — the dominant
   vendor failure, and the reason the ticket exists.
2. **A vendor body must not be able to write the operator-facing reason.** The
   reason is assembled from server-side facts only, or a hostile body can forge a
   status line.
3. **A configure-once snapshot breaks the existing tests**, which mutate config
   directly and never run startup — so registry resolution must be live.
4. **An unknown chain entry and a credential-less chain entry need opposite
   handling**: one is a startup failure, the other a single warning.
5. **A duplicate chain entry would bill one vendor twice** for a single message,
   contradicting "tried once, never re-entered".
6. **Dropping ticket 07's ElevenLabs startup diagnostics while rewriting the
   startup report** would be a silent regression in an area this ticket is meant
   to leave alone.
7. **A provider can panic**, and a panic must advance the chain like any other
   failure rather than ending the message.
8. **The per-attempt floor can exceed what the ceiling has left**, promising a
   provider more time than exists.
9. **A vendor's response body may take more than one documented shape**, and a
   parser that accepts only one reports a silent `no_speech` on a call that
   actually succeeded.
10. **The readme's latency sentence becomes false** the moment a chain exists.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Which Hamsa mechanism?** → The **Realtime HTTP API**: one synchronous
   `POST`, bytes inside the request, the recording never placed at any URL, the
   final status preserved, no new endpoint.
2. **Is the ElevenLabs client moved into the new package?** → **No** — an adapter
   wraps it untouched, so this ticket does not reopen a shipped vendor client.
3. **How is the ceiling shared?** → **Proportionally**: each attempt gets
   `min(providerTimeout, remaining/(n-i))`, with a floor — so a hung primary
   cannot consume the whole budget.
4. **How is the reason made un-forgeable?** → It is a **pure lookup**, assembled
   only from a registry name, a fixed sentence per kind, and a provider constant.
5. **Is provider state resolved once at startup?** → **No — live**, because the
   existing tests mutate config and never run a startup path.
6. **What does a fourth vendor cost?** → One new file implementing the interface
   plus one registry entry — **no edit to the whatsapp package**.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- One review-time assumption was checked and found **incorrect** here: `src/.env`
  is not tracked — `.gitignore:32` covers `.env` at any depth.
