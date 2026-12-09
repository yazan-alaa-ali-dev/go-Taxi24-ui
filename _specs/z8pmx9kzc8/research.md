---
ticket: z8pmx9kzc8
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc8"
  github: ""
---

# Research — 17 · Carry `account_id` and `transport` in the outbound webhook

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It documents what the codebase looked like to the work, not a
> `/research` run on 2026-08-25.
>
> Two claims in the ticket's own original research were checked here and found
> **wrong**; both are corrected below (Risks 1 and 8).

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/webhook_forward.go` | `getWebhookConfigForDevice` (`:178`) answers **one** question — "what webhook config should this event use?" — via **two** resolution paths: the JID path (`:187`) and the session-id fallback (`:213`, gate at `:232`). Both apply a non-empty-`webhook_url` gate. `isEventWhitelistedForDevice` (`:296`) switches from the global whitelist to the **device** whitelist on a non-nil config. Also holds the `groupNameCache` dedup pattern. |
| `src/infrastructure/whatsapp/event_message_handler.go` | `:224` and six sibling call sites — the forward path runs on a **detached per-event goroutine** with its own 30s context, **not** on the whatsmeow event thread. |
| `src/infrastructure/whatsapp/agent_bridge.go` | `agentRequest`/`agentResponse` and the second device-row read, on its own goroutine with a different lifetime and cancellation. |
| `src/infrastructure/chatstorage/sqlite_repository.go` | `GetDeviceRecord`'s explicit `SELECT` list **omits the webhook columns** although `DeviceRecord` has fields for them — they come back `nil`/`""` and the type quietly lies. The identical defect ticket 16 fixed for the routing columns, in the same function family. Both seams are PK seeks (`WHERE device_id = ? LIMIT 1`). |
| `src/domains/chatstorage/chatstorage.go` | `DeviceRecord` carries `db` tags only — no `json` tags — and holds `WebhookSecret`. |
| `src/infrastructure/whatsapp/webhook_route_test.go` | `webhookRouteStubStorage` **embeds a nil interface**, so a swapped call compiles and **panics at run time** rather than failing to build. |
| `src/cmd/root_test.go` | `TestLogAgentConfigurationDisabledIsSilent` asserts the exact log surface of the function a new startup line would touch. |
| `src/validations/` | `TransportWhatsmeow` / `TransportMetaCloud` / `IsValidTransport` — the existing spellings, and the read-side enforcement `usecase/account.go` already applies. |
| `src/pkg/utils/agent.go` | `:50` — `AgentSignatureValue` covers the **body alone**, with no timestamp and no nonce. |
| `docs/webhook-payload.md` | The **only** consumer surface for this payload — no MCP, no gowa-ui, no OpenAPI schema. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | `AgentWebhookSign` — **off by default**, and the key is a single global shared secret. |
| `readme.md`, `docs/webhook-payload.md` | The documentation surfaces in scope. |
| Deployment runtime files | **Read only; never modified** (CON-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`infrastructure/whatsapp`** — the row/projection split, the payload
  injection, the deduped ambiguity log, and two `agentRequest` fields.
- **storage** — one widened `SELECT` list (a pure read change, no schema effect).
- **`cmd`** — one startup warning.
- **Not affected:** any routing decision, `agentResponse`,
  `GetDeviceRecordByJID`'s ambiguity behaviour, and the Meta Cloud channel
  itself — `transport` is **reported, never written**, by this ticket.

## Available validation commands  <!-- RS-3 -->

```
go build -C src ./... ; go vet -C src ./...
go test -C src -tags purego -count=1 ./...
CHAT_STORAGE_TEST_POSTGRES_URI=… go test -C src -tags purego ./infrastructure/chatstorage/...
```

Baseline on this branch: **one** pre-existing failure, `TestResolveDocumentMIME`.
The PostgreSQL run matters because step 1 changes a `SELECT` list and `COALESCE`
on a boolean column is exactly where the two engines disagree.

`-race` is **unavailable on this host**: it requires cgo and there is no C
toolchain (`cgo: C compiler "gcc" not found`) — the same reason the suite runs
under `-tags purego`.

## Risks & unknowns  <!-- RS-4 -->

1. **The latency premise in the ticket's own research is false.** The forward
   path is a detached per-event goroutine with its own 30s context, not the
   whatsmeow event thread. AC-6 still holds to the letter, but the honest reason
   is "don't add work to a per-event goroutine", not "don't block the socket".
2. **The one-question/two-questions conflation is the central risk.** Keeping the
   usable-`webhook_url` gate on a function that now returns the row yields
   `account_id: ""` for **every** device on the global fallback — the majority
   deployment, and the exact case the ticket exists to serve. A warn log placed
   there would then fire **once per inbound message**.
3. **Removing the gate entirely is equally wrong.** It is load-bearing beyond URL
   selection: returning a config for a row with `webhook_events` set but no
   `webhook_url` would switch `isEventWhitelistedForDevice` to the device
   whitelist and **silently stop forwarding events that are delivered today**.
4. **Precedence between the two rows is unstated**, and an existing test pins
   exactly that collision (a blank-`jid` row).
5. **A counting stub can be vacuous.** The JID query does not go through the same
   seam as the session-id query, so counting one seam would assert 1-vs-1 and
   prove nothing.
6. **A byte-comparison test for AC-2 cannot pass:** `json.Marshal` sorts map keys
   and `account_id` sorts first.
7. **A test stub embedding a nil interface** turns a swapped call into a run-time
   panic in an unrelated test rather than a compile error.
8. **"Signing removes replay" is wrong.** `AgentSignatureValue` covers the body
   alone with no timestamp or nonce, so a captured request stays replayable.
   Signing removes **key disclosure to every destination** — a different property.
   This kind of security reasoning is worse than none.
9. **With signing off, the global key goes verbatim to every per-device
   endpoint**, so every such integrator already holds the credential for all
   other devices — and this ticket lets that key mint requests carrying an
   arbitrary `account_id`.
10. **`account_id` becomes an externally visible identifier** that leaves the
    deployment, reaching the global fallback list too.
11. **Widening `GetDeviceRecord` carries `webhook_secret` through more call
    sites**, on a struct with no `json` tags.
12. **A startup `error` on upgrade** would make every existing deployment emit
    `level=error` for a config that did not change.
13. **An ambiguity log naming a phone number at warn level, per event**, is a PII
    volume problem.
14. **The payload map is shared with the Chatwoot goroutine**, so injection
    ordering is a correctness property, not a style one.
15. **The row is read 2–4× per message across two goroutines.** Deduplicating
    across them is a design change — different lifetimes, different cancellation.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Split or widen?** → **Split.** One function answers "which row is this
   event's device?" and returns a row whenever one is found; a second answers
   "does that row carry a usable webhook config?" The gate is **moved, not
   removed**.
2. **Which query replaces the fallback's?** → `GetDeviceRecord(sessionID)` — the
   **same single PK seek**, returning the whole row instead of four columns.
   Prerequisite: widen its `SELECT` list, the same fix ticket 16 made.
3. **Precedence when neither row has a usable webhook?** → The **session row**
   wins for account purposes, because the JID row may be the blank-`jid` row the
   existing test pins.
4. **How is AC-6 stated honestly?** → As a **storage method-call** count, across
   **both** seams — not as a cost guarantee. The per-event HTTP call dominates
   either way. An `allocs/op` benchmark is declined: the same function builds a
   fresh `http.Transport` per call, so the benchmark would measure that and
   mislead.
5. **How is AC-2 tested?** → Per-field assertions plus an exact key-set check.
6. **Is the transport echoed?** → No — through the closed list; anything outside
   it reports `whatsmeow`.
7. **Is the ambiguity log rate-limited?** → Deduped per JID per hour, using the
   `groupNameCache` pattern already in the file.
8. **Startup line severity?** → **Warn**, not error — and placed **after** the
   `AgentEnabled()` early return so the existing silence test's premise holds.
9. **Is `addWebhookSessionID`'s registry walk removed?** → **No.** Using the
   row's device id unconditionally would populate `session_id` on events that
   today have none — an AC-2 violation. Recorded in Out of scope with the reason.
10. **Are the two functions renamed?** → Yes, **as a conscious decision**: both
    old names describe the opposite of what the functions return, and a caller
    trusting the old name would read routing data out of a config.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Two of this ticket's own prior claims were corrected here rather than carried
  forward (Risks 1 and 8).
