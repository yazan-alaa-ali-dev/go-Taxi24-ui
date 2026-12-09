---
ticket: z8pmx9m6ag
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ag"
  github: ""
---

# Research — 24 · Enforcement

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. Several findings below were established **by probe against the
> vendored module**, not by reading documentation — which is the point of the
> ticket's central decision.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `fiber/v3@v3.4.0` `app.Add` | Documents: *"The provided handlers are executed in order, starting with `handler` and then the variadic `handlers`."* A probe confirms it — with a guard trailing, the request order is `[HANDLER]` and **the guard never runs**. |
| `src/ui/rest/auth.go` (`:59-66`) | Ticket 23 already states this rule **verbatim**: a trailing limiter *"is registered and never executed: a rate limit that exists in the source, passes review, and does nothing."* This is repo precedent the reference document contradicts. |
| `gowa-auth-rbac-ar.html` §05 | Prescribes the trailing-guard route shape. Following it would have attached a guard to ~104 routes, passed a boot-coverage assertion (the handler *is* in the chain) and enforced **nothing**. |
| `src/cmd/rest.go` | The `Group("", DeviceMiddleware)` mount — a Fiber `use` route matched **before** roughly 75 device-scoped routes, terminating with 400/404/503 **without calling `Next()`**. |
| `src/ui/rest/middleware/device.go` | The middleware above; not in the original file list, and the panel's top finding puts it there. |
| `src/pkg/auth/` | A documented **leaf** that imports nothing from this repository (C-3) — so the coverage assertion cannot live there, because it must read the guard registries in the middleware package, which imports the leaf. |
| `src/ui/websocket` | `ui/websocket ← infrastructure/whatsapp ← ui/rest/middleware` is an **import cycle** — discovered at compile time, not guessed. |
| `src/cmd/helpers.go` (`:170-174`) | Already names **this ticket** as the one that makes a missing JWT secret fatal. |
| `docs/openapi.yaml` | Still declares basic auth as the **global** security scheme — left alone it would advertise a scheme that no longer exists. |
| existing auth/agent/retention tests | Several assert "refused because no credential is configured" (503), a state that ceases to exist. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | The basic-auth field, flag and binding to be **deleted**, not flagged off. |
| `docs/openapi.yaml`, `readme.md` | Documentation surfaces in scope (REQ-10). |
| Deployment runtime files | **Read only; never modified** (C-4, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **middleware** — the guard, the coverage assertion, the device middleware's
  deferral, and the WebSocket token path.
- **every route file** — one compile-time constant per route line.
- **`cmd`** — the boot assertion and the fatal secret check.
- **config + docs** — basic auth removed everywhere it is named.
- **Out of scope (C-5):** device-ownership scoping, field redaction and
  per-principal WebSocket fan-out (ticket 25); user administration (ticket 26).

## Risks & unknowns  <!-- RS-4 -->

1. **The reference document's route shape enforces nothing.** Written as
   specified, this ticket ships ~104 guarded-looking routes that enforce
   **nothing** — and the boot-coverage assertion would **pass**, because the
   handler is in the chain.
2. **`DeviceMiddleware` runs before every device-scoped guard.** Reached
   independently by all three lenses and confirmed by probe: it terminates
   without calling `Next()`, so an **anonymous** caller never reaches those
   routes' guards. Two consequences — they answer 400 where 401 is required, and
   the 404-vs-other split lets an unauthenticated caller **enumerate devices**.
3. **Closure code pointers are not stable**, so a coverage check cannot identify
   a guard by comparing them.
4. **The coverage check cannot live in the leaf package** — that is an import
   cycle.
5. **`GetRoutes(true)` hides terminal `use` mounts**, so a walk over it would
   classify an incomplete set.
6. **A missing JWT secret would otherwise boot into a state where every route
   401s and the health endpoint still answers OK** — unusable, and invisible to
   any orchestrator.
7. **The WebSocket upgrade check, mounted as a `use` route, answers 426 before
   the guard** — confirming `/ws` exists to an anonymous caller.
8. **A global identify-only middleware cannot tell a public route from a guarded
   one** (its route context is the mount itself), so denying there would 401 the
   login endpoint for any client holding a stale token.
9. **A logout endpoint behind a guard is unusable**: a session whose short access
   token expired could not revoke its long-lived refresh token.
10. **Not every permission has a route** — some guard response fields, and some
    have no endpoint until a later ticket — so a "every permission is mapped"
    assertion is wrong as stated.
11. **There is no configuration-level rollback** once basic auth is deleted.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the guard go on a route line?** → **First.** Follow the
   repository's own precedent, not the reference document.
2. **How does coverage identify a guard?** → Each guard constructor **registers
   its own closure's code pointer**, rather than the checker comparing pointers
   it cannot reproduce.
3. **Where does the coverage assertion live?** → In the middleware package — a
   deliberate deviation from the ticket's stated location, because that location
   is an import cycle.
4. **How does the device middleware stop shadowing the guards?** → It **defers**:
   with no principal on the context it calls `Next()` and lets the guard answer.
5. **Which route set is walked?** → The **full** set, classifying `use` routes
   too.
6. **How is the allowlist proven closed?** → A **negative-only** matrix with the
   app built once per package; the positive half is dropped as unprovable in that
   shape.
7. **Is a missing secret fatal?** → **Yes**, in the REST server — as an earlier
   ticket's comment already anticipated.
8. **Does logout stay guarded?** → **No** — moved to the public allowlist and
   rate-limited, because the published contract has always declared it public and
   its handler authenticates from the refresh token itself. Flagged for the owner
   to overrule.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The two facts that shaped the ticket — handler ordering and the device
  middleware's shadowing — were both established **by probe**, and both
  contradicted a written source.
