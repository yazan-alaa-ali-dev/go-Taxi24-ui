---
ticket: cu-z8pmx9kcv9
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv9"
  github: ""
---

# Research — 06 · Build the omni agent bridge for inbound messages

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-18.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/event_message_handler.go` | `handleMessage` — the inbound entry point, dispatched **synchronously** by whatsmeow, so everything after it waits. Line ~176 holds `handleWebhookForward`'s detached-goroutine pattern: the precedent to copy for the 30s/context shape. |
| `src/infrastructure/whatsapp/auto_reply.go` | The working template for the guards, the reply and the storage call — and the home of an inline "is there genuine text" check that handles four message forms (conversation, extended text, edited-extended-text, edited-conversation). The package holds **no `auto_reply` test file**. |
| `src/infrastructure/whatsapp/webhook_forward.go` | `submitWebhook` and the `submitWebhookFn` seam. Fire-and-forget, status-only, body discarded, 10s budget, five retries — the reason this ticket cannot reuse it. Also already filters `ProtocolMessage` forms. |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | The device-scoped storage wrapper. Its own device id is the **AD JID**, while `StoreSentMessageWithContext` keys the message row on the **non-AD** JID — and `message_debug`'s primary key is `(device_id, message_id)`. |
| `src/pkg/utils/agent.go` (ticket 05) | `AgentEnabled`, `AgentSignatureValue`, `RedactURL`, `ErrAgentKeyMissing` — the seam this ticket consumes. **Not on `main`**. |
| `src/pkg/utils/phone.go` (ticket 05) | `JIDToE164`, `E164ToJID`. Deliberately does no server-domain filtering — the policy was left to this caller. |
| `src/infrastructure/whatsapp/` (JID helpers) | `NormalizeJIDFromLID`, `ClientFromContext`. The second one **silently falls back to the global client** when the context carries no device. |
| `src/domains/chatstorage/` (ticket 03) | `SetMessageDebug` and `maxMessageDebugBytes` (**256 KiB**) — the store this ticket's payload must fit. |
| `readme.md` | The AI-agent section added by ticket 05, where one paragraph documents the bridge. |
| `gowa-study-ar.html` §05, §08 | The omni contract: the `{reply, metadata_debug}` response shape, the 60–120 s budget, and the `AgentTransport` recommendation. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | `AgentWebhookURL`, `AgentWebhookKey`, `AgentWebhookSign`, `AgentTimeout` (90s) — all from ticket 05. **No new setting is added here** (see Risk 12). |
| `.env.example` | **Read only, deliberately not edited** — carries unrelated uncommitted edits, exactly as in ticket 05. |
| `.claude/project-config.yaml` | Profile `go-source` applies. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`infrastructure/whatsapp`** — one new file (the bridge), one call line in the
  event handler, and one behaviour-preserving extraction in `auto_reply.go`.
- **Storage** — consumed, not changed: `StoreSentMessageWithContext` for the
  reply and `SetMessageDebug` for the diagnostics.
- **Not affected, and forbidden to touch:** `submitWebhook`,
  `webhook_forward.go`, and the webhook payload (AC-8). Also untouched: the REST
  surface, the read paths of ticket 04, and media/audio inbound handling.

## Available validation commands  <!-- RS-3 -->

Profile `go-source`:

| Check | Command |
|-------|---------|
| go-build | `go build -C src ./...` |
| go-vet | `go vet -C src ./...` |
| go-test | `go test -C src ./...` |

**Baseline, measured in a clean `git worktree` at `main` (`2f2bbb3`):** **67**
whole-module failures — `infrastructure/whatsapp` 23, `infrastructure/chatstorage`
43, `usecase` 1. They are cgo/environment failures, not defects.

Ticket 05's `verify.md` records "24 pre-existing failures"; that figure is the
count for `infrastructure/whatsapp` + `usecase` only, which were the two packages
compared there. The whole-module figure is 67. The comparison and its conclusion
stand — only the scope of the number was mislabelled, and it is corrected in this
ticket's `implement.md`.

## Risks & unknowns  <!-- RS-4 -->

1. **One context for the whole round trip would lose the reply.** A single
   90-second budget covering the agent call **and** the send **and** both storage
   writes fails in the *common* case: the AI takes 80s, and the reply then fails
   to send on an exhausted deadline.
2. **`ClientFromContext` silently falls back to the global client.** If the
   rebuilt context lacks a device, the reply could be attributed to another
   device — a tenant-isolation failure that produces a plausible-looking result.
3. **Go's HTTP client follows redirects and forwards headers.** A hostile or
   compromised endpoint could `302` to an attacker — stealing the raw key when
   signing is off — or to an internal metadata address.
4. **The `reply` is fully attacker-influenceable.** A customer can prompt-inject
   the model, so whatever comes back is untrusted content on its way to a
   WhatsApp message.
5. **An `@lid` sender produces a bogus phone.** `JIDToE164("1234abc@lid")` yields
   a non-dialable identity that the agent would key its session on.
6. **An inbound flood costs money and risks the number being banned** for
   outbound spam. `IsFromMe` alone does not bound anything.
7. **Two local devices can message each other into an unbounded paid loop** —
   neither is `IsFromMe` from the other's perspective.
8. **A goroutine-per-message design bounds nothing.** Acquiring a concurrency
   slot *inside* the goroutine bounds HTTP calls but not goroutines, restoring
   the exact growth the bound exists to prevent.
9. **The default transport gets `MaxIdleConnsPerHost: 2`**, so most concurrent
   calls would re-handshake TLS per message; and a dead host would burn a full
   90-second slot rather than failing in seconds.
10. **The `auto_reply.go` refactor has no existing test to lean on** — the
    package holds no `auto_reply` test file. Any claim that the existing tests
    cover it is false.
11. **A `metadata_debug` larger than 256 KiB is guaranteed to be rejected** by
    ticket 03's store, so submitting it is a call that cannot succeed.
12. **Re-answering an edited message is a customer-visible defect.**
    `handleWebhookForward` already filters `ProtocolMessage` forms; auto-reply
    does not, and its behaviour must not change.
13. **The device id passed to `SetMessageDebug` must match the one the message
    row was keyed on**, or the debug row is written but never found: the wrapper
    fills the AD JID, the message row uses the non-AD JID, and the debug primary
    key is `(device_id, message_id)`.
14. **In-flight calls are not drained at shutdown.** Goroutines on
    `context.Background()` are killed at process exit, possibly after the agent
    has already been billed. There is no process-wide shutdown context to hang
    this on today.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **One context or two?** → **Two**, derived from the rebuilt device context:
   `AgentTimeout` for the call, and a **fresh 30s** for delivery and persistence,
   matching `handleWebhookForward`'s budget.
2. **How is the device resolved for tenant safety?** → Explicitly, from the
   receiving client and the context instance; the bridge **aborts** when it
   cannot resolve one. Nothing relies on the global fallback.
3. **What happens on a redirect?** → `CheckRedirect: http.ErrUseLastResponse`;
   any non-2xx — redirect included — is a failed call.
4. **How is the reply sanitised?** → Length-capped, required to be valid UTF-8,
   and stripped of control characters (preserving `\n` and `\t`) before delivery.
   An oversized reply is **dropped with a log**, never silently truncated.
5. **How is the flood bounded?** → One gate enforcing three things **before a
   goroutine is spawned**: one in-flight call per chat, a rolling per-chat
   per-minute reply cap, and a global in-flight cap. The guards run before the
   acquire, so a media/group/status flood allocates nothing.
6. **Is the in-flight cap configurable?** → **No** — kept a constant. One shared
   peer, and ticket 05 already added five settings; a sixth knob nobody tunes is
   noise. The starvation concern behind the request is answered by the per-chat
   gate instead.
7. **Is a circuit breaker added?** → **No.** Short dial/TLS timeouts already make
   a dead host fail in ~10s, and the per-chat gate bounds a single abuser. Hidden
   suppression state has no acceptance criterion and would surprise an operator
   debugging a partial outage.
8. **Is a non-`https` endpoint refused?** → **No.** A plain-HTTP agent on a
   private network is a normal topology, and ticket 05 already warns loudly at
   startup that the key travels in clear text in that mode.
9. **Where does the `ProtocolMessage` skip live?** → In the **bridge's guard**,
   not in the shared extractor, so auto-reply's existing behaviour on edits is
   preserved unchanged.
10. **What is logged?** → Every URL through `RedactURL`; **no** request body,
    response body or header value, ever. Failures name the message id, the device
    and a reason class. The per-call "started" line is `Debug`; `Info` is
    reserved for the outcome, so the bridge adds one line per answered message.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- The 67-failure baseline above was measured in a clean worktree for comparison
  after the change; the bar is that the count does not rise and that
  `infrastructure/whatsapp` — the package this ticket changes — gains no new
  failure.
