---
ticket: z8pmx9kzca
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzca"
  github: ""
---

# Research — 19 · Fail over by priority inside a single account

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` run happened on 2026-08-25.
>
> The decisive finding here was made **in whatsmeow's own source**, not in this
> repository — and it invalidated the mechanism the first design was built on.

## Anchors, not line numbers

Everything names symbols. The line anchors in the ticket text were already stale
at ticket 18's HEAD, and this ticket moves them again.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/agent_bridge.go` | The shape at HEAD: the row read, the routing projection, ticket 18's `agentSendTarget`, the **pre-flight refusal**, the billed agent call (up to `AGENT_TIMEOUT` 90 s), the sanitise step, the delivery budget, and the `agentSendMessageFn` seam below the send gate. The selection goes between the sanitise step and the delivery call — the one place ticket 18's AC-3 reserved for it. |
| **whatsmeow** `client.go`, `send.go`, `request.go` | The source of the central finding. `SendMessage` reaches `ErrNotConnected` from **two** indistinguishable places: `sendNodeAndGetData` (`client.go:918`, `sock == nil` **before** the frame is marshalled — nothing sent) and `retryFrame` (`request.go:208`, reached from `send.go:442` — the frame **was written**, the server answered with a disconnect node, and the reconnect found no socket, so **WhatsApp may already hold the message**). `ErrClientIsNil`/`ErrNotLoggedIn` are returned at the top of `SendMessage` (`send.go:186-205`), before any frame. The `sock == nil` test is at `client.go:915-919`. |
| `src/infrastructure/whatsapp/jid_utils.go` | `NormalizeJIDFromLID` reads `client.Store.LIDs` — a **per-device** lookup. A LID is meaningful only inside the LID map of the device that saw it. |
| `src/infrastructure/whatsapp/agent_bridge_test.go` | `TestMetaCloudDeviceRefusesBeforeTheAgentCall` uses an accounted Meta device and asserts the agent is called **zero** times — a ticket-18 acceptance test that a narrowed pre-flight would **invert**, not rewire. |
| `src/infrastructure/chatstorage/account_repository.go` | Where the sibling query and the marking statement belong; the account predicate lives here, in SQL. |
| `src/validations/account_validation.go` | The single home for the §5.3 switch table, so the send path and the operator surface cannot disagree. |
| `src/usecase/account.go` | `devicesOfAccount` — which reports an out-of-list transport as `""`. Relevant because `""` is the column default the table reads as **whatsmeow**. |
| `src/ui/rest/send.go`, `src/ui/mcp/send.go` | Untouched (CON-2). |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | `AgentTimeout` (90 s), `agentMaxInFlight` (32), the delivery budget. |
| Deployment runtime files | **Read only; never modified** (CON-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`infrastructure/whatsapp`** — the ordering function (its own file, because
  purity is an acceptance criterion), the two-attempt delivery, candidate
  resolution, classification and marking.
- **storage + domain + validations + usecase** — one sibling query, one marking
  statement, the shared switch table, and the operator-facing fields.
- **Not touched:** `webhook_forward.go`, `auto_reply.go`, `getMigrations()`, and
  every operator-initiated send path.

## Available validation commands  <!-- RS-3 -->

```
go build -C src ./... ; go vet -C src ./...
go test -C src -tags purego -count=1 ./...
CHAT_STORAGE_TEST_POSTGRES_URI=… go test -C src -tags purego -count=1 ./...
```

The ticket-18 read-count test must be **re-run on the unmodified tree of this
branch, before any change**, so NFR-1's "+0" is measured rather than inherited.

## Risks & unknowns  <!-- RS-4 -->

1. **`ErrNotConnected` does not prove nothing was sent.** It arrives from two
   indistinguishable code paths, one of which has already written the frame. A
   switch on it is **exactly the duplicate-reply bug the ticket exists to
   prevent**, arriving through the error the design most wanted to trust.
2. **Reading connectivity when the agent responds is a prediction, not a
   check** — up to 90 s before the send, inside a window where auto-reconnect
   makes the socket legitimately flap. One dropped keepalive would switch the
   customer's reply to a different number for a device that reconnects in
   seconds.
3. **Narrowing the pre-flight refusal reinstates an exhaustion case.** A device
   that can never deliver would hold one of 32 in-flight slots and up to 90 s of
   goroutine and socket **per inbound message**, on a trigger that is
   unauthenticated — anyone who messages the number.
4. **…and it would invert a ticket-18 acceptance test**, not merely rewire it.
5. **…and it buys nothing:** every transition out of a Meta arrival is refused in
   this scope, so refusing before the billed call is the correct **terminal**
   answer, not a skipped optimisation.
6. **The conversation must not swap with the device.** The inbound question is
   stored in the arrival device's partition; writing the answer into the
   sibling's would leave one chat with a question and no answer, and another with
   an answer and no question. The debug row's `chat_jid` resolves through a
   **per-device** LID lookup, so fixing the device key alone still
   de-partitions it on exactly the failover path.
7. **The customer's address must not swap either.** The raw sender may be a LID,
   meaningful only inside the arrival device's LID map. A sibling that has never
   spoken to this customer has no such mapping: at best the send fails, at worst
   it resolves **elsewhere** — "the reply reaches the wrong person", arriving
   *around* the SQL boundary rather than through it.
8. **Marking driven by the refusal reason rather than the send error is a
   denial-of-service.** Three brief reconnects would write `send_state='blocked'`
   on a healthy number that is never cleared automatically — so a stranger,
   messaging the number three times during a 30-second logout, could take it out
   of service until an operator noticed.
9. **Without a time window, three occurrences months apart latch.**
10. **Two seams asking the same question can disagree.** If the ordering reads
    connectivity through one function and the send exit through another, the
    ordering can select a candidate the exit then refuses — with the arrival
    already excluded and nothing left to try, a fallback that **silently never
    fires**.
11. **A displayed transport and a judged transport are different questions.** The
    operator surface sanitises an out-of-list value to `""`, which the switch
    table reads as whatsmeow — so a row holding an unknown transport would be
    reported as an **allowed** fallback while the reply path refuses it.
12. **A per-candidate registry walk on the failure branch** is a second cost
    multiplier where one snapshot suffices.
13. **Every `meta → *` row of the switch table is unreachable in production until
    ticket 20** — specified and tested, not exercised (CON-5).
14. **The account column is writable by anyone holding the shared credential**,
    and after this ticket that action reroutes live customer traffic (CON-8).

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Which conditions permit a switch?** → An **allowlist**: the transport gate
   refusing; connectivity false **checked at the send instant**; and the two
   errors returned before any frame. `err == nil` is delivery. **Everything else,
   including unknown, is on the no-switch side** — a whatsmeow version that adds
   an error this function has not been taught about cannot cause a duplicate.
2. **When is connectivity read?** → **At the send instant** — not a prediction at
   all, but the same condition the very next call would hit, one microsecond
   later.
3. **Does the pre-flight refusal move?** → **No.** Ticket 20 owns relaxing it, at
   the same time it makes `meta → meow` real.
4. **What swaps on a switch, and what does not?** → The sending device swaps
   wholly (client, identity, account, transport travel together). The **storage
   device and client** stay the arrival's, and the fallback attempt addresses the
   **resolved** phone JID rather than the raw sender.
5. **What guards the address problem?** → A resolved-phone check, computed from
   data the bridge already has, which returns **no fallback at all** when false,
   with a coded reason. The arrival attempt keeps addressing the raw sender
   exactly as today — zero behaviour change on the green path.
6. **What drives marking?** → The **send error**, classified: terminal is exactly
   "this slot has no session at all"; everything else, including unknown, is
   transient and never written. Deliberately asymmetric with the transport gate,
   which is fail-*closed*: refusing to send is inaction; marking takes a working
   number out of service and is never lifted automatically.
7. **Is the order bounded?** → Yes — at most **two** entries: the arrival device
   and one fallback.
8. **Residual trade-off, recorded rather than hidden:** a socket down at the send
   instant that would have recovered within the delivery budget still causes a
   switch rather than a wait. §5.2 already made that choice, and the alternative
   (waiting, then possibly losing the reply) is worse than the customer seeing a
   different number once.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The finding that reshaped the ticket was made by reading **whatsmeow's own
  source** while answering the panel, not by reasoning about the error's name.
