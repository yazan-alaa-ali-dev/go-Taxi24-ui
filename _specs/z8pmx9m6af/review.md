---
ticket: z8pmx9m6af
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6af"
  github: ""
---

# Review — z8pmx9m6af

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source**, before any code was written — **47 findings**, every one answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (10 functional and 6 non-functional requirements, 5 constraints) and
`plan.md` **revision 2**.

**Three findings were reached independently by two lenses each, and two of them
would have shipped a feature that passes its own test while doing nothing.**

## Plan Summary

A **leaf** token package, a **usecase** service that orchestrates over the
repository, a thin REST handler, one middleware line, and one sweeper worker.

The layering is ticket 22's rule and this ticket must not break it: the leaf
imports nothing from this repository, because ticket 24 wires a permission
constant into every handler package and a leaf cannot be one half of an import
cycle. The upstream plan placed the service in the leaf; that would have
reintroduced exactly the placement ticket 22 rejected.

**Enforcement is deliberately deferred.** The middleware identifies; it never
denies. Basic auth remains the only enforcer at **every commit** of this ticket.

## Risks

- **The start-up secret check becomes a 503 rather than a hard abort**, so a
  misconfigured deployment degrades rather than failing to boot — flagged
  explicitly for the owner as a deviation rather than folded in silently.
- **A message-string match** stands in for a missing sentinel on one error path,
  confined to one function with the reasoning written on it.
- **Growth of the refresh table** is bounded by a second sweep rather than by a
  schema change, because this ticket adds no migration.

## Assumptions

- This repository does not support a multi-replica deployment — every process
  auto-connects every device, so two replicas fight over the same sessions. That
  assumption is what invalidates the polling-cache design.
- Ticket 22's refresh-token schema and rotation invariant are correct as shipped.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

### Three defects found independently by two lenses each

**(1) The rate limiter would never have run.** Verified in Fiber's own source:
`Add` builds the chain so the **first** argument runs first, and a login handler
that returns a response never calls `Next()`. Two criteria would have shipped as
**dead code** — and the planned test, built on the same wrong assumption, would
have **certified the defect**. The clearest case in this ticket of a green test
proving nothing.

**(2) The refresh path had no way to read its user.** The only user read is by
username; the refresh row carries a user id. An implementer would have invented
an eighth repository method mid-implementation — a scope violation — or re-run
the three-query snapshot read **per refresh**. Fixed by naming the read
explicitly, and omitting the password hash from its select list.

**(3) The 30-second cache ticker — rejected by all three lenses for three
different reasons.** Senior: invented, no criterion asks for it, against the
repo's precedent on tunable intervals. Performance: thousands of round trips per
day against a remote database, justified by a multi-replica shape this repo does
not support. Security: constructed in a path that runs for **every subcommand**,
so a non-REST subcommand would poll identity tables forever while holding a
verifier keyed on an empty secret. **Removed entirely.**

### The best single finding in the review

**The empty-password enumeration oracle.** Verification short-circuits to false
*without* bcrypt when the password is empty — so the cheapest possible probe
returns in microseconds for a real user and ~300 ms for an unknown one, defeating
the indistinguishability requirement completely. Ticket 22 shipped a dummy
verification **precisely** to close this oracle, and revision 1 would have left a
door straight past it. Fixed with request validation **at the DTO boundary,
before any lookup**.

### Other adopted changes

- **Login never checked `status`** — a disabled user could obtain a live token
  pair and a persisted refresh family.
- **Family revocation fired on ordinary client concurrency** — two parallel XHRs
  from one browser would have logged the user out everywhere. Closed with a short
  grace window.
- **Unbounded refresh-token growth** — thousands of rows per active session an
  expiry-only sweep never touched. Closed with a second bounded, index-seekable
  delete and **no migration**.
- **The bcrypt semaphore** — a per-IP limit cannot bound CPU when "distinct IP"
  is free, and with a forwarded-host header unvalidated it is bypassable from one
  connection.
- **The group placement** — the `/auth` group had nowhere to mount that was both
  base-path-correct and public.

### Declined, with reasons

- **A version-probe cache design.** Declined as **moot** — it optimises the
  ticker, and the ticker is gone. Re-proposing it would reintroduce the polling
  all three lenses objected to, at a lower price.
- **Distinct internal reason codes for logout-retry vs theft.** Partially
  adopted: the grace window fixes the behaviour that mattered. The codes are
  ticket-26 surface, and adding an unread field now is exactly the "a later
  ticket will call this" surface another lens warned against.
- **A global attempts-per-window ceiling on top of the semaphore.** Redundant —
  the semaphore already bounds the resource, and a second counter would add a
  shared lock on the login path.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and keeps the one
  property that makes this series safe to land incrementally — **at no commit is
  neither mechanism guarding the routes**. The layering rule ticket 22
  established is preserved rather than quietly relaxed. The panel round found two
  features that would have passed their own tests while doing nothing, a timing
  oracle that walked past a countermeasure shipped for it one ticket earlier, and
  a polling design wrong on three independent grounds.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-01 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Build the limiter test against the **real** registration order, not a
   hand-built app that reproduces the assumption under test.
2. Validate the credential shape at the DTO boundary **before any lookup**, so
   the bcrypt short-circuit is unreachable.
3. Assert the failed-login indistinguishability in **body, code and elapsed
   time**, including the blank-username path.
4. Give the concurrency test a busy-timeout-equivalent, or it can return zero
   successes — and a zero-success test cannot tell a working gate from a broken
   one.
5. Truncate the user-agent **by rune**, not by byte.
6. Confirm no existing route lost its guard, and that basic auth is untouched.
