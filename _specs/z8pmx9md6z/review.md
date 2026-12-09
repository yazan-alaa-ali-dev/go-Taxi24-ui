---
ticket: z8pmx9md6z
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6z"
  github: ""
---

# Review — z8pmx9md6z

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **36 findings, 9 major**, every one answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (sign-in, sign-out and routing) and `plan.md` **revision 2**.

**Seven findings changed the design; the decisive one is that revision 1 tore a
session down the same way whether the user asked for it or the server refused a
token — and the two are not the same event.**

## Plan Summary

The session already has an owner. What is missing is a way to **create** one, a
way to **end** one, and a rule that refuses the application without one.

The organising decision is that **ending a session is a state change, not a
procedure**. A logout button, an expired token, and a server that refuses a token
it used to accept are **triggers**; the teardown is **one outcome** that
everything else *reacts* to:

| Consequence | How it happens |
|---|---|
| cookies + store cleared | inside the store action |
| query cache cancelled, then emptied | an edge-triggered effect at the app root |
| WebSocket closed | the reconciler already syncs from store subscriptions; the auth store becomes one of its inputs |
| routed to the login screen | the guard re-renders because the status changed |

That shape is what makes the decisive finding fixable at all: if the teardown
were a procedure, distinguishing two causes would mean two procedures.

## Risks

- **The principal is optional on the token pair**, so a deployment that omits it
  would trap the user in a sign-in loop without a fallback.
- **A teardown that can be skipped by a synchronous throw** violates the one
  guarantee the sign-out criteria make.

## Assumptions

- The socket reconciler's subscription model is reliable enough to carry the
  teardown without an explicit close call.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**36 findings, 9 major; seven changed the design.**

**The decisive one:** revision 1 tore a session down identically whether the user
asked for it or the server refused a token. They share an **outcome**; they do
not share a **cause**, and conflating them loses the ability to tell the user
which happened. The fix is not a second teardown but the recognition that the
teardown is a **state change** with several triggers — which is the shape the
whole plan is now built on.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is the first in the
  chain that produces a working end-to-end result. Its organising decision —
  ending a session is a state change, not a procedure — is what makes the
  teardown complete by construction: every consequence follows from the status
  rather than from remembering to call something. The obsolete connect page is
  removed rather than left validating against an endpoint that no longer exists.
  The panel round caught a conflation of two different events behind one
  identical outcome.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-12 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Make the teardown unskippable — a sign-out call that throws **synchronously**,
   or returns a non-promise, must not bypass it.
2. Fall back to a principal read when the token pair omits one, or a deployment
   that does so traps its users in a sign-in loop.
3. Cancel the query cache **before** emptying it.
4. Keep the login request bearer-free.
5. Remove the obsolete connect page rather than leaving it to validate against a
   removed endpoint.
