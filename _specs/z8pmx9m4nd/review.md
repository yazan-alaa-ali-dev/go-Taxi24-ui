---
ticket: z8pmx9m4nd
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-27
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m4nd"
  github: ""
---

# Review — z8pmx9m4nd

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — every finding answered in `plan.md > Panel response`. This file
> consolidates that event into the review-gate shape. It does not claim a staged
> gate ran, and the comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (28+ requirements across provider abstraction, configuration-driven
ordering, failover behaviour, and time/cost bounds) and `plan.md` **revision 2**.

**Three findings changed the design, five corrected a factual claim revision 1
made, and three were declined with reasons.**

## Plan Summary

A neutral `infrastructure/stt` package carrying one `Provider` interface, a fixed
set of **neutral failure kinds**, an un-forgeable reason string, the HTTP guards,
a registry and a chain runner — with three provider implementations over it. All
five of the message path's vendor couplings are repointed at the neutral layer,
so no package outside it names a vendor.

Hamsa is reached through its **Realtime HTTP API**, discovered during research on
a different documentation page from the batch API: one synchronous `POST` with
the bytes inside the request and the text in the response. That single finding
rejects all three mechanisms the ticket proposed, keeps the customer's recording
off any URL, preserves the final `transcript_status`, and adds no endpoint.

The ElevenLabs client is **not moved** — an adapter wraps it untouched.

## Risks

- **A provider that hangs is the dominant vendor failure**, and it is the case a
  naive timeout model gets wrong. Addressed by proportional budgets rather than
  by per-provider budgets under a shared ceiling.
- **The operator-facing reason crosses a trust boundary.** A vendor body must not
  be able to write into it.
- **Ticket 07's ElevenLabs startup diagnostics** sit inside the function this
  ticket rewrites; dropping them would be a silent regression in an area the
  ticket is meant to leave alone.

## Assumptions

- Hamsa's Realtime API accepts the audio formats WhatsApp voice notes produce,
  base64-encoded.
- A deployment upgraded with no `.env` edit still transcribes through
  ElevenLabs — which is what makes this change safe to ship without coordination.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**The finding that mattered most was found twice, from opposite directions.** The
performance lens reached it through slot occupancy and the security/senior lenses
through a documented latency contract: revision 1's timeout model — a ceiling
with three full per-provider budgets — would have **starved the fallback in the
default configuration**. A hung primary consumes the whole ceiling and the chain
runner never starts providers 2 and 3.

Revision 1 would therefore have shipped a failover that works for a vendor
returning `401` and does **not** work for a vendor that hangs — which is the
dominant vendor failure and the reason the ticket exists. The fix is
**proportional budgets**: the ceiling stays fixed and each attempt gets
`min(providerTimeout, remaining/(n-i))`.

The other two design changes:

| Change | Why |
|---|---|
| **`Reason` becomes a pure lookup** | Assembled only from a registry name, a fixed sentence per kind, and a provider constant — so a vendor body cannot forge a status line into an operator-facing string |
| **Live registry resolution** | A configure-once snapshot would have reported "disabled" in the existing transcription tests, which mutate the config directly and never run a startup path — the design would have looked correct and broken the suite |

**Five factual corrections** to claims revision 1 made were recorded rather than
carried forward — including the tracked-file question: `src/.env` is **not**
tracked, since `.gitignore:32` covers `.env` at any depth, so the objection
raised against adding keys there rested on a false premise.

**Three declined**, each with a reason recorded in the plan.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and removes the vendor
  from the message path structurally — adding a fourth vendor is one file plus
  one registry entry, with **no edit to the whatsapp package**. Backward
  compatibility is a property of the design rather than a promise: an upgraded
  deployment with no `.env` edit behaves exactly as before, and an unconfigured
  chain is silent. The research finding that reshaped it — a documented
  synchronous endpoint on a different page — replaced three costly mechanisms
  with one `POST` and removed the media-exposure problem entirely. The panel
  round caught a timeout model that would have shipped a failover that does not
  fail over, a reason string a vendor could forge, and a registry design that
  would have broken the existing suite.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-27 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Write the test that **fails against revision 1's timeout model and passes
   against this one** — a hung primary must still leave budget for the fallbacks.
2. Feed the reason builder a hostile body (newline plus a forged status line) and
   assert neither survives.
3. Keep ticket 07's ElevenLabs startup diagnostics intact when rewriting the
   startup report; moving them is acceptable, dropping them is a regression.
4. Correct the readme latency sentence, which becomes false once a chain exists.
5. Confirm that no package outside the neutral one names a vendor — including the
   test file's imports.
6. Ensure a duplicate chain entry cannot bill one vendor twice for one message.
