---
ticket: z8pmx9mf16
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-14
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf16"
  github: ""
---

# Research — 6 · The account scope store and the accounts/users API layer

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## The finding that decides the phase  <!-- RS-4 -->

> **The account is not a scope on the wire.**

There is no account header, no impersonation request and no account-switch
endpoint. **Exactly one thing carries scope to the server — the device id** — and
the backend derives the account from that device's ownership. "The current
account" is a **client-side lens** and nothing more.

## The second finding, which invalidated four decisions  <!-- RS-4 -->

The first pass declared four wire shapes "undocumented" and chose a defensible
reading for each. **All four are documented.** The reference carries a
**complete embedded API specification** that the first pass never reached, having
stopped at the prose sections — and **one of the four guesses was outright wrong
and would have made every device reorder answer `400`**.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/stores/` | Home of the lens: a persisted store whose one action clears the device selection **in the same synchronous call**. |
| the device selection | The only carrier of scope. A lens that moves without it produces the undiagnosable failure below. |
| `src/api/` | One module per area — where the typed clients for the account and user endpoints belong. |
| the reference's embedded specification | The authoritative source for all four shapes the first pass guessed at. |
| the source-policy suite | The repository's idiom for executable rules — which is what lets two of the four pieces exist at all. |
| the message/notice copy | Must not name which of three joined causes collided, and must not assert that anything does not exist. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the lens store**, persisted, with one action.
- **pure scope logic** — how the lens becomes (or fails to become) a request
  parameter, and how privileged device fields are read.
- **the request layer** — typed clients for the account and user endpoints.
- **executable rules** that keep the first two honest.
- **No screen is touched.**

## Risks & unknowns  <!-- RS-4 -->

1. **A lens that moves without the device selection is the phase's most
   expensive possible bug.** The next request carries a device from the
   *previous* account, and the backend answers with the **same body** it gives
   for a device that never existed — so the operator sees a dashboard that has
   **silently gone blank with no diagnosis available anywhere**.
2. **Four wire shapes were guessed when they are documented**, and one guess was
   wrong in a way that would have broken every device reorder.
3. **Four later tickets will each invent their own answer** to "which devices am
   I looking at" unless this is built once, centrally — and then they will
   disagree.
4. **A notice that names which of three joined causes collided leaks
   existence**, and a notice that asserts something does not exist makes a claim
   the backend deliberately refuses to make.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **One state write or two?** → **One.** The lens and the device selection move
   together, synchronously.
2. **Where do the shapes come from?** → The reference's **embedded
   specification**, read in full — not from the prose sections alone.
3. **What do the notices say?** → "Not found, or not available to your account" —
   never "no such account or role", because that would both name the cause and
   assert a non-existence.
4. **Are any screens changed?** → **None.**

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The decisive correction was a **reading** failure, not a design one: the
  documentation existed and was not reached.
