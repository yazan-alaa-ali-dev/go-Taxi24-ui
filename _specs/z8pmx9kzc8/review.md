---
ticket: z8pmx9kzc8
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc8"
  github: ""
---

# Review — z8pmx9kzc8

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen, and what this file records, is the advisory panel review of
> revision 1 **against the code, before any line was written** — 28 findings,
> every one answered in `plan.md > Panel response`. It does **not** claim a
> staged gate ran, and it does not claim the comprehension check was taken (see
> `comprehension.md`, questions recorded as **not yet answered**).

## Review Scope

`spec.md` (10 acceptance criteria, 5 functional and 4 non-functional
requirements, 4 constraints) and `plan.md` **revision 2**. Branch cut from
`ticket/z8pmx9kzc7` (the account layer), not `main`.

## Plan Summary

The ticket reads as "add two fields to a map". The code says otherwise, and the
difference is the whole plan.

`getWebhookConfigForDevice` answers **one** question today — "what webhook config
should this event use?" — via two resolution paths, each gated on a non-empty
`webhook_url`. This ticket needs a **second, different** question answered from
the same reads: "which account and channel did this event arrive on?" Those two
questions have different right answers for the same row: a device attached to an
account with no dashboard webhook has **no webhook config** (correctly) and **a
perfectly good account**.

So the design is a **split**, not a widening. One function returns the row
whenever one resolves; a second decides whether that row carries a usable webhook
config — the existing gate **moved, not removed**. The fallback path's query
changes to the same single PK seek returning the whole row, which first requires
widening a `SELECT` list that omits columns the struct already declares.

## Risks

- **Residual, accepted:** with signing off, the global key reaches every
  per-device endpoint, so every such integrator already holds the credential for
  all other devices — and this ticket lets that key mint requests carrying an
  arbitrary `account_id`. Accepted on the owner's decision (below); mitigated
  operationally.
- **Replay is not closed.** Signing covers the body alone, with no timestamp and
  no nonce. Recorded as accepted residual risk; closing it is a protocol change
  on both sides.
- **`account_id` leaves the deployment** as an externally visible opaque
  identifier — so customer names or emails must not be used as account ids.
- **The row is still read 2–4× per message** across the two goroutines.
  Deduplicating across them is a design change, recorded as a follow-up.

## Assumptions

- Both resolution seams are PK seeks, differing by ~9 column decodes off a leaf
  already in memory — so returning the whole row costs nothing measurable.
- `docs/webhook-payload.md` is the only consumer surface; there is no MCP, UI or
  OpenAPI schema for this payload.

## Open Questions

- None blocking. Three are answered by deferral: cross-goroutine read
  deduplication, the `addWebhookSessionID` registry walk, and caching the row on
  the in-memory device instance.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**23 adopted, 3 declined, 2 corrected.**

**All three lenses independently found the same defect, and it was the whole
point of the ticket:** revision 1 kept the usable-`webhook_url` gate on a
function that now returns the row, so `account_id` would have been `""` on every
device using the global `WHATSAPP_WEBHOOK` list — the majority deployment, and
exactly the case the ticket exists to serve. The step-4 warn log would then have
fired **once per inbound message**. Adopted, and it **restructured the plan** into
the row/projection split.

The non-obvious half came from a single lens (SEN2): the gate could not simply be
deleted either, because `isEventWhitelistedForDevice` switches to the **device**
whitelist on a non-nil config — returning a config for a row with
`webhook_events` set but no `webhook_url` would **silently stop forwarding events
delivered today**. No listed test would have caught it.

Two findings were **corrections**, both to claims revision 1 had relied on:

| Ref | Lens | Correction |
|---|---|---|
| PERF1 | performance | The whole latency premise was false — the forward path runs in a **detached goroutine** with its own 30s context, not on the whatsmeow event thread. Verified at `event_message_handler.go:224` and six sibling sites. The ticket's own research says otherwise and is wrong. AC-6 still honoured to the letter, with the honest reason recorded |
| SEC2 | security | **"Signing removes replay" is wrong** — `AgentSignatureValue` covers the body alone with no timestamp or nonce. The recorded decision now says what signing actually does (removes **key disclosure** to every destination) and names the nonce/timestamp change as the follow-up. Revision 1's claim was the kind of security reasoning that is worse than none |

Three findings attacked the ticket's **evidence** rather than its code, and all
three would have produced tests that proved nothing: PERF2 — the AC-2
byte-comparison test **cannot pass**, because `json.Marshal` sorts map keys and
`account_id` sorts first; SEN7 — the counting stub cannot see both queries, since
the JID query goes through a different seam, so it would assert 1-vs-1 and make
AC-6 vacuous; and SEN4 — `webhookRouteStubStorage` **embeds a nil interface**, so
the swapped call compiles and **panics at run time** in an unrelated test rather
than failing to build.

**Three declined**, each argued: PERF3's `allocs/op` benchmark (the same function
builds a fresh `http.Transport` per call, so the benchmark would measure that and
mislead — recorded rather than measured); PERF4's registry-walk removal (using
the row's device id unconditionally would populate `session_id` on events that
today have none — an AC-2 violation — so it needs a provenance guard, written
into Out of scope rather than left unremarked); and PERF5's cross-goroutine
deduplication (different lifetimes, different cancellation — a design change).

**One adopted finding was subsequently overridden by the owner.** SEC3 proposed a
**fail-closed rule**: when the agent endpoint is per-device and signing is off,
omit the two fields. Revision 2 adopted it and it was implemented — then the owner
directed that the fields be **sent regardless**, because signing is off
deliberately as a *testing* configuration and withholding data from that
configuration defeats its purpose. The finding's analysis stands and is retained
as documentation: the startup warning, the `readme.md` operating requirement, and
a comment in the code recording the exposure. The residual risk is accepted and
recorded.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 10 acceptance criteria, and its central
  insight — that one function was being asked two questions with different right
  answers — is what turns a two-field change into a correct one. The gate is
  moved rather than removed, which preserves a whitelist behaviour no test
  covered. AC-6 is stated honestly as a storage method-call count across both
  seams rather than implied to be a cost guarantee. The panel round caught the
  defect the ticket existed to avoid, corrected two false premises the plan had
  relied on, and invalidated three tests that would have passed while proving
  nothing.
- The advisory panel informed this decision; it did not make it (RP-2). One of
  its adopted findings was later overridden by the **owner**, which is recorded
  in `spec.md > AC-10`, `plan.md > Panel response` and `implement.md > D-1`
  rather than quietly reversed.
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

1. Count storage calls across **both** seams, or AC-6 is vacuous.
2. Test AC-2 with per-field assertions plus an exact key-set check — never a byte
   comparison.
3. Make `webhookRouteStubStorage` implement the new method, or the swap panics at
   run time in an unrelated test.
4. Place the startup warning **after** the `AgentEnabled()` early return so the
   existing silence test's premise holds.
5. Prove the injection ordering deterministically if `-race` is unavailable on
   the host — and record that as a host limitation, not a skipped check.
6. Record the residual signing exposure in `verify.md > Known and accepted`,
   naming the owner's decision.
7. Document `account_id` as an **opaque operator identifier that leaves the
   deployment**.
