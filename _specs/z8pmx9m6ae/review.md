---
ticket: z8pmx9m6ae
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-31
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ae"
  github: ""
---

# Review — z8pmx9m6ae

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — every finding answered in `plan.md > Panel response`. This file
> consolidates that event into the review-gate shape. It does not claim a staged
> gate ran, and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (9 functional and 6 non-functional requirements, 4+ constraints) and
`plan.md` **revision 2**.

**Six findings changed the design, four were declined with reasons, three claims
of revision 1 were corrected, and one finding is not about this ticket at all and
was escalated to the owner.**

## Plan Summary

Bottom-up, schema and storage only, **no HTTP surface**. Three decisions carry
it:

1. **The catalogue is code, the roles are data.** Permissions are compile-time
   facts — each is wired to a route in ticket 24 — so they live in Go and are
   mirrored into the table at boot; roles and grants are rows, so an operator can
   compose a role without a redeploy.
2. **Only the repository methods the seeder and the bootstrap actually call
   ship.** The invariants a later ticket needs are written into the migration
   comments instead of guessed at.
3. **Seeding is one transaction that writes only what differs.**

## Risks

- **Boot safety dominates.** The realistic failure is a server that does not
  start against the live PostgreSQL database, so every migration uses a shape
  already proven on both engines.
- **The seeder must be idempotent under concurrency**, not only under restart —
  two processes can boot at once.
- **Escalation (below)** raises the stakes of a pre-existing deployment property.

## Assumptions

- `golang.org/x/crypto` is already in the module cache, so promoting it to a
  direct dependency needs no network fetch.
- Basic auth remains the only enforcer for the length of this ticket, which is
  what makes a non-fatal seeder failure the right choice.

## Open Questions

- None blocking within this ticket. One item is **escalated** rather than open.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

Six design changes, of which three are worth naming:

| Ref | Finding | What changed |
|---|---|---|
| D1 | The seeder was placed in `pkg/` behind a narrow port — and **the stated rationale for the narrow port was simply false**: `pkg/utils/whatsapp.go` already imports the storage domain, so there was never a cycle to avoid. Two lenses rejected both halves | Seeding moves to a usecase taking the repository interface **whole**, following ticket 21's precedent — and every existing test fake embeds that interface, so it gets the new methods for free. With the seeder gone, the sub-package revision 1 proposed buys nothing and collapses |
| D2 | The per-row upsert was **61 statements — ~122 round trips and 61 commits against a remote database — on every boot** | One transaction that writes only what differs |
| D3 | Revision 1 listed **sixteen** repository methods; ten were ticket 23/24 surface the spec already excludes | Only the six the seeder and bootstrap call ship. Their absence is not an omission — the invariants a later ticket needs go into the migration comments |

The remaining three (D4–D6) close a bootstrap race, make a seeder failure
**non-fatal** — because basic auth is still the only enforcer and a seeding
problem must not become an outage — and take the security lens's small hardening
as a set.

**Four declined** and **three corrections to revision 1's claims** are recorded
in the plan.

## Escalation

> **E-1 — the identity tables land in a schema `anon` can read and write.**
> Not a finding about this ticket's code, and this ticket does not fix it. **It
> is the most important thing the panel produced.**

Probed against the live database on 2026-08-31 and **confirmed — worse than
theoretical**: default privileges and table grants give `anon` and
`authenticated` full DML (`SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER`)
on the gateway's tables, with **row-level security disabled**.

This is **already true today** for message content, chat history and device
webhook secrets — a pre-existing property of the deployment, not something this
ticket introduces. What this ticket changes is the **stakes**: it adds
`users.password_hash` and `refresh_tokens.token_hash` to the same set.

It is not fixed here because the remedy is a privilege change against a
production database: outside this ticket's scope, not portable to SQLite (so it
cannot be a migration), and the **owner's call**. The remedy is handed over as
explicit SQL — revoking the grants and the default privileges from the public
roles — which leaves the role the gateway connects as unaffected, so the
application keeps working unchanged.

**Update, 2026-08-31 — approved, not applied.** The owner approved the
remediation. Applying it from that session was blocked by the environment's
safety classifier, which refuses writes to a production database, so it was
handed over as SQL rather than executed. The full enumeration done at that point
also showed the finding is **broader than the original sample**: all 29 tables in
the schema are exposed, including the whatsmeow Signal-protocol session and
identity keys. The measurement, the complete statement set, and **the ordering
that matters** (the revoke before this build first boots) are recorded in
`verify.md > Escalation`.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and is deliberately
  narrow — schema and storage only, no HTTP surface, shipped alone so a schema
  problem is discovered on its own. Every migration copies a shape already proven
  on both engines, which is the correct response to "boot safety is the dominant
  property". The panel round removed a package placement justified by a false
  premise, replaced a seeder that would have cost ~122 round trips on every boot,
  and cut ten speculative methods — replacing them with invariants written where
  the next ticket will read them.
- The advisory panel informed this decision; it did not make it (RP-2). Its most
  valuable output was **escalated to the owner** rather than absorbed into the
  ticket.
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-31 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Rescope the four count assertions that hard-code the migration count, rather
   than weakening them.
2. Write the portability guard for what it is actually aiming at
   (`BOOLEAN … DEFAULT 1`), not the positional string that happened to match —
   and record why, because it **looks** like a weakened assertion.
3. Test that the bootstrap password is preserved **exactly as typed**, including
   surrounding whitespace.
4. Log the **normalised** username the repository stored, and keep normalisation
   in one chokepoint.
5. Verify idempotence under two concurrent boots, not only under restart.
6. Record the escalation measurement, the complete SQL, and the ordering (revoke
   **before** this build first boots) in `verify.md`.
