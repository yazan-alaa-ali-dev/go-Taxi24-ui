---
ticket: z8pmx9m6pg
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6pg"
  github: ""
---

# Research — 28 · Fall back to SMS when every WhatsApp channel fails

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/agent_reply_order.go` | Ticket 19's ordering: sibling by priority, skipping a blocked send state. The stage sits **below** this, not beside it. |
| `src/infrastructure/whatsapp/agent_bridge.go` | `deliverAgentReplyWithFailover` — today it logs and abandons after both attempts. The agent-path terminal exit. |
| `src/usecase/send.go` (`:23`) | **Already imports `infrastructure/whatsapp`.** That single fact decides where the stage can live. |
| `src/usecase/send.go` (`SendText`) | Resolves one client from the request's device context and returns a WhatsApp error unchanged — the operator-facing path with no failover at all. |
| `src/infrastructure/whatsapp` (package logger) | The package logger is assigned inside the WhatsApp DB initialiser, **not at package initialisation**. Everything else in the package runs only after that; a stage reached from the send usecase does not. |
| ticket 18/19's outcome classification | The allowlist discipline for "proves nothing was sent" — reusable, and required, or the fallback becomes a duplicate delivery. |
| ticket 18's refusal-dedupe test | Counts debug lines to prove its dedupe, so any new per-message line breaks it. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| environment | The whole gateway configuration — URL, credential, sender id, timeout. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — one boolean column on the account row.
- **REST** — one switch route, plus the existing account read.
- **`infrastructure/whatsapp`** — the stage (ordering, reasons, logging) and the
  gateway view behind a seam.
- **two call sites** — the operator send path and the agent path's terminal exit.

## Risks & unknowns  <!-- RS-4 -->

1. **A new package below both callers does not compile.** The reasoning that
   `infrastructure/whatsapp` cannot import `usecase` so the stage must live
   "below both" is **wrong**: the send usecase already imports that package, so
   there is nothing to be below — and the proposed shape specified an **import
   cycle**.
2. **A fallback after a possible acceptance is a duplicate delivery.** The sibling
   attempt carries the same hazard ticket 19 closed with an allowlist; a stage
   that fires on any failure reintroduces it.
3. **A per-message log line on every deployment is the cost this feature must not
   impose** on accounts that never enabled it — and it breaks an existing test
   that counts lines to prove a dedupe.
4. **The package logger is nil until the WhatsApp DB initialiser runs.** A stage
   reachable from the send usecase can be driven independently, so a nil
   dereference would **crash the send the stage was called to rescue**.
5. **A credential in the database, a response or a log** is the failure mode a
   gateway integration invites.
6. **A recipient without a dialable number** has no SMS destination at all.
7. **The switch must be genuinely per tenant**, or enabling it for one account
   changes behaviour for every other.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the stage live?** → `infrastructure/whatsapp`, because the send
   usecase already imports it. The alternative was an import cycle.
2. **How many terminal points?** → **One per call site**: three structural
   pre-send points on the operator path, and one terminal exit on the agent path
   after both attempts.
3. **What may fire the stage?** → Only an outcome that **proves nothing reached
   WhatsApp**, reusing the established allowlist rather than deriving a second
   one.
4. **What does an unconfigured gateway log?** → **Nothing at all** — the reason
   travels in the returned outcome instead, which is what the tests assert.
5. **What does the stage do before the logger exists?** → Degrades to a no-op
   logger rather than dereferencing nil.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The placement finding is the one that matters: revision 1 **would not have
  compiled**, and the reason it gave for its own structure was false.
