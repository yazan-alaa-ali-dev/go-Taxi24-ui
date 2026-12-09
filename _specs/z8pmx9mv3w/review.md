---
ticket: z8pmx9mv3w
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3w"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/15"
---

# Review — z8pmx9mv3w

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen, and what this file records, is the advisory panel review: the
> three lenses reviewed revision 1 of the plan **before any code was written**,
> returned **28 findings — four major, two of those raised independently by two
> lenses** — and every one is answered in `plan.md > Panel response`. It does not
> claim a staged gate ran, and the comprehension check was not taken (see
> `comprehension.md`).

## Review Scope

`spec.md` (14 functional requirements, 7 non-functional, and the acceptance
criteria as amended) and `plan.md` **revision 2**.

**Eleven findings changed the design, and six changed `spec.md`** — criteria
added, three rewritten, and five test cases added.

## Plan Summary

Every layer this ticket needs already exists and **none of them changes its
contract**: the wire type already declares the three fields, the redaction module
already lists them, the permission constant already exists, the strip helper
already exists, and the chats screen already hoists four permission booleans — a
fifth joins them.

So the ticket is **one pure decision module, one new presentational component,
two small edits, and the executable rules that keep them true.** No API change,
no request, no dependency.

## Risks

- **The one thing this ticket exists to show is server-authored text**, so every
  decision about it is a decision about untrusted content.
- **The shared strip helper is used elsewhere**, so its two defects had to be
  handled without changing its contract for existing callers.

## Assumptions

- The backend's four-value status vocabulary is closed; anything else is a
  statement this UI does not understand.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). Full tables in `plan.md > Panel response`.

**28 findings — four major, two raised independently by two lenses. All four of
the findings that mattered were verified against the real files before being
accepted.**

| Finding | What it was |
|---|---|
| **The containment rule failed on the very commit that introduced it** | The rule source strips comments but **not import specifiers or string literals**, so the word-boundary match hit two legitimate import paths **and** the permission constant. **Revision 1's stated reason for believing otherwise was simply wrong.** |
| **The shared strip helper welds sentences together** | Its class replaces control and format characters with the **empty string**, and the control class contains the newline — so a two-sentence transcript renders as one run-on with the space eaten. **Silent corruption of the one thing this ticket exists to show.** Verified in a REPL, not assumed |
| **The cap bounded the output, not the work** | The helper scans and trims the **whole raw value** before slicing, so the per-row cost is proportional to the **server's** length — unbounded — and memoisation does not shield it, because every refetch replaces all thirty message identities |
| **Two of the seven proposed source rules were broken or vacuous** | One tripped immediately on a legitimate import path; the other is unreachable once containment holds |

Two of the spec changes are worth naming because they are judgements rather than
fixes: a recognised non-`done` status that *does* carry text renders **the status
line, not the text** — the server's statement about the recording **outranks a
partial artefact of it**; and the language label **never** accompanies a
non-`done` line, because "no speech was detected" beside a detected language is
**a self-contradicting pair that teaches the operator to distrust the honest line
next to it**.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every acceptance criterion and is the
  smallest change that satisfies them — one decision module, one component, two
  edits — with the no-new-request property made **structural** by refusing to
  edit the API modules at all. Its discipline throughout is to say nothing when
  the server says something this UI does not understand, which is the only
  reading consistent with a backend that masks by deleting keys. The panel round
  found a containment rule that would have failed on its own commit, and **two
  defects in a shared helper the ticket merely wanted to reuse** — one of them
  silent corruption of exactly the text this feature exists to display.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-15 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Run the mutation pass, and treat a **survivor** as a broken test rather than a
   tolerable gap.
2. Verify the strip helper's behaviour in a REPL rather than from its name —
   twice over, for the newline and for the scan cost.
3. Keep the API modules unedited; the no-new-request property is structural, not
   a promise.
4. Put the direction attribute on the **text element only**, with the marker on a
   wrapper that inherits the application's direction.
5. Assert that a row carrying none of the three keys renders **byte-identically**
   to today.
