---
ticket: z8pmx9md6x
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
  clickup: "https://app.clickup.com/t/z8pmx9md6x"
  github: ""
---

# Comprehension — z8pmx9md6x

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
| 1 | The plan says the UI has "exactly one thing wrong with it" for this ticket. What is it, and what is the fix? (`plan.md > Approach`) | (a) The HTTP client is constructed per request; the fix is a shared instance; (b) The backend address is a **value** — carried in a store, persisted, joined onto every path — and the fix makes it a **constant that is not an address**: a relative prefix that only means something to the origin already serving the page; (c) The WebSocket URL is absolute; the fix derives it from the HTTP base; (d) The store is persisted to `localStorage`; the fix moves it to cookies | | |
| 2 | Name two things that "delete themselves" once the prefix is a relative constant. (`plan.md > Approach`) | (a) The bearer interceptor and the refresh scheduler; (b) The connect **form** (nothing to submit) and the `unconfigured` status (nothing to describe) — and with them the persisted store; (c) The health probe and the media re-rooting; (d) The dev proxy and the Vite alias | | |
| 3 | Why must absolute URLs the server returns be re-rooted? (`spec.md > REQ-5`) | (a) Because they use `http:` and the page may be `https:`; (b) Because the server builds them from its **own `Host` header**, so they are **wrong behind a proxy**; (c) Because they carry a query signature that expires; (d) Because the prefix is stripped by the proxy before the client sees them | | |
| 4 | Why is the health check requested at the server **root**? (`spec.md > REQ-6`) | (a) Because it must work before the prefix module loads; (b) Because it is registered **outside** the configured base path, so under the prefix it would 404 on every deployment that sets one; (c) Because it is the only unauthenticated endpoint; (d) Because the proxy rewrites the prefix and would mask a backend outage | | |
| 5 | A lens changed the spec rather than the code. What did it show? (`plan.md`) | (a) That the prefix must be configurable, so a *Configuration* section was added; (b) That the ticket's central security property was **overstated** — so a *Known limits* section now bounds what the prefix does and does not buy; (c) That the WebSocket scheme mapping was incomplete, so a table was added; (d) That the `unconfigured` status was load-bearing for the dev environment | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Two test files were added beyond the plan's list. Why those two? (`implement.md`) | (a) They cover the two pieces of logic the panel rated **major** — the health acceptance rule and the WebSocket give-up ceiling — both new behaviour, **invisible to the existing suite**, and both mutation-tested; the alternative was shipping the riskiest logic in the change with no test that can fail; (b) They replace two deleted test files so the count does not drop; (c) They were needed to reach the coverage threshold the profile enforces; (d) They test the connect page's removal, which no other test observes | | |
| 2 | The copyable-URL builder kept an optional origin against the senior lens's preference. Why is that not "injecting the origin twice"? (`implement.md`) | (a) Because the origin is injected **once** — the builder defaults to the page's own — and the optional parameter is unset by the caller, existing only so the test can run in the Node environment, which the lens's preferred shape would have made impossible; (b) Because the second injection is in a test file and does not ship; (c) Because the dialog overrides it per invocation, which is the documented behaviour; (d) Because the prefix already carries an origin, so the parameter is redundant either way | | |

- Score: **not taken.**
