---
ticket: z8pmx9md6y
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6y"
  github: ""
---

# Research — 2 · The single-source-of-truth auth session store

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/stores/` | Where the single session owner belongs. Every read of a token must go through it and every write through an action on it. |
| `src/lib/http.ts` | The shared client that must attach the bearer — and must **not** attach it cross-origin, nor to the auth endpoints themselves. |
| `src/lib/` (cookie access) | There is to be exactly **one** door to `document.cookie` in the source. |
| `src/api/` | One module per API area is the repository's layering, so the typed auth client belongs there. |
| the test environment | **Node, with no `document` and no `location`** — which is what forces the cookie builder to be split into a pure attribute builder plus a thin I/O layer, or its test cannot execute. |
| the import graph | `stores/auth → api/auth → lib/http → stores/auth` is a real cycle and needs runtime proof that it resolves, not an assertion that it should. |
| the source-policy suite | The repository's idiom for asserting properties no renderer can reach. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **two new modules** — the cookie adapter and the session store.
- **one new API module** — the typed principal read, with a runtime shape check.
- **four existing files** gaining a few lines each.

## Risks & unknowns  <!-- RS-4 -->

1. **A second answer to "what is the current session?" is an auth bug**, and
   three later tickets each have a reason to ask.
2. **Converting the expiry more than once, or outside the store, produces two
   answers to when the session ends.**
3. **The Node test environment has no `document` and no `location`**, so a cookie
   module that reads the page's scheme inline cannot be tested at all.
4. **A bearer attached cross-origin leaks the token**; a bearer attached to the
   auth endpoints themselves breaks the refresh exchange. Both are guard
   conditions with no natural test unless the interceptor chain is exercised.
5. **A source-scan rule with a glob that silently matches nothing makes every
   other rule vacuously pass** — the guard needs a guard.
6. **A promised mutation test with nothing to go red is not a test.** A guard the
   plan commits to mutating must exist and must be executed.
7. **The documented import cycle needs runtime proof**, not a comment.
8. **Cookies are not an XSS defence**, and saying so is part of the deliverable —
   an unqualified claim here would be a security statement that is worse than
   none.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **How is the cookie module testable?** → **Split in two**: a **pure**
   attribute-string builder that takes the secure flag as an argument, and a thin
   I/O layer that reads the page's own scheme. The split is exactly what makes
   the attribute test executable under Node.
2. **Where does the expiry conversion happen?** → **Once, in the store**, at the
   moment the pair is stored.
3. **What proves the interceptor guards work?** → A test exercising the **real**
   interceptor chain through a stub adapter — which, as a side effect, is the
   runtime proof that the documented import cycle resolves.
4. **How many source-policy rules?** → More than first enumerated, including a
   **self-check that the guard is actually reading source**.
5. **Is the cookie choice defended as XSS-safe?** → **No.** It is deliberate, and
   its limits are written down.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The testability constraint (no `document`, no `location`) is not incidental
  here — it **dictates the module boundary**.
