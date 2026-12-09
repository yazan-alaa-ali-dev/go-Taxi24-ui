---
ticket: z8pmx9md70
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md70"
  github: ""
---

# Research — 4 · Silent refresh, 401 recovery and token rotation

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/stores/auth.ts` | Owns the pair. Its `boot()` already **sees an expired access cookie, drops it, keeps the refresh token and gives up**, with a comment saying recovery belongs to this ticket — and its live-token case falls **through** to a shared write, which stops working once a recovery branch exists. |
| `src/lib/ws.ts` | `sync()` derives the socket from store state rather than being commanded — the reconciliation idiom this ticket reuses rather than extends. The principal is frozen at the handshake, so a rotated token needs a reopen. |
| `src/lib/http.ts` | The only place that learns a request got a 401 — and the right home for the reactive path, knowing nothing else. |
| ticket 3's 401 handler | Correctly reads a refused token as a session ending — which is exactly why an unrecovered 401 currently ends the session. |
| the reference contract | The fifteen-minute access token, the thirty-day refresh token, and the rotation rule: the server revokes the old refresh token on every successful call. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the session store** — the rotation itself, single flight.
- **a new schedule module** — knowing only when the access token dies.
- **the HTTP client** — knowing only that a request got a 401.
- **the socket** — reopened after rotation.

## Risks & unknowns  <!-- RS-4 -->

1. **Reading the refresh token from the cookie at the moment of use narrows one
   window by opening a worse one.** It shortens the reuse-detection window and
   opens a **principal-substitution** window in its place. This changed the
   specification, not just the code.
2. **Rotation makes partial replacement fatal.** If both halves are not replaced
   together, the next refresh presents a revoked token, reuse detection fires,
   and the **whole family** is revoked — turning a renewal into a forced logout
   everywhere.
3. **Concurrent 401s must collapse to one refresh.** Without single flight, a
   page issuing several requests turns one expiry into several rotations, each
   invalidating the last.
4. **A 401 on the refresh call itself must not recurse.**
5. **The socket cannot learn a new token.** The principal is frozen at the
   handshake, so rotation without a reopen leaves a socket authenticated as a
   session that no longer exists.
6. **`boot()`'s existing fall-through breaks** once a recovery branch is added —
   the live-token case shares a write the new branch cannot use.
7. **A failed refresh must end the session cleanly and say the right thing.** A
   half-working state — store cleared but socket open, or routed to login with
   the wrong sentence — is the outcome this ticket exists to remove.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does each piece live?** → Three pieces with deliberate boundaries:
   the rotation with the tokens, the schedule knowing only *when*, and the
   reactive path knowing only *that a request failed with 401*.
2. **Is the rotation single flight?** → **Yes**, or concurrent 401s multiply it.
3. **Where does the refresh token come from?** → From the store, not read back
   from the cookie at the moment of use.
4. **Does the socket reopen after rotation?** → **Yes**, through the existing
   reconciliation — not a new command path.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The ticket is written against a comment the previous ticket left in the source:
  recovery was explicitly deferred to here.
