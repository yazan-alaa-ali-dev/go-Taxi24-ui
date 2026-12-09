---
ticket: z8pmx9kzc7
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc7"
  github: ""
---

# Review — z8pmx9kzc7

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review of the plan **before any code was written** — 30 findings across three
> lenses, every one answered in `plan.md > Panel response`. This file
> consolidates that real event into the review-gate shape. It does **not** claim
> a staged gate ran, and it does not claim the comprehension check was taken —
> see `comprehension.md`, where the questions are recorded as **not yet
> answered**.

## Review Scope

`spec.md` (26 acceptance criteria, 8 functional and 5 non-functional
requirements, 4 constraints) and `plan.md` **revision 2**, plus the source files
named in "Files to change". The advisory panel ran read-only over **revision 1**;
revision 2 is the artifact its findings produced.

**Branch note:** cut from `ticket/cu-z8pmx9kcvh`, the tip carrying the PostgreSQL
port (migrations 1–50, the rebinding handle, `runMigrationsAtomically`).

## Plan Summary

Three layers stacked, with the risk concentrated in the bottom one.

**Schema:** eleven append-only migration statements. The whole batch runs in
**one transaction** on PostgreSQL, so one unportable statement means the server
does not boot — not "a migration failed". Every statement is chosen from forms
the list already uses successfully on both engines.

**Visibility:** new columns are invisible until `DeviceRecord` and the explicit
`SELECT` lists carry them. A migration that lands without this looks like it
worked and reads back zero values.

**API:** a thin `domains/account` + usecase + handler stack over new repository
methods. Nothing on a send, receive or webhook path is touched, so "no behaviour
change" is **structural**: no runtime path reads any new column in this ticket.

Four open decisions are closed in the plan: the protection decision (reject the
request, via **one** middleware on a path-scoped group); accounts are a grouping
and **not** a tenancy boundary (stated as NFR-5 so tickets 17–20 cannot misread
it); the token reference has **exactly one door**; and the usecase follows the
repo's flat-package idiom.

## Risks

- **Accounts will be mistaken for tenancy.** Basic auth is a flat `user:secret`
  list with no per-credential scope, so any authenticated caller can list every
  account, attach any device and block any device. Stated as NFR-5, with an audit
  line naming the actor on every mutating call.
- **The revert leaves `schema_info` at the new count.** Because the version
  counter gates re-runs, **re-landing this ticket with any edit to statements
  51–61 would be a silent no-op** on a database that already migrated. A re-land
  must append at 62+.
- **`WHERE account_id = ?` ships unindexed.** Deliberate: AC-1 fixes the
  migration set and AC-26 pins the count, so a twelfth migration would contradict
  the criterion it serves. Tens of rows, operator-triggered. Ticket 19 owns it.
- **A device attached after an ordering keeps priority 100** and can collide with
  a generated value; the operator re-runs the order call, which requires the
  complete list anyway.

## Assumptions

- The migration list stays append-only and index-positional, and the PostgreSQL
  batch transaction is what makes portability a boot-time property.
- Two companion slots sharing one `jid` is a real, supported configuration.
- `basicauth.UsernameFromContext` is the only actor identity the system has.

## Open Questions

- None blocking. Two are answered by deferral rather than by decision: the
  account-scoped index (ticket 19) and the Meta-numbers endpoint (ticket 20).

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding tables are in `plan.md > Panel response`.

**30 findings — 25 adopted, 4 declined, 1 corrected.**

The single most important outcome is that a finding was **corrected rather than
adopted**, and the correction changed a fact the plan would otherwise have
recorded wrongly:

| Ref | Lens | Finding | Response |
|---|---|---|---|
| P1 | performance | The two new `devices` indexes serve a query with **zero production callers**; delete the rollback claim | **Corrected — the premise is wrong.** `GetDeviceRecordByJID` is reached on the per-event path (`webhook_forward.go:101 → getWebhookConfigForDevice → :170`, and `agent_bridge.go:404`), so today every forwarded event costs **two unindexed scans** of `devices`. The grep missed it because the call site is the indirection `getDeviceRecordForTest`. The indexes stand, with the call chain written into the migration comment |

Two security findings reshaped the token-reference design into something safe by
construction rather than by discipline:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| SEC4 | security | `ResolveMetaTokenRef(ref string)` can be handed **any** string, and `GetAccount` selects the column with no validation | `ResolveAccountMetaToken(accountID)` does SELECT → validate → `LookupEnv` **inside one function**; its source is its only caller, and no other read path mentions the column |
| SEC3 | security | The allowlist prefix is itself unvalidated and operator-configurable — `D` reaches `DB_URI`, `A` reaches `APP_BASIC_AUTH` | The prefix is validated (`^[A-Z][A-Z0-9_]*_$`, ≥ 6 chars) or the default is used and the misconfiguration logged; the reference must be strictly longer than the prefix; the CLI flag is gone |

And two independent findings converged on the same structural fix — the guard:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| S9 / SEC6 | senior + security | Revision 1 said both "one guard, one test" **and** "a guard at the top of every handler". Five copies **fail open on the sixth route** — and ticket 20 adds a sixth on this exact prefix | One middleware on `apiGroup.Group("/accounts", …)`. A **non-empty** prefix is path-scoped, so it does not repeat the `Group("", …)` hazard the file documents — and a test pins exactly that: a route registered after the group must not inherit the guard. The auth test enumerates the registered routes rather than listing five |

Other adopted findings worth naming: SEC1 (a blank `account_id` reaching SQL
operates on the whole `''` fleet — every repository method now rejects a blank
one first); SEC7 (panicking with a driver error leaks schema and values through
the recovery middleware); SEC8 (the 503 must log, because `/health` also answers
503 and it otherwise looks like an outage); S4 (the `schema_info` re-land hazard,
now stated in Rollback); S11 (`AGENTS.md`'s "currently 29 migrations" was already
stale — and this is the ticket that moves the number); and S12/SEC2, which
converged into **NFR-5**.

**Four declined**, each argued:

1. **Attach assigns `max(priority)+10`** (S8). AC-15 says attach "never sets
   priority". The direction (**lower = tried first**) was the load-bearing half
   and is adopted; the residual collision is documented instead.
2. **Enumerate `os.Environ()` at boot into an allowlist set** (SEC3 variant). It
   freezes the environment at boot, breaking a deployment that sets a variable
   later — and a validated prefix plus a validated reference already closes the
   same hole.
3. **Pass the expected current account to attach** (SEC10). AC-15 defines attach
   as `{ device_id }` only, and a detach endpoint is explicitly out of scope.
   Attach is audit-logged instead.
4. **Add an index for `WHERE account_id = ?`** (P2). **Declined with the cost
   stated instead** — the reviewer's own alternative. AC-1 fixes the migration
   set and AC-26 pins the count; a twelfth migration would contradict the
   criterion it is meant to serve.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 26 acceptance criteria, and its central
  property — that **no runtime path reads any new column** — is what makes
  "no behaviour change" checkable rather than argued. It closes the four
  decisions the ticket left open, each against an existing precedent in the repo
  rather than a preference. The panel round converted a guard that would have
  failed open on the next ticket's route into one mounted once; made the token
  reference safe by construction; caught a blank-id land-grab primitive; and
  corrected a performance premise that would have removed two indexes the
  per-event path actually needs. The four declines are each argued against an
  acceptance criterion or a deployment reality.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-25 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Run the chat-storage suite against **real PostgreSQL 16** — the single highest
   risk is a migration SQLite accepts and PostgreSQL rejects, and that run is
   also what activates the live-server dialect case.
2. Assert the upgrade path from the previous migration count on **both** engines,
   with pre-existing rows intact and the new defaults in place.
3. Pin the reconnect/boot regression (AC-25) with a test, not an argument.
4. Pin that a route registered **after** the account group does not inherit its
   guard.
5. Write the `GetDeviceRecordByJID` call chain into the migration comment, so the
   next reader does not repeat the zero-callers conclusion.
6. State the `schema_info` re-land hazard where a future maintainer will see it.
7. Assert that `idx_devices_account_priority` and `chats.bsuid` are **absent**
   from the migration list (AC-6, AC-7).
