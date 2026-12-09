---
ticket: z8pmx9md6z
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
  clickup: "https://app.clickup.com/t/z8pmx9md6z"
  github: ""
---

# Comprehension — z8pmx9md6z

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
| 1 | What was the decisive panel finding? (`plan.md`) | (a) The login form still rendered a server-address field; (b) Revision 1 tore a session down **the same way** whether the user asked for it or the server refused a token — and the two are not the same event; (c) The guard rendered before the store rehydrated, so a reload always redirected to login; (d) The refresh token was sent on the login request | | |
| 2 | What is the plan's organising decision, and why does it matter for that finding? (`plan.md > Approach`) | (a) That the guard owns the teardown, so there is one call site; (b) That **ending a session is a state change, not a procedure** — a logout button, an expired token and a refused token are **triggers**, and the teardown is one outcome everything else reacts to; if it were a procedure, distinguishing two causes would mean two procedures; (c) That the socket is closed first, so no event can repopulate the cache; (d) That the store is the only module allowed to route | | |
| 3 | How is the WebSocket closed on sign-out? (`plan.md > Approach`) | (a) The store action calls `close()` directly; (b) The route guard unmounts the provider that owns it; (c) **It is not closed procedurally** — the reconciler already syncs from store subscriptions, so the auth store simply becomes one of its inputs; (d) An edge-triggered effect at the app root closes it alongside the query cache | | |
| 4 | Why must the query cache be **cancelled** before it is emptied? (`plan.md`) | (a) Because emptying it first would drop the cancellation tokens; (b) Because an in-flight request would otherwise **repopulate it after the session is gone**; (c) Because the cache is persisted and an empty write must be flushed; (d) Because cancellation triggers the socket reconciler, which must run first | | |
| 5 | What does the login request carry, and what must it **not**? (`spec.md > REQ-2, REQ-5`) | (a) The two credentials and the device id; it must not carry a bearer; (b) The two credentials and **nothing else** — and it carries **no bearer**, so a stale token cannot participate in its own replacement; (c) The two credentials and the refused destination, so the server can validate it; (d) The two credentials plus the client's origin, for the audit line | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 hardened the sign-out. What did writing the test expose? (`implement.md`) | (a) That the teardown ran twice when the server also returned 401; (b) That a sign-out call which throws **before returning a promise** — or returns a non-promise — would propagate out and **skip the teardown entirely**, which is the one thing the criteria forbid; the fix is wrapped and covered by a test that mutates the call to throw synchronously; (c) That the cookies were cleared before the server call, so a network failure lost the revocation; (d) That the store action was async, so the guard re-rendered before the cookies were gone | | |
| 2 | Deviation 2 added a principal read that the plan did not call for. What would have happened without it? (`implement.md`) | (a) The permissions layer in a later ticket would have had nothing to read; (b) A deployment whose token pair omits the principal — which the reference marks **optional** — would leave the user in a loop: signed in, then refused by the guard, because the store only marks a session authenticated when a principal is present; (c) The refused destination would be lost on the first navigation; (d) The bearer interceptor would attach an empty token | | |

- Score: **not taken.**
