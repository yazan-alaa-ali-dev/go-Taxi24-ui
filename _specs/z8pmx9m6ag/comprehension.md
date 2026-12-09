---
ticket: z8pmx9m6ag
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ag"
  github: ""
---

# Comprehension — z8pmx9m6ag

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
| 1 | Finding A says the reference document's route shape "enforces nothing". What makes it especially dangerous? (`plan.md > Finding A`) | (a) It attaches the guard to the group rather than the route, so new routes inherit nothing; (b) It would have attached a guard to ~104 routes, **passed the boot-coverage assertion** — because the handler *is* in the chain — and enforced nothing; (c) It registers the guard twice, so a denial is logged but not returned; (d) It relies on a path match at runtime, which fails for parameterised routes | | |
| 2 | Why does the plan follow the repository over the reference document? (`plan.md > Finding A`) | (a) Because the document describes Fiber v2 and the repo is on v3; (b) Because ticket 23's own source already states the rule **verbatim** — a trailing limiter *"is registered and never executed: a rate limit that exists in the source, passes review, and does nothing"* — so this is repo precedent the document contradicts; (c) Because the document is Arabic-language and the translation was ambiguous; (d) Because the document's example uses a permission constant that does not exist | | |
| 3 | All three lenses found the same top defect. What was reachable because of it? (`implement.md > The panel's top finding`) | (a) A privilege escalation: an under-privileged principal reached a guard that admitted it; (b) An **unauthenticated device-enumeration oracle** — the device middleware terminates without calling `Next()`, so ~75 routes answered 400 instead of 401 and the 404-vs-other split leaked which devices exist; (c) A denial-of-service: the middleware allocated a device context per anonymous request; (d) A cache-poisoning path through the principal snapshot | | |
| 4 | Why can the coverage assertion not live in `pkg/auth`? (`plan.md > Finding C`) | (a) Because `pkg/auth` has no access to the Fiber app object; (b) Because it must read the guard registries in the middleware package, which imports `pkg/auth` — the ticket's stated location is an **import cycle**, and `pkg/auth` is a documented leaf; (c) Because the assertion runs at boot and `pkg/auth` is initialised lazily; (d) Because the leaf may not import `config`, which the allowlist needs | | |
| 5 | What is the rollback for this ticket, and why is it unusual? (`spec.md > C-2`) | (a) Revert the migration, since the permission table is new; (b) Set `AUTH_MODE=basic`, which re-enables the old middleware; (c) **Redeploy the previous binary** — because basic auth is **deleted** rather than flagged off, no configuration-level rollback exists; the database needs none; (d) Re-seed the roles table with a permissive default role | | |
| 6 | How are "anonymous" and "under-privileged" answered, and what must a denial not reveal? (`spec.md > REQ-5, NFR-4`) | (a) 403 for both, with the reason in a header; (b) 401 for "who are you" and 403 for "I know you and you may not" — and a denial reveals nothing beyond the status code and a stable machine code; (c) 404 for both, so no route's existence is confirmed; (d) 401 for both, with the missing permission named in the body so a client can request it | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | D-5 keeps the global middleware identifying rather than denying, against an acceptance criterion's literal wording. What is the argument, and who accepted it? | (a) It is a global mount, so its route context is the mount itself and it cannot tell a public route from a guarded one — denying there would **401 the login endpoint** for any client holding a stale token; the criterion is satisfied by the guard's own 401 plus the guarantee that every non-public route carries one. **All three review lenses accepted it**; (b) It is deferred to ticket 25, which owns the denial path; (c) Denying there would double the 401s in the audit log; (d) The criterion was amended to remove the requirement | | |
| 2 | D-6 moved logout to the public allowlist. What breaks if it stays guarded? (`implement.md`) | (a) The rate limiter cannot attach to a guarded route; (b) A session whose 15-minute access token has expired **could not revoke its 30-day refresh token** — and the published contract has always declared the endpoint public, with its handler authenticating from the refresh token in the body; (c) The coverage assertion counts it twice, once as public and once as guarded; (d) Logout would require the `users.manage` permission, which no ordinary user holds | | |
| 3 | D-13 folded two superseded tests rather than updating them. Why is that not a loss of coverage? (`implement.md`) | (a) Because their subjects moved to the coverage assertion, which is stronger; (b) Because each was distinct only while there were **two ways to be refused** (no header → 401, no credential configured → 503); there is now one way and one answer, so keeping both would be the same assertion written twice — and a comment in each file records where they went; (c) Because both were skipped on this host anyway; (d) Because they asserted on basic auth, which no longer exists, so no behaviour is left to cover | | |

- Score: **not taken.**
