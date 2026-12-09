---
ticket: z8pmx9md6y
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/7
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6y"
  github: ""
---

# Comprehension — z8pmx9md6y

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) from the artifact under review; recorded only at 100%
> (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Why is "one single source of truth" the requirement rather than a preference? (`spec.md > Business goal`) | (a) Because zustand forbids two stores holding the same key; (b) Because three later tickets each have a different reason to reach for the session — and if more than one module can answer "what is the current session?", **they will disagree, and the disagreement will be an auth bug**; (c) Because cookies cannot be written from two modules without racing; (d) Because the bearer interceptor reads synchronously and a second store would be stale | | |
| 2 | Why is the cookie module split into a pure builder and a thin I/O layer? (`plan.md > Approach`) | (a) To keep the file under the repository's size rule; (b) Because the test environment is **Node, with no `document` and no `location`** — so a module that reads the page's scheme inline is untestable, and the split is what makes the attribute requirement **executable**; (c) Because the I/O layer must be mocked in every consumer's test; (d) Because the pure builder is reused by the WebSocket client | | |
| 3 | Where is `expires_in` converted, and how often? (`spec.md > REQ-3`) | (a) At each read, so clock drift is corrected continuously; (b) **Once, inside the store, at the moment the pair is stored** — it describes the access token alone; (c) In the API client, before the store ever sees it; (d) Twice — once for the cookie lifetime and once for the in-memory expiry | | |
| 4 | What lifetime does each cookie get? (`spec.md > REQ-6`) | (a) Both get the refresh token's lifetime, so a reload never loses the session; (b) Both are session cookies, cleared when the browser closes; (c) **Each gets its own token's** — the access cookie the access token's, the refresh cookie the refresh token's; (d) Both get the access token's lifetime, and the refresh cookie is re-set on every refresh | | |
| 5 | Is the cookie choice presented as an XSS defence? (`spec.md`) | (a) Yes — cookies are inaccessible to script when marked `HttpOnly`, which the adapter sets; (b) **No** — it is deliberate and explicitly **not** a claim of XSS safety, with the reasoning and limits recorded in *Known limits*; (c) Partially — it is presented as raising the cost of an attack without preventing it, with a benchmark; (d) The spec does not address it | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | A test file was added that the plan did not list. What gap did it close? (`implement.md`) | (a) The plan committed to **mutation-testing** the same-origin bearer guard, and there was **nothing to go red** — the two panel-driven fixes had no executed coverage at all, only a source-scan rule; it exercises the real interceptor chain through a stub adapter and, as a side effect, proves the documented import cycle resolves at runtime; (b) It replaced a deleted test so the suite count did not drop; (c) It covered the cookie attribute string, which the pure/IO split had made unreachable; (d) It asserted the store's field list against the reference document | | |
| 2 | The source policy shipped with more rules than the plan enumerated. Name the one that guards the guard. (`implement.md`) | (a) A rule asserting the store contains no direct cookie access; (b) A **self-check that the guard is actually reading source** — a glob that silently matched nothing would make every other rule **vacuously pass**; (c) A rule pinning the number of exported symbols per module; (d) A rule forbidding `localStorage` anywhere in the source | | |

- Score: **not taken.**
