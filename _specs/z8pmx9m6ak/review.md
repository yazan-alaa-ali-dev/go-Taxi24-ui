---
ticket: z8pmx9m6ak
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-04
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ak"
  github: ""
---

# Review — z8pmx9m6ak

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source**, before any code was written — **30 findings, 11 major**, every one
> answered in `plan.md > Panel response`. It does not claim a staged gate ran,
> and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (11 functional requirements and the acceptance criteria) and `plan.md`
**revision 2**. **Two of revision 1's own claims were factually wrong and are
corrected in the plan.**

## Plan Summary

Every existing guard in the identity layer is **vertical** — it stops a caller
climbing the privilege ladder. This ticket adds the missing **horizontal** guard:
tenant isolation between two callers on the same rung.

A **global tier** above the seeded administrator carries the "cross every account
boundary" meaning; the existing permissions keep working as **route guards**, so
the two questions stay separate. The seeded administrator becomes account-scoped.
The account rule is written **once**, as a pure leaf function beside the device
rule, and both administration surfaces are bounded by it — with the user listing
bounded **in SQL**, minting an account raised to the global tier, and
cross-account refusals made **byte-identical** to "not found".

## Risks

- **The device rule's escape hatch moves tiers**, so every path already
  consulting it narrows at once — which is the intent, and also the widest blast
  radius in the ticket.
- **A deployment needs a deliberate route to its first global administrator** —
  no silent promotion.

## Assumptions

- Permission sets are the right ceiling for the *vertical* question, and the
  account is the right bound for the *horizontal* one; conflating them is what
  produced the hole.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**The finding that would have shipped a broken product:** revision 1 redefined
the admin permission set without noticing that the **MCP system principal is
built from it, with a blank account**. Every MCP tool call would have resolved
nothing. **All three lenses found it independently.**

**The finding that would have shipped a new hole while closing one:** revision
1's list bound passed a pointer to the caller's own account — so a
**blank-account** caller would query for the empty account and receive **every
accountless user**. That is the exact wildcard the non-empty conjunct exists to
forbid: a fix for cross-tenant disclosure that reintroduces cross-tenant
disclosure by another route.

Both are recorded as **corrections to revision 1's own claims**, not merely as
suggestions adopted.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and it separates the two
  questions that were previously conflated — "may you use this surface" stays on
  the existing permissions, and "may you leave your own account" moves to a new
  tier. The account rule is written once, beside the device rule it mirrors, so
  the codebase gains one concept rather than a second dialect of an existing one.
  The bound is applied in the query where the table grows, and the
  account-minting act is raised deliberately rather than left as an implicit
  consequence. The panel round caught a redefinition that would have silently
  broken the MCP surface and a list bound that would have leaked every
  accountless user — a fix reintroducing the flaw it was closing.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-04 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Check every consumer of the admin permission set before redefining it — the
   MCP system principal is built from it with a blank account.
2. Ensure a blank-account caller can never receive a wildcard result from a
   bounded list.
3. Keep the cross-account refusal **byte-identical** to "not found", and assert
   it as bytes.
4. Apply the bound **in the query** for the table that grows per user; a
   three-line usecase filter is the proportionate answer for the table with one
   row per tenant.
5. Keep the exempt set even when empty, in the established shape, so a future
   exemption is a reviewable edit rather than a quiet deletion of the assertion.
6. Give the first global administrator a deliberate path — no hand-written SQL,
   no silent promotion.
