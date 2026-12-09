---
ticket: z8pmx9md6x
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6x"
  github: ""
---

# Review — z8pmx9md6x

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **32 findings**, every one answered in `plan.md > Panel response`.
> It does not claim a staged gate ran, and the comprehension check was not taken
> (see `comprehension.md`).

## Review Scope

`spec.md` (11+ functional requirements and the acceptance criteria) and
`plan.md` **revision 2**.

**Four findings changed the design, one corrected a claim that would have shipped
a broken dev environment, three are declined with reasons — and the spec gained a
*Known limits* section because a lens showed its central property was
overstated.**

## Plan Summary

The UI has exactly one thing wrong with it for this ticket: the backend address
is a **value** — carried in a store, persisted, and joined onto every path. The
fix is to make it a **constant that is not an address**: a relative path prefix
that only means something to the origin already serving the page.

That single move collapses a surprising amount of surface. If the prefix is a
constant, the HTTP client no longer needs the store. If it is relative, the
WebSocket URL has to come from `window.location` — the only place left that knows
an origin. And if nothing is configurable, the connect **form** has nothing to
submit, the `unconfigured` status has nothing to describe, and the persisted
store has nothing worth persisting.

So the work is: one constant, a handful of call sites re-pointed at it, and the
removal of everything that existed only to feed it.

## Risks

- **The central property is narrower than first stated** — the prefix hides the
  address from the bundle; it does not make the API unreachable to anyone who can
  already reach the origin. Recorded in *Known limits* rather than left standing.
- **The dev environment is the one place a wrong claim ships silently**, and a
  first-draft claim about the dev proxy was exactly that.

## Assumptions

- The deployment always serves the bundle from an origin that also proxies the
  API — which is what makes a relative prefix sufficient.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

The most valuable outcome of this round is **not** a code change: a lens showed
that the ticket's central security property was **overstated**, and the response
was to bound the claim in the spec rather than defend it. A *Known limits*
section now says what the prefix does and does not buy.

The correction that would otherwise have shipped a defect was about the **dev
proxy** — the one component whose breakage is invisible until someone runs the
dev server.

**Three declined**, each with a reason recorded in the plan.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement, and its organising
  insight — turn an address into a prefix and the rest deletes itself — makes
  this a net **removal** rather than an addition, which is the smallest shape
  the outcome can take. The two genuinely new behaviours (the health-probe
  acceptance rule and the WebSocket give-up ceiling) are identified as the risky
  parts rather than assumed safe. The panel round bounded an overstated security
  claim and caught a dev-environment breakage that no test would have surfaced.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-11 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Test the two pieces of genuinely new logic — the health acceptance rule and
   the WebSocket give-up ceiling — and **mutation-test** them; they are invisible
   to the existing suite.
2. Re-root every absolute URL the server returns; it builds them from its own
   host header.
3. Keep the health probe at the server **root**, outside the prefix.
4. Verify `npm run dev` works with **no** operator input before publishing.
5. Inject the origin for the copyable-URL builder **once**, with the test-only
   override kept optional and unset by the caller.
