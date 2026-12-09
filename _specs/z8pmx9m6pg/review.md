---
ticket: z8pmx9m6pg
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6pg"
  github: ""
---

# Review — z8pmx9m6pg

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source**, before any code was written — every finding answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the account switch, the deployment gateway, the stage's position and
its firing condition) and `plan.md` **revision 2**.

**Revision 1 would not have compiled — it specified an import cycle — and it
carried a duplicate-delivery hole on the sibling attempt. Both are corrected.**

## Plan Summary

One boolean column on the account, one deployment-level gateway, and one **stage**
function that each send path calls at exactly one terminal point: three
structural pre-send points on the operator path, and one terminal exit on the
agent path after both attempts.

The stage is **last, never first**, and **armable per tenant** — an account that
has not asked for it behaves bit-identically to today.

## Risks

- **The firing condition is the whole safety property.** A stage that fires on
  any failure turns a rescue into a duplicate delivery.
- **The gateway credential** is the one secret this feature introduces, and it
  must stay out of the database, responses and logs.

## Assumptions

- The recipient's dialable number is derivable on both call sites without a new
  read.
- Ticket 19's outcome allowlist is the correct authority for "nothing was sent".

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**Two findings were disqualifying for revision 1:**

1. **It specified an import cycle.** The stage was placed in a new package on the
   reasoning that `infrastructure/whatsapp` cannot import `usecase`, so the stage
   "must live below both". That reasoning is **wrong**: the send usecase already
   imports `infrastructure/whatsapp`, so that package **is** the one both callers
   can reach and there is nothing to be below. The plan's own structural argument
   was false, and the code would not have built.
2. **A duplicate-delivery hole on the sibling attempt.** The stage could fire
   after a failure that does not prove nothing was sent — reintroducing, one
   layer down, exactly the hazard ticket 19 closed with an allowlist.

A further finding shaped the logging: a per-message line on **every** deployment
is a cost this feature must not impose on accounts that never enabled it.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is deliberately the
  smallest shape that can work — one column, one gateway, one stage, two call
  sites. Its two safety properties are inherited rather than reinvented: the
  firing condition reuses ticket 19's "proves nothing was sent" allowlist, and
  the per-tenant switch defaults off so an unconfigured deployment is
  bit-identical to today. The panel round caught a structure that would not have
  compiled — with a stated rationale that was itself false — and a
  duplicate-delivery hole one layer below the one already closed.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-08 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Verify the import direction in the source before placing a new package —
   revision 1's rationale was false and the build would have failed.
2. Fire the stage only on an outcome that **proves nothing reached WhatsApp**,
   reusing the established allowlist.
3. Emit **no** per-message line for a deployment with no gateway configured; let
   the reason travel in the returned outcome.
4. Guard against the package logger being unset on the path a caller can drive
   independently.
5. Keep the gateway credential out of the database, every response and every log
   line.
