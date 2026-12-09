---
ticket: z8pmx9md70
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
  clickup: "https://app.clickup.com/t/z8pmx9md70"
  github: ""
---

# Comprehension — z8pmx9md70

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
| 1 | Why does reloading the page **not** rescue an expired session today? (`spec.md > Business goal`) | (a) Because the access cookie is a session cookie and is gone after a reload; (b) Because boot sees an expired access cookie, **drops it, keeps the refresh token and gives up** — with a comment saying recovery belongs to this ticket; (c) Because the route guard runs before the store rehydrates; (d) Because the socket reconnects first and its 401 tears the session down | | |
| 2 | One panel finding changed the **specification**, not the code. What was it? (`plan.md`) | (a) The fifteen-minute ceiling was wrong and had to be re-read from the reference; (b) Reading the refresh token from the cookie **at the moment of use** narrows the reuse-detection window but **opens a principal-substitution one** — a narrower window on one attack in exchange for a new one on another is not a mitigation; (c) The socket could carry the token in a header, removing the reopen; (d) A 401 should cause two refreshes, not one, to survive a rotation race | | |
| 3 | Why must **both** halves of the pair be replaced together? (`spec.md`) | (a) Because the store validates them as a single shape; (b) Because the server revokes the old refresh token on every successful call — so a partial replacement leaves the next refresh presenting a revoked token, which triggers **reuse detection and revokes the whole family**; (c) Because the cookie lifetimes are derived from each other; (d) Because the socket handshake reads both | | |
| 4 | Why must the socket be reopened after a rotation? (`spec.md`) | (a) Because the reconciler cannot observe a token change without a reconnect; (b) Because **the principal is frozen at the handshake**, so a rotated token never reaches a socket that is already open; (c) Because the server closes it on rotation anyway and the client must not race; (d) Because the query cache is emptied and the socket would replay stale events | | |
| 5 | What does each of the three pieces know? (`plan.md > Approach`) | (a) All three read the store directly, which is what keeps them consistent; (b) The rotation knows the tokens; the schedule knows only **when** the access token dies; the reactive path knows only that **a request got a 401** — and the boundaries are the whole design; (c) The schedule knows the tokens and the expiry; the reactive path knows the schedule; the rotation knows neither; (d) The HTTP client owns all three, so there is one place to reason about | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 made a diagnostic write a store action. What was the plan missing? (`implement.md`) | (a) It described the field but **not who writes it** — a module-level function would have had to call the setter from outside the store's own closure, while an action is the idiom every other write in that file uses; (b) It placed the field on the wrong store; (c) It made the field private, so the diagnostics view could not read it; (d) It wrote the field before the rotation completed, so it reported the previous value | | |
| 2 | Deviation 2 restructured boot into an explicit if/else. Why was that "a correction the plan could not have known to make"? (`implement.md`) | (a) Because the existing code fell **through** to a shared write for the live-token case, which stops working once a recovery branch exists — and the plan showed only the recovery branch; (b) Because the boot order changed when the socket became a store subscriber; (c) Because the previous ticket's comment described a different structure than the code; (d) Because the live-token case was dead code until this ticket added a caller | | |

- Score: **not taken.**
