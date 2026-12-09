---
ticket: cu-z8pmx9kcv9
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv9"
  github: ""
---

# Review — cu-z8pmx9kcv9

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses reviewed the plan **before any code was written**, and
> every finding is answered in `plan.md > Panel response`. This file consolidates
> that real event into the review-gate shape. It does **not** claim a staged gate
> ran, and it does not claim the comprehension check was taken — see
> `comprehension.md`, where the questions are recorded as **not yet answered**.

## Review Scope

`spec.md` (17 acceptance criteria, 4 test cases, 7 functional and 6
non-functional requirements) and `plan.md` **revision 2**, plus the source files
named in "Files to change". The advisory panel ran read-only over **revision 1**;
revision 2 is the artifact its findings produced.

**Dependency status at the gate:** ticket 05's configuration and phone helpers
are a hard dependency and are **not on `main`**. The branch is cut from
`ticket/cu-z8pmx9kcv8` (PR #4) and the PR targets that branch — recorded here
rather than discovered at implementation time.

## Plan Summary

One new file, `agent_bridge.go`, plus one call line in `event_message_handler.go`
and one behaviour-preserving extraction in `auto_reply.go`. The bridge mirrors
`auto_reply.go` — the working template for the guards, the reply and the storage
call — and differs in the three places that matter: it calls out over HTTP first,
it runs **off** the event goroutine, and it stores the diagnostics payload
afterwards.

whatsmeow dispatches event handlers synchronously, so a 90-second call inline
would stall every subsequent event for that device. The bridge therefore detaches
after taking a gate slot **on the event goroutine**, with the guards running
before the acquire so a media/group/status flood allocates nothing. Two contexts
are derived from the rebuilt device context: `AgentTimeout` for the call and a
fresh 30s for delivery and persistence. The reply leaves on the exact receiving
client, and the device is resolved explicitly rather than through
`ClientFromContext`'s global fallback.

## Risks

- **The `reply` is attacker-influenceable** — a customer can prompt-inject the
  model — and lands in a WhatsApp message. Mitigated by a UTF-8 validity check, a
  rune cap (dropped, not truncated) and control-character stripping.
- **The bridge spends money per inbound message.** Bounded by a single gate:
  one in-flight call per chat, a rolling per-chat per-minute reply cap, and a
  global in-flight cap.
- **In-flight calls are not drained at shutdown** — goroutines on
  `context.Background()` die at process exit, possibly after the agent has been
  billed. Acknowledged as a trade-off rather than fixed; there is no
  process-wide shutdown context to hang it on today.
- **The `auto_reply.go` extraction has no existing safety net** — the package
  holds no `auto_reply` test file. The net is built inside this ticket.
- **A plain-HTTP endpoint is permitted**, deliberately; ticket 05 warns at
  startup that the key travels in clear text in that mode.

## Assumptions

- The omni response shape is `{reply, metadata_debug}` — confirmed against a live
  omni reply, not only against the study document.
- `handleWebhookForward`'s detached-goroutine shape is the right precedent, and
  its 30s budget is the right one to copy for delivery.
- Ticket 03's 256 KiB store cap is the authority on payload size; this ticket
  only avoids submitting what the store will certainly reject.

## Open Questions

- One, raised in the plan and **answered by the panel**: should the agent call go
  behind an `AgentTransport` interface now, as §08 recommends? Both the senior
  and performance lenses said **no interface** — one implementation, one caller,
  and an `httptest.Server` exercises the real signing header, status handling and
  transport behaviour that a mock would stub out. `deliverAgentReplyFn` is the
  only seam actually forced by an untestable dependency. The interface belongs to
  ticket 15.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding list is in `plan.md > Panel response`.

**Ten majors adopted, eleven minors adopted, five declined with reasons.** This
is the heaviest round in the series, and three of the majors were defects that
would have shipped:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-1]` | senior | One 90s context covered the call **and** the send **and** both writes — so in the **common** "the AI took 80s" case the reply would fail to send on an exhausted deadline | Two contexts: `AgentTimeout` for the call, a fresh 30s for delivery and persistence |
| `[P-6]` | security | If the rebuilt context lacked a device, `ClientFromContext` silently falls back to the **global** client and the reply could be attributed to another device | The device is resolved explicitly from the receiving client and the context instance; the bridge **aborts** when it cannot. Nothing relies on the fallback |
| `[P-9]` | performance | The concurrency slot was acquired **inside** the goroutine, which bounds HTTP calls but not goroutines — restoring the exact growth it exists to prevent | The slot is acquired on the event goroutine, **before `go`**, and after the guards |
| `[P-4]` | security | Go's client follows redirects and would forward `X-Agent-Signature` to the new host — a `302` to an attacker steals the raw key when signing is off, or reaches an internal metadata address | `CheckRedirect: http.ErrUseLastResponse`; any non-2xx, redirect included, is a failed call |
| `[P-2]` | senior | An `@lid` sender yields a bogus, non-dialable `phone` the agent would key its session on | `NormalizeJIDFromLID` before conversion, and the call is **aborted with a log** when the conversion returns `""` |
| `[P-3]` | senior | The rollback claimed the `auto_reply.go` refactor was "covered by the existing auto-reply tests" — **there is no such test file** | The claim is removed and the extractor gets table tests over all four preserved branches plus the empty case |
| `[P-5]` | security | The `reply` is fully attacker-influenceable via prompt injection | Length-capped, UTF-8-validated, control characters stripped; an oversized reply is **dropped with a log**, not silently truncated |
| `[P-7]` | security | The device id must be passed to `SetMessageDebug` explicitly | The panel believed no device-scoped wrapper exists; one does — but its id is the **AD JID** while the message row is keyed on the **non-AD** JID, and the debug primary key is `(device_id, message_id)`. Passing it explicitly is what keeps the debug row findable |
| `[P-8]` | security | An inbound flood costs money and risks the number being banned for outbound spam | One `agentGate` enforcing three bounds in a single acquire |
| `[P-10]` | performance | The default transport's `MaxIdleConnsPerHost: 2` would re-handshake TLS per message, and a dead host would burn a full 90-second slot | An explicit `http.Transport` sized to the in-flight cap, with 10s dial and TLS-handshake timeouts |

Among the minors, `[P-17]` is worth naming: **`IsFromMe` alone does not stop two
local devices from messaging each other into an unbounded paid loop**, so a
sender that is itself a paired device on this server is skipped too. And `[P-11]`
placed the `ProtocolMessage` (edit) skip in the **bridge's guard rather than the
shared extractor**, so auto-reply's existing behaviour on edits is preserved —
the kind of distinction a shared refactor loses by default.

**Five declined**, each argued:

1. **Make the in-flight cap configurable, with a per-device sub-limit**
   (performance). The two lenses disagreed; senior argued for a constant — one
   shared peer, and ticket 05 already added five settings. The starvation concern
   is answered by the per-chat gate, which stops one chat, and in practice one
   abusive sender, from consuming the pool.
2. **A consecutive-failure circuit breaker** (performance). The short dial/TLS
   timeouts already make a dead host fail in ~10s, and hidden suppression state
   has no acceptance criterion and would surprise an operator debugging a partial
   outage.
3. **Refuse to send when the endpoint is not `https`** (security). A plain-HTTP
   agent on a private network is a normal topology; refusing would break a
   legitimate deployment.
4. **Cap or prune stored `metadata_debug` beyond the store's own limit**
   (performance). The 256 KiB bound belongs to ticket 03, and the cleanup job is
   scheduled in a later phase. The bridge only avoids submitting a payload the
   store will reject.
5. **Drain in-flight calls at shutdown** (performance). Acknowledged as a
   trade-off rather than fixed — there is no process-wide shutdown context to
   hang it on, and inventing one reaches well outside this ticket.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 17 acceptance criteria and is the
  smallest change that satisfies them — one new file, one call line, one
  behaviour-preserving extraction. It reuses `auto_reply.go`'s shape and
  `handleWebhookForward`'s detachment precedent rather than inventing either, and
  it leaves `submitWebhook` and the webhook payload untouched as AC-8 requires.
  The panel round caught three defects that would have shipped — a deadline that
  fails in the common case, a tenant-isolation fallback, and a concurrency bound
  that bounds nothing — plus a false claim about test coverage that would have
  made the rollback section untrue. The five declines are each argued against a
  named alternative or a deployment reality, not waved away.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-18 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Cut the branch from `ticket/cu-z8pmx9kcv8`, not `main`, and target the PR at
   that branch — ticket 05's helpers are a hard dependency not yet on `main`.
2. Build the extractor's table tests **before** relying on the refactor; the
   package has no existing `auto_reply` test to lean on.
3. Assert the redirect behaviour by test: the redirect target must never be
   contacted and must never see the signature header.
4. Measure the whole-module failure baseline in a clean worktree at `main` and
   compare per package — and correct ticket 05's record, whose "24" is the count
   for two packages, not the module.
5. Pass the resolved device id to `SetMessageDebug` explicitly, and confirm it is
   the same (non-AD) form the message row was keyed on.
6. Keep the `ProtocolMessage` skip in the bridge's guard; do not move it into the
   shared extractor.
7. Log no request body, response body or header value on any path, and put every
   URL through `RedactURL`.
