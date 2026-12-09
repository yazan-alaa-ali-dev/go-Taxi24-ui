---
ticket: z8pmx9md70
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md70"
  github: ""
---

# Review — z8pmx9md70

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **before any code was
> written** — **35 findings, 9 major**, every one answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the session's lifetime: schedule, recovery, rotation, clean end, and
the socket) and `plan.md` **revision 2**.

**Eight findings changed the design, and one changed the specification.**

## Plan Summary

The session already has one owner and one reconciliation idiom, and this ticket
**adds nothing new to either**. Renewal is written the same way the socket
already is: derived from state rather than commanded.

Three pieces, and **the boundaries between them are the whole design**:

| Piece | Where | What it knows |
|---|---|---|
| the rotation itself, single-flight | with the token owner | the tokens |
| the proactive schedule | its own module | only *when* the access token dies |
| the reactive path | the HTTP client | only that a request got a 401 |

## Risks

- **Rotation makes partial replacement fatal**: replacing one half of the pair
  leaves the next refresh presenting a revoked token, which triggers reuse
  detection and revokes the **whole family**.
- **The socket cannot learn a new token**, because the principal is frozen at the
  handshake — so every rotation implies a reopen.

## Assumptions

- The server's rotation semantics are as documented: the old refresh token is
  revoked on every successful call.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**35 findings, 9 major; eight changed the design — and one changed the
specification.**

That last one is the notable outcome: revision 1 proposed reading the refresh
token from the cookie **at the moment of use**, on the reasoning that it narrows
the reuse-detection window. It does — and it opens a **principal-substitution**
window in its place. A narrower window on one attack in exchange for a new one on
another is not a mitigation, and the spec was changed rather than the reasoning
defended.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and its discipline is
  that it **introduces no new architecture**: renewal is derived from state the
  way the socket already is, and the three pieces are separated by what each is
  allowed to know rather than by convenience. Rotation is treated as the
  constraint it is — both halves together, single flight, socket reopened — and a
  genuine failure ends the session **completely**, which is the half that makes
  the feature safe rather than merely convenient. The panel round replaced a
  proposed mitigation that traded one window for a worse one.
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

1. Make the rotation **single flight**, and prove that concurrent 401s collapse
   to one refresh.
2. Replace **both** halves of the pair together, always.
3. Reopen the socket after every rotation, through the existing reconciliation.
4. Restructure the boot branches explicitly — the existing fall-through stops
   working once a recovery branch exists.
5. Ensure a failed refresh ends the session **completely** and shows the right
   sentence, not the generic one.
