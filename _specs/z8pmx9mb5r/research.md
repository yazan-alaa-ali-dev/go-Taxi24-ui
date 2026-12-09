---
ticket: z8pmx9mb5r
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-09
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mb5r"
  github: ""
---

# Research — 29 · Record and return who sent each outbound message

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## What is already known at send time  <!-- RS-1 -->

The central finding: **the information exists on every path and is dropped.**

| Origin | What is already known at send time |
|---|---|
| the send endpoints | the authenticated principal on the Go context (tickets 23/25) |
| MCP tool | the explicit system principal the MCP helpers stamp |
| Chatwoot reply | the sender id and name on the inbound webhook payload |
| AI agent bridge | that it **is** the agent — model, session and thread are already in the diagnostics row |
| auto-reply | that it **is** the configured static reply |

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/domains/chatstorage` | The one package **all six** capture points and the storage layer already reach — `ui/rest`, `ui/mcp/helpers`, `infrastructure/whatsapp` and `infrastructure/chatstorage` each import it today — and it imports nothing that could close a cycle back. |
| the sent-message write | Stores the device's own JID as the sender for **every** origin, and marks the row as outbound. The device is already its own column. |
| `src/pkg/auth/auth_test.go` (`:22`) | Hard-asserts the catalogue **count** *and* spells out every id — so a new permission moves two assertions in one file. |
| `usecase/auth_test.go`, `usecase/identity_test.go`, `ui/rest/auth_test.go` | Each asserts the seeded admin's permission count. They assert the **derivation property** — a catalogue entry must reach admin with no grant edit — so the count moving is the assertion doing its job. |
| ticket 27's account rule | The bound any read-time name resolution must respect. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`domains/chatstorage`** — the value, its vocabulary and its stamp, in one new
  file.
- **five capture points** — one per origin.
- **storage + read path** — three columns and three response fields.
- **`pkg/auth`** — one new permission.

## Risks & unknowns  <!-- RS-4 -->

1. **A warning derived from a Go stack across a goroutine boundary is a
   constant.** An "unstamped send" check built that way answers the same thing
   every time and detects nothing.
2. **Read-time name resolution that is account-blind re-opens ticket 27's
   cross-tenant read** — through a **field** rather than a route, which is
   exactly the shape a route-level guard does not catch.
3. **Three loose context values are three chances for one to be missing.** A
   single struct is the difference between "the origin is absent" and "the origin
   is half present".
4. **Splitting the setter, the reader and the validator across packages lets them
   drift**, and the vocabulary is required to be closed.
5. **Backfilling would be a guess.** A pre-migration row has no origin, and
   rendering one would be worse than reporting its absence.
6. **A catalogue count assertion plus an explicit id list** means a new
   permission moves more assertions than a count bump suggests — and several are
   in packages this ticket otherwise does not touch.
7. **Named files that do not exist** in a plan's file list fail the build rather
   than the review.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the value live?** → In the one package every capture point and
   the storage layer already import, beside its vocabulary and its stamp.
2. **Struct or loose values?** → **Struct.**
3. **Is the origin permission-gated?** → **Yes**, with its own permission.
4. **Is the name resolved account-aware?** → It must be, or the ticket reopens a
   closed cross-tenant hole.
5. **Is anything backfilled?** → **No** — absence is reported, never guessed.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Two of revision 1's claims were structural and could not have shipped; both are
  recorded above (Risks 1 and 2) rather than carried forward.
