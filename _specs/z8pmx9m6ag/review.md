---
ticket: z8pmx9m6ag
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ag"
  github: ""
---

# Review — z8pmx9m6ag

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **38 findings**, every one answered in `plan.md > Panel response`.
> It does not claim a staged gate ran, and the comprehension check was not taken
> (see `comprehension.md`).

## Review Scope

`spec.md` (10 functional and 5 non-functional requirements, 5 constraints, 13
acceptance criteria as amended) and `plan.md` **revision 2**.

**Three majors were reached independently by all three lenses; the worst of them
would have shipped an unauthenticated device-enumeration oracle while every
planned test passed.**

## Plan Summary

Mechanical and explicit. The permission is a compile-time constant written
literally beside the handler, so there is no second source of truth and no path
matching at runtime. A **boot-time assertion** is the safety net that makes
forgetting impossible — a route that is neither publicly allowlisted nor guarded
stops the server from starting.

Basic auth is **deleted** in the same change — middleware, config field, CLI
flag, environment binding and documentation — so no deployment ever runs two
half-enforcing schemes.

## Risks

- **No configuration-level rollback exists.** Rollback is redeploying the
  previous binary (C-2). Accepted as the cost of the owner's no-transition-mode
  decision.
- **Two acceptance criteria were amended and one added** during the work, each
  flagged rather than absorbed: the permission-coverage count, the OpenAPI
  contract, and the fatal missing-secret check.
- **The logout endpoint moves to the public allowlist**, flagged for the owner to
  overrule.

## Assumptions

- The in-memory principal from ticket 23 is authoritative, so the guard costs no
  query.
- Route registration order and group structure can be preserved while inserting a
  guard as the first handler on each line.

## Open Questions

- None blocking. One is explicitly handed to the owner: whether logout belongs in
  the public allowlist.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

### Finding A — the reference document's route shape enforces nothing

The reference document prescribes the guard as a **trailing** handler. Fiber
v3.4.0 runs handlers **first-argument-first**, and a probe against the vendored
module confirms it: with the guard trailing, the request order is `[HANDLER]` —
**the guard never runs.**

Written as specified, this ticket would have attached a guard to ~104 routes,
**passed the boot-coverage assertion** (the handler *is* in the chain), and
enforced **nothing**.

**And this is not a new discovery — it is repo precedent the document
contradicts.** Ticket 23 already states the rule verbatim in the source: a
trailing limiter *"is registered and never executed: a rate limit that exists in
the source, passes review, and does nothing."* The plan follows the repository,
not the document.

### The top finding — the device middleware shadows ~75 guards

Reached **independently by all three lenses** and confirmed by probe. The
device middleware is mounted as a `use` route matched **before** every
device-scoped route, and it terminates with 400/404/503 **without calling
`Next()`** — so an **anonymous** caller never reaches those routes' guards.

Reproduced before fixing: a send route answered `400` with the trace showing only
the device middleware, while a route registered before the group correctly
reached its guard.

Two consequences: those routes answered 400 where 401 is required, and **the
404-vs-other split let an unauthenticated caller enumerate devices**. The fix is
that the device middleware **defers** — with no principal on the context it calls
`Next()` and lets the guard answer.

### The other findings that changed the design

| Ref | Finding | Decision |
|---|---|---|
| B | Closure code pointers are not stable, so coverage cannot identify a guard by comparing them | Each guard constructor **registers its own closure's code pointer** |
| C | The coverage check cannot live in the leaf package — it must read the middleware registries, which import the leaf | It lives in the middleware package; a deliberate deviation from the ticket's stated location |
| E | The filtered route walk **hides terminal `use` mounts** | Walk the full set and classify `use` routes too |
| F | The positive half of the allowlist matrix is unprovable in the planned shape | **Negative-only** matrix, app built once per package |
| G | A missing JWT secret would boot into a state where every route 401s and health still answers OK — unusable and invisible to an orchestrator | Fatal in the REST server, as an earlier ticket's own comment anticipated |

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and its central safety
  property is structural rather than procedural — a forgotten route **cannot
  boot**. The panel round caught a route shape, prescribed by the reference
  document, that would have produced ~104 guards enforcing nothing while passing
  the very assertion meant to catch that; and an ordering hazard that left ~75
  routes reachable by an anonymous caller as a **device-enumeration oracle**.
  Both were confirmed by probe rather than by argument, and the first was already
  written down in this repository one ticket earlier — which is the strongest
  argument for following the code over the document.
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

1. Put the guard **first** on every route line, and prove it with a mutation —
   not by inspection.
2. Make the device middleware defer, and reproduce the enumeration oracle
   **before** fixing it so the fix is evidenced.
3. Walk the **full** route set in the coverage assertion, including `use` routes.
4. Amend the acceptance criteria that turn out to be wrong as stated (the
   permission count, the OpenAPI contract) rather than quietly satisfying them.
5. Flag the logout-allowlist decision in `spec.md` for the owner to overrule.
6. Fold superseded tests deliberately, with a comment recording where each went —
   there is now one way to be refused, not two.
