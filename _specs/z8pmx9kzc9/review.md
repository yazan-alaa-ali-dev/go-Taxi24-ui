---
ticket: z8pmx9kzc9
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc9"
  github: ""
---

# Review — z8pmx9kzc9

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1, authored before any
> code and reviewed **against the source, not against its own prose** — every
> finding answered in `plan.md > Panel response`. This file consolidates that
> event into the review-gate shape. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (12 acceptance criteria, 9 test cases, 8 functional and 5
non-functional requirements, 5 constraints) and `plan.md` **revision 2**. Branch
cut from `ticket/z8pmx9kzc8`.

**Three findings changed the design; two were declined with reasons; three
claims in revision 1 were corrected.**

## Plan Summary

Three changes in one file, plus tests.

**Resolve:** `runAgentBridge` already reads the arrival device's row once and
uses it twice. Widen that *value's use* to a third consumer — the delivery
arguments. The read is not repeated, not moved, not widened, which is what makes
the "+0 reads" criterion true by construction.

**Gate:** a transport refusal fires in two places for two different reasons —
*pre-flight*, right after the row read, so a device that can never deliver does
not burn a paid agent call; and *at the send exit*, **mandatory**, so a candidate
ticket 19 introduces passes the gate whether or not ticket 19 remembers to call
it. The pre-flight is an optimisation; the exit gate is the guarantee.

**Rewrite the invariant comment** so comment and code state the same boundary.

No failover branch, no sibling query, no ordering function. Ticket 19 owns all
three; this ticket makes the ground they stand on safe.

## Risks

- **Stated limit on AC-6's UI half.** It holds by construction for every row that
  can exist today, but **not** for a hand-edited row carrying both a live
  whatsmeow session and `transport = 'meta_cloud'` — that row renders as
  logged-in while the gate refuses its replies. Reachable only by direct database
  access, closed by ticket 20. **Recorded rather than reported as a pass.**
- **The gate cannot be exercised against a naturally occurring row**, because no
  API can write `meta_cloud` yet. It must be correct before such a row exists.
- **Staleness is bounded but real:** the row may be up to 90s old at delivery.
  Acceptable here; explicitly disallowed as a freshness source for ticket 19.

## Assumptions

- The channel a device speaks does not change while an agent thinks.
- `deriveState` reports `disconnected` for a device with no whatsmeow store
  session, which is what carries the UI half for every reachable row.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**Three findings changed the design.** The first was raised **independently by
the security and performance lenses**, both as a major, and it is the reason this
ticket's shape is what it is:

**D1 — the routing facts must travel *with* the client, not beside it.**
Revision 1 put the account and transport on the delivery arguments as two more
flat fields next to the client and device id. **Nothing binds them.** Ticket 19
swaps the client to a sibling; if it does not also swap the transport, the gate
validates the **arrival** device and sends on the **sibling** — fail-open,
silently. Revision 1's own fail-open justification ("the arrival device of an
inbound whatsmeow event *is* a live whatsmeow session") is true today and **false
the moment ticket 19 ships**, which is the only world in which this gate can fire
at all. The four values became one indivisible send-target value.

The same reasoning drove the exit gate: a guard that must be *called* is a guard
the next ticket can forget, so it sits at the single place the reply is actually
sent and a later candidate passes through it **by construction** (NFR-4).

**Two declined**, both because the proposed change would have produced a false
result rather than a better one:

| Ref | Proposal | Why declined |
|---|---|---|
| P-1 | Reconcile "the third copy of the projection" with this path's read | The webhook projection is a **shipped contract**, not a duplicate — reconciling them would change a delivered behaviour to remove an apparent redundancy |
| P-2 | Make the UI half of AC-6 real with a device-layer test | The proposed test is a **tautology**: it passes today, unchanged, and passes identically for `whatsmeow` — it would have recorded a **false pass**. Replaced by source review plus an explicitly stated limit |

**Three corrections to revision 1**, each to a claim the plan had relied on:

1. **Stale anchors.** All three lenses found the cited line numbers already stale
   at HEAD. Every anchor is now a **symbol**, and AC-3 is read the same way.
2. **"No read is performed at all"** when the agent returns an empty reply is
   **false** against the code — the row read *precedes* the agent call, so one
   read has already happened before any reply exists. TC-5 is restated as "no read
   is added **after** the response arrives".
3. **The read-count claim was unscoped.** It is now explicitly limited to
   **device-row** reads — not `NormalizeJIDFromLID`'s whatsmeow-store lookups, nor
   the two storage writes — and counted through **both** seams, with the baseline
   measured as a **pair** rather than a single number.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 12 acceptance criteria and is the
  smallest change that satisfies them — one file plus tests, with no failover,
  no sibling query and no ordering function. Its two load-bearing decisions are
  both about making the *next* ticket safe rather than this one convenient: the
  routing facts are bound to the client so they cannot be swapped apart, and the
  gate sits where a reply is actually sent so it cannot be bypassed by omission.
  The panel round caught a fail-open that only manifests after ticket 19 ships,
  rejected a test that would have recorded a false pass, and corrected three
  claims — including one in the ticket's own text — that the plan had relied on.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-25 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Measure the read baseline **before the first edit**, as a pair, through both
   seams — with a throwaway file if the permanent test cannot compile on the
   unmodified tree.
2. Assert the gate **differentially**: the same call succeeds for `whatsmeow` and
   is refused for `meta_cloud`, and `SendMessage` is never invoked in the second
   case.
3. Assert the gate reads the **column**, not the JID shape.
4. Assert that an agent-returned `account_id`/`device_id` changes nothing.
5. State the AC-6 UI-half limit in `verify.md` rather than reporting a pass.
6. Confirm by diff that no selection or ordering function ships, and that
   `ui/rest/send.go` and `ui/mcp/send.go` are untouched.
7. Rewrite the invariant comment in the same change, or it will disagree with the
   code.
