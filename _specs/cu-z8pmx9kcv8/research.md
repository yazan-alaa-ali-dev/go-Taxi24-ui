---
ticket: cu-z8pmx9kcv8
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv8"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/4"
---

# Research — 05 · Add agent configuration and phone format helpers

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-18.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/config/settings.go` | Package-level settings globals. The Chatwoot and webhook blocks sitting here are the shape the five new agent settings must copy byte-for-byte. |
| `src/cmd/root.go` | `initFlags()`, `initEnvConfig()` and `initApp()`. Two things here dominate the ticket: the flag/viper binding convention (`GetString != ""` guards for strings, `viper.IsSet` for booleans, `DurationVarP` + `GetDuration > 0` for durations — the pattern used by `app_ui_*`, `chatwoot_*` and `whatsapp_presence_pulse_*`), and a `fmt.Println(viper.AllSettings())` that dumps **every** viper key to stdout on every start. `initApp` runs exactly once for both the REST and MCP servers via `cobra.OnInitialize`. |
| `src/cmd/helpers.go` | Cross-server startup wiring — the obvious home for a startup log helper, and the one this ticket deliberately did not use. |
| `src/pkg/utils/phone.go` | `NormalizePhoneE164`, `ExtractPhoneFromJID`, `CleanPhoneForWhatsApp`. The existing phone vocabulary the two new conversions must sit beside rather than duplicate. |
| `src/pkg/utils/general.go`, `src/pkg/utils/whatsapp.go` | Already import `config`, so a new file in `pkg/utils` that reads settings creates **no new dependency edge**. |
| `src/pkg/utils` (digest) | `GetMessageDigestOrSignature` — the existing shared HMAC primitive that the signing seam must reuse rather than re-implement (NFR-3). |
| `src/ui/rest/chatwoot.go` | `chatwootLinkChatJID` — a third phone→JID variant already in the tree. Relevant as the thing **not** to become. |
| `README.md` | The environment-variable table and flag list that AC-1 and NFR-1 are documented in. |
| `docs/` / `gowa-study-ar.html` §08 | The omni contract: the header name, the two signing modes, and the **60–120 s** reply budget. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Where the five new globals and `DefaultAgentWebhookHeader` land. |
| `.env.example` | **Read only, deliberately not edited.** It carries unrelated uncommitted edits in this working tree; staging it would drag them into this ticket's commit. Deferred to ticket 06. |
| `.claude/project-config.yaml` | `validation_checks` / `validation_profiles` — profile `go-source` applies. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the three GitHub workflows | **Deployment runtime files — read only; never modified** (GU-2). Nothing here requires them. |

## Possibly affected services / layers  <!-- RS-3 -->

- **`config`** — five new package globals plus one exported default constant.
- **`cmd`** — five flag registrations, five viper bindings, one startup log
  helper, and a change to the existing settings dump.
- **`pkg/utils`** — one new file (the signing seam plus two small URL/header
  helpers) and two additions to the existing phone file.
- **Documentation** — `README.md`.
- **Not affected, by design:** the event pipeline, the auto-reply chain, every
  REST route, and every outbound HTTP path. This ticket adds **no** network call.
  Everything it builds is inert while `AGENT_WEBHOOK_URL` is empty.

## Available validation commands  <!-- RS-3 -->

Listed, **not run** at this stage. Profile `go-source`:

| Check | Command |
|-------|---------|
| go-build | `go build -C src ./...` |
| go-vet | `go vet -C src ./...` |
| go-test | `go test -C src ./...` |

**Baseline:** the suite carries **24 pre-existing failures** on clean `main` at
`2f2bbb3` — device-manager/store tests under `infrastructure/whatsapp` (this host
builds with `CGO_ENABLED=0` and has no gcc) and `TestResolveDocumentMIME/Zip`,
which asserts `application/zip` while this Windows host's registry answers
`application/x-zip-compressed`. The figure must be re-measured on the branch and
compared, or "the suite fails" says nothing.

AC-6 and AC-10 are not reachable by the suite at all — they are startup
behaviour, and need a built binary run twice (configured and unconfigured).

## Risks & unknowns  <!-- RS-4 -->

1. **`initEnvConfig` already leaks every secret the service holds.**
   `fmt.Println(viper.AllSettings())` dumps every viper key to stdout on every
   start — which today means `whatsapp_webhook_secret`, `chatwoot_api_token` and
   the `DB_URI` password. NFR-1 and AC-10 are **unachievable while that line
   stands**, so this ticket cannot add a key setting without addressing it.
2. **An endpoint URL is itself a credential carrier.** Agent endpoints routinely
   carry a token in userinfo or the query string, so logging the configured URL
   verbatim leaks the key by another route.
3. **Signing with an empty key produces a well-formed, forgeable `sha256=…`.**
   The failure mode is silent and looks correct on the wire.
4. **Plain-key mode over plain HTTP leaks the secret on every message.** The
   verbatim-key mode is the default, so the insecure combination is the easy one.
5. **A wrong header name fails at the first message, far from the typo.** The
   configured name must satisfy the RFC 7230 token grammar or the failure surfaces
   in production traffic rather than at startup.
6. **`NormalizePhoneE164` returns a bare `"+"` for `"@s.whatsapp.net"`** —
   exactly the partial result AC-7 forbids — and it has four existing call sites,
   so it cannot be tightened to serve this ticket.
7. **A third phone→JID variant is one edit away.** `chatwootLinkChatJID` already
   exists; a fourth implementation is the natural, wrong outcome.
8. **The helpers run on a per-message path in ticket 06**, so a `regexp` or a
   `strings.Split` slice allocation is a cost paid per inbound message.
9. **The agent timeout is a correctness setting, not a latency setting.** The
   peer is a generative model and §08 fixes the budget at 60–120 s precisely
   because a reply routinely takes tens of seconds; a conventional 10–15 s would
   time out **correct** replies.
10. **A 90 s budget with one goroutine per inbound message is unbounded
    concurrency** — real, but it belongs to the caller (ticket 06), not here.
11. **The signature covers the body only**, so a captured request is replayable,
    and a receiver that accepts *either* mode creates a downgrade path. Both are
    contract properties ticket 06 must carry to the omni team.
12. **`src/pkg/utils` holds in-package tests already**, so new tests that mutate
    the `config` globals will leak state into them unless they save and restore
    with `t.Cleanup` and avoid `t.Parallel()`.
13. **A typo in an optional integration must not take a WhatsApp gateway down.**
    Startup validation must log, not abort — AC-6 makes the empty case silent.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **Does this ticket fix the pre-existing settings-dump leak?** → **Yes.** It
   has to: NFR-1 cannot hold otherwise. The dump is redacted in place — and that
   closes the three pre-existing leaks as a side effect.
2. **How is the startup URL logged?** → Through a new `RedactURL` that drops
   userinfo, replaces every query value with `***`, drops the fragment, and
   answers `<invalid-url>` rather than echoing an unparseable value. It is unit
   tested, which is also the testable form of TC-3.
3. **What does the signing seam do with an empty key?** → Returns a sentinel
   error (`ErrAgentKeyMissing`, fixed text interpolating neither key nor body) in
   **both** modes; startup logs an error when the URL is set but the key is not.
4. **Where does the startup log helper live?** → In `root.go` beside `initApp`,
   not in `helpers.go` — `initApp` already runs exactly once for both servers.
5. **What is the timeout default?** → `90 * time.Second`, with its rationale
   recorded on the setting itself.
6. **Is an invalid header name fatal?** → No: it warns once and falls back to the
   exported default `X-Agent-Signature`.
7. **Is a malformed URL fatal?** → No: unparseable, host-less or non-`http(s)`
   values log an error **without aborting startup**.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- No validation or test command was executed here; the 24-failure baseline above
  was recorded for comparison after the change.
