---
ticket: z8pmx9m6ah
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-02
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ah"
  github: ""
---

# Research — 25 · Scoping and leak closure

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/ui/websocket` | `RunHub` is the **single** goroutine on which every write happens today — and it **has no recover**. A write from a per-connection reader races the broadcast, and gorilla's `panic("concurrent write to websocket connection")` lands there and takes the **whole process** down. |
| `src/infrastructure/whatsapp` (event path) | The per-event loop the fan-out filter runs inside — a query there is a defect, not a slowdown. |
| `src/usecase/device.go` | `CreateDevice` **hard-codes an empty account**, while the seeded ordinary role holds device create and pair. |
| `src/ui/rest/middleware/device.go` | The header/query resolution, including its **no-id fallback**, and `ResolveDevice`'s JID lookup that returns the instance's own id. |
| `src/ui/rest/` (`/devices/:device_id/*`) | The path-param handlers that resolve a device from caller input. |
| Chatwoot handlers | Resolve a device from a **path param, a request body and a query string** — three more entry points for the same rule. |
| `src/ui/mcp/` | A non-HTTP entry point with **no HTTP principal to stamp**, which fail-closed redaction would silently strip fields from. |
| ticket 24's boot assertion | The established shape for "make forgetting impossible", reusable here. |
| `src/domains/device/interfaces.go` | Where the device usecase interface actually lives — not the file an earlier plan table named. |
| `src/pkg/auth/` | A leaf every file imports. Relevant as the place an all-permissions principal must **not** live. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change; no schema change; no migration. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **middleware + REST handlers** — the ownership rule at every device-resolution
  point, and a boot assertion that catches a route naming a device without one.
- **usecase** — the cached account field and its refresh points; the redaction
  decision moved to where the fetch is chosen.
- **websocket** — per-connection identity, per-recipient narrowing, and the
  unicast reply.
- **MCP** — an explicit system identity.

## Risks & unknowns  <!-- RS-4 -->

1. **The unicast reply is a data race that kills the process.** Writing a reply
   straight to the requesting connection races the broadcast on the hub
   goroutine, and the resulting panic lands where there is **no recover**.
2. **`POST /devices` becomes a black hole for the very role this ticket
   serves.** Device creation hard-codes an empty account while the ordinary role
   can create and pair — so an ordinary user would create a device they can then
   **never list, pair, or delete**.
3. **Two inputs to one rule.** The account cached on the instance and the account
   read from the row can diverge, so a device could appear in a listing and 404
   on use, or the reverse.
4. **The 404 body leaks the thing it is meant to hide.** It echoes the
   **resolved** device id, and resolution falls back to a JID lookup returning
   the instance's own id — so probing with a JID answers with a *foreign
   device's name* for a real device and with the submitted string for a missing
   one. The "same body as a genuinely missing device" guarantee was **false as
   written**, and the difference hands the prober another account's device name.
5. **The cached account can go stale on one path** — an attach that changes a
   device's account without refreshing the cached field.
6. **A fan-out filter that compares a value with itself reads exactly like a
   filter** while delivering everything to everyone — and the broadcast function
   cannot be unit-tested, because it needs a live connection.
7. **An all-permissions principal in a leaf package every file imports is a
   loaded gun**: one accidental call from a REST file would be a **total
   authorization bypass** that no test would notice.
8. **Hand-placed guards are forgettable** — twelve of them need the same
   boot-time safety net ticket 24 established.
9. **Fetching a redacted field and discarding it** satisfies the letter of
   redaction and none of its cost or exposure intent.
10. **Some routes name a device but ask a different scope question.** An
    account-scoped administration route's question is "does this device belong to
    *this account*", not "does the caller's account own it" — mounting the
    ownership rule there would **look like a scope check while checking something
    else**.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **How is the ownership check made free?** → One field cached on the in-memory
   device instance, populated wherever an instance is created **or its account
   changes**.
2. **How is a second copy of the rule prevented?** → A boot-time assertion in the
   shape ticket 24 established — a route naming a device without the guard stops
   the server.
3. **Does the fetch-devices broadcast become principal-filtering?** → **No** — it
   keeps its semantics, and the payload gains the field that lets narrowing
   happen per recipient.
4. **Where does the system identity live?** → **Not** in the leaf. In the MCP
   package, so misuse from a REST file would require importing it — visible in
   review.
5. **What does the ownership 404 echo?** → The **caller's own string**, never the
   resolved id.
6. **Is an account-administration route guarded by the ownership rule?** →
   **No — exempted deliberately**, with the reason recorded, because it asks a
   different question and the repository already enforces its actual scope.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The most consequential finding here is not a leak but a **crash**: the planned
  unicast reply would have raced the hub's only writer and killed the process.
