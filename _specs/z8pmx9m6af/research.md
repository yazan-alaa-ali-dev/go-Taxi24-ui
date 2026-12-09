---
ticket: z8pmx9m6af
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6af"
  github: ""
---

# Research — 23 · Login and tokens

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/pkg/auth/` | Ticket 22's leaf: the permission catalogue, the bcrypt helpers, and `DummyVerifyPassword` — shipped **precisely** to close the user-enumeration timing oracle. `password.go:82-84` short-circuits verification to false **without bcrypt** when the password is empty. |
| `src/usecase/identity.go` (`:15-25`) | Ticket 22's established placement rule: anything orchestrating over the repository belongs in `usecase/`, not in the leaf. |
| `src/infrastructure/chatstorage/user_repository.go` | `GetUserByUsername` (`:335`) is the **only** user read that exists — and `refresh_tokens` carries only a user id, not a username. `:336` refuses a blank username with a plain formatted error, **not** a no-rows sentinel. |
| `fiber/v3@v3.4.0/app.go` (`:1095-1097`) | `Add` builds the chain as `append([]any{handler}, handlers...)` — the **first** argument runs first. |
| `src/cmd/rest.go` | Where the `/auth` group has to mount: base-path-correct **and** public. |
| `src/pkg/sqlite/sqlite_purego.go` (`:17`) | `FormatChatStorageURI` sets `busy_timeout(30000)`; a bare test database opened without it errors instead of waiting. |
| migrations 69–72 (ticket 22) | The refresh-token table, its three indexes, and the rotation invariant — **already shipped**, so this ticket adds no migration. |
| `src/config/settings.go` | Home for the **non-secret** auth settings only. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Non-secret settings. The signing secret is deliberately **not** here (C-5). |
| `docs/openapi.yaml`, `readme.md` | Documentation surfaces in scope. |
| Deployment runtime files | **Read only; never modified** (C-3, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **leaf `pkg/auth`** — token sign/verify, refresh-token generation and digest,
  the principal and its immutable cache, and the bcrypt semaphore.
- **domain + storage** — refresh-token statements, a user read by id, and the
  identity snapshot.
- **usecase** — login / refresh / logout / me / verify, plus cache reload.
- **REST** — four endpoints, two limiters, and one permissive middleware.
- **`cmd`** — one middleware line, a group move, and a sweeper.
- **Unchanged:** every existing route's behaviour and guard; basic auth.

## Risks & unknowns  <!-- RS-4 -->

1. **The rate limiter would never have run.** Fiber v3's `Add` puts the *first*
   argument first, so registering a handler ahead of a limiter means the limiter
   is never reached — a login handler that returns a response never calls
   `Next()`. Two acceptance criteria would have shipped as **dead code**, and a
   hand-built test would have passed against the same wrong assumption,
   **certifying the defect**. This is the clearest case in the ticket of a green
   test proving nothing.
2. **The refresh path has no way to read its user.** The only user read is by
   username, and the refresh row carries a user id — so an implementer would
   invent an extra method mid-implementation (a scope violation) or re-run the
   three-query snapshot read **per refresh**.
3. **The empty-password enumeration oracle.** Verification short-circuits to
   false *without* bcrypt for an empty password, so the cheapest possible probe
   returns in microseconds for a real user and ~300 ms for an unknown one —
   defeating the indistinguishability requirement completely, and walking
   straight past the countermeasure ticket 22 shipped for it.
4. **Login that does not check `status`** lets a disabled user obtain a live
   token pair and a persisted refresh family.
5. **Family revocation fires on ordinary client concurrency.** Two parallel XHRs
   from one browser would log the user out **everywhere**.
6. **`refresh_tokens` grows unboundedly** — thousands of rows per active session
   that an expiry-only sweep never touches.
7. **A per-IP limit cannot bound CPU when "distinct IP" is free**, and with a
   forwarded-host header unvalidated it is bypassable from one connection. The
   resource to bound is **concurrent bcrypt work**.
8. **A 30-second cache ticker is wrong three ways** — invented with no criterion
   asking for it and against the repo's precedent; thousands of round trips per
   day against a remote database, justified by a multi-replica shape this repo
   does not support (every process auto-connects every device, so two replicas
   fight over the same sessions); and constructed in a path that runs for **every
   subcommand**, so a non-REST subcommand would poll identity tables forever
   while holding a verifier keyed on an empty secret.
9. **A blank-username error is not a no-rows error**, so the login path would let
   it escape as a 500 while every other bad username answers 401 — a difference
   an attacker can measure.
10. **A `VARCHAR(255)` user-agent column plus byte truncation** splits a
    multi-byte rune and stores invalid UTF-8, which PostgreSQL rejects outright —
    turning a long non-ASCII user agent into a **failed login**.
11. **A bare test database has no busy timeout**, so a concurrency test can
    return zero successes — and a zero-success test **cannot tell a working gate
    from a broken one**.
12. **The `/auth` group has nowhere obvious to mount** that is both
    base-path-correct and public.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Handler or limiter first?** → **Limiter first** — verified in Fiber's source,
   not assumed, and the test must be built against the real registration order.
2. **How does refresh read its user?** → By a **named** user-by-id read, with the
   password hash omitted from its select list.
3. **How is the empty-password oracle closed?** → **Request validation at the DTO
   boundary, before any lookup**, so the short-circuit is never reached.
4. **What about ordinary client concurrency?** → A short grace window, so two
   parallel refreshes from one browser do not revoke the family.
5. **How is growth bounded?** → A second bounded, index-seekable delete —
   **no migration**.
6. **What bounds bcrypt cost?** → A process-wide semaphore. A **second** global
   attempts-per-window ceiling was declined as redundant: the semaphore already
   bounds the resource, and a second counter adds a shared lock on the login path.
7. **Is the cache ticker kept?** → **Removed entirely.**
8. **Is the start-up secret check fatal?** → It becomes a **503** rather than a
   hard abort — flagged explicitly for the owner.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The central middleware-ordering fact was **verified in Fiber's source**, after
  a confident claim to the opposite.
