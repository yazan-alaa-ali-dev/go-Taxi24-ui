---
ticket: z8pmx9kzc9
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc9"
  github: ""
---

# Research — 18 · Resolve the account and enforce the transport check on the reply path

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` run happened on 2026-08-25.

## Anchors, not line numbers

The line anchors quoted in the ticket text (`agent_bridge.go:295`, `:315`) were
**already stale at HEAD** — the row read is at `:309`, the delivery call at
`:338` — and this ticket moves them again. Every location below is therefore a
**symbol**.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/agent_bridge.go` | The whole change. `runAgentBridge` already reads the arrival device's row **once** and uses it **twice** (endpoint selection, agent payload). `deliverAgentReply` carries a "same client" invariant comment, and reaches a single `SendMessage` call — the one place a reply is actually sent. |
| `src/infrastructure/whatsapp/auto_reply.go` | Sends on the **same client for the same inbound event** — so it is the obvious second path to gate, and the reason not to: it reads no device row, so gating it would add a read to a second path. |
| `src/infrastructure/whatsapp/webhook_forward.go` | `resolveDeviceRowForWebhook` (ticket 17) is the read this ticket reuses. Its webhook projection is a **shipped contract**, not a duplicate to reconcile. |
| `src/ui/rest/send.go`, `src/ui/mcp/send.go` | Operator-initiated sending; out of scope by CON-2 and asserted by diff. |
| `src/infrastructure/chatstorage/sqlite_repository.go` | Migration 53 defaults `transport` to `''`; no code path writes `meta_cloud`. |
| device-list / `deriveState` | The UI half of "registered but not live": a `meta_cloud` row has no whatsmeow store session, so no client is built and the device renders `disconnected`. |
| `src/validations/` | The closed transport list and its read-side rule. |
| `src/infrastructure/whatsapp/agent_bridge_test.go` | Existing keyed literals for `deliverAgentReplyArgs`, and `buildAgentRequest` call sites whose **final parameter type** changes. Also `agentRepoSpy`, which overrides only `SetMessageDebug` and embeds a nil interface. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | `AgentTimeout` (90s) — the staleness bound on the row read. |
| Deployment runtime files | **Read only; never modified** (CON-1, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`infrastructure/whatsapp`** — one file plus tests. Nothing else.
- **Deliberately untouched:** `webhook_forward.go`, `auto_reply.go`,
  `ui/rest/send.go`, `ui/mcp/send.go`, and every transport-writing surface (there
  is none).

## Available validation commands  <!-- RS-3 -->

```
go build -C src ./... ; go vet -C src ./...
go test -C src -tags purego -count=1 ./...
CHAT_STORAGE_TEST_POSTGRES_URI=… go test -C src -tags purego -count=1 ./...
```

Baseline: one pre-existing failure, `TestResolveDocumentMIME`.

**The read baseline must be measured before the first edit**, and it is a
**pair**, not a number:

| Case | Pre-ticket device-row reads |
|---|---|
| JID row resolves and carries a `webhook_url` | 1 |
| JID row carries no `webhook_url`, no session id resolves | 1 |
| No row resolves at all | 1 |
| JID row carries no `webhook_url` **and** a session id resolves | 2 |

Counted through **both** seams. The permanent test cannot take the "before"
number — it references struct fields that do not exist yet and would not compile
on the unmodified tree — so a throwaway file is written, run, and deleted.

## Risks & unknowns  <!-- RS-4 -->

1. **A synthetic Meta JID is syntactically valid.** Any check on the shape of the
   identifier is the wrong check, and it looks right.
2. **Flat routing fields on the delivery arguments fail open.** If `Client`,
   `AccountID` and `Transport` are separate fields, ticket 19 can swap the client
   to a sibling without swapping the transport — and the gate then validates the
   **arrival** device while sending on the **sibling**, silently.
3. **Revision 1's fail-open justification is true today and false the moment
   ticket 19 ships** — which is the only world in which the gate can fire at all.
4. **A gate that must be *called* is a gate ticket 19 can forget.** It has to sit
   at the one place the reply is actually sent, so a later candidate passes
   through it **by construction**.
5. **A pre-flight-only refusal is an optimisation, not a guarantee** — and
   treating it as the guarantee is the same mistake as (4).
6. **The row is up to 90s stale by delivery time.** Acceptable as a description
   of the arrival device; **not** acceptable as a freshness source for a ticket-19
   selection.
7. **No API can write `transport = 'meta_cloud'` today**, so the gate cannot be
   validated against a naturally occurring row — and must be correct **before**
   one can exist.
8. **The "UI half" of "registered but not live" does not hold universally.** A
   hand-edited row carrying **both** a live whatsmeow session and
   `transport = 'meta_cloud'` renders as logged-in while the gate refuses its
   replies. Reachable only by direct database access.
9. **A UI test for that half would be a tautology** — it passes today, unchanged,
   and passes identically for `whatsmeow`, so it would record a false pass.
10. **The agent response is decoded from a per-device configurable endpoint**, so
    anything in it that could steer delivery is an injection vector.
11. **A read-count claim is easy to state vacuously.** It must be scoped to
    **device-row** reads (not `NormalizeJIDFromLID`'s store lookups,
    `StoreSentMessageWithContext` or `SetMessageDebug`) and counted through both
    seams.
12. **The existing test spy overrides only one write** and embeds a nil
    interface, so the successful half of a differential test panics rather than
    failing.
13. **The invariant comment will disagree with the code** unless it is rewritten
    in the same change.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **How are the routing facts bound to the client?** → As **one indivisible
   value** — a send target carrying the client, its identity and the two routing
   facts — not four flat fields. This is the change that makes ticket 19 unable to
   swap one without the other.
2. **Where does the gate live?** → **Two places, for two different reasons:**
   pre-flight right after the row read, so a device that can never deliver does
   not burn a paid agent call; and **at the send exit, mandatory**, which is the
   guarantee.
3. **Is `auto_reply.go` gated?** → **No**, and the scope is written into the AC
   rather than left implicit: it reads no device row, so gating it would add a
   read to a second path.
4. **What happens to a transport outside the closed list?** → Treated as
   `whatsmeow` — the closed-list read rule — neither refused nor echoed.
5. **Is the webhook projection reconciled with this path's read?** → **No.** It
   is a shipped contract, not a duplicate.
6. **Is the UI half tested?** → **No — verified by source review, with the limit
   stated.** The proposed test was a tautology and would have recorded a false
   pass.
7. **Is anything from the agent response read after the call?** → Only the reply
   text. Verified by source review.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- One claim in the ticket's own text was corrected here: "no read is performed at
  all" when the agent returns an empty reply is **false** — the row read
  *precedes* the agent call, so one read has already happened before any reply
  exists. The criterion is restated as "no read is added **after** the response
  arrives".
