---
ticket: wf-005
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/6             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: https://app.clickup.com/t/86exzgz8q
  github:
---

# Comprehension — wf-005

> Single-owner gate control (ADR-009 / CG-1..CG-4). At each gate the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**. The gate records its decision **only if 100% of answers are
> correct** (CG-4). Each question's options are listed **alphabetically** — the
> correct answer's position must carry no signal.
>
> **Backfilled record (2026-09-19).** This ticket predates the comprehension gate
> being in force, so no check was taken at the time. The questions below are
> generated from the real artifacts (`plan.md` + `spec.md` for the review gate;
> `implement.md` + `spec.md` for the verify gate), exactly as CG-2 requires — but
> the **Owner's answer** column is deliberately empty, and the correct option is
> not marked. An answer written by anyone other than the owner is not a
> comprehension check; it is the thing the check exists to prevent.

## Review gate

> Questions derived from `plan.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | OQ-1 offered two readings: keep `/implement` commits and defer only the push, or move commit creation entirely to publishing. Which was chosen, and on what grounds? (`plan.md > Approach`; AC-5/AC-7) | (a) Commits move entirely to publishing — the AC text says commit creation *no longer happens* at implement/verify and publishing *prepares* the changes, i.e. one preparation point, not two; (b) Commits stay at `/implement` and only the push defers, so a crash mid-ticket loses nothing; (c) Both — `/implement` commits locally and `/publish-pr` squashes, which satisfies each AC literally; (d) Neither — the decision was deferred to the reviewer at `/review` | | |
| 2 | OQ-2 asked what the publishable set contains. What does `/publish-pr` stage, and why does the committed `ticket.md` already read `closed`? (`plan.md > Approach`; AC-8) | (a) Only the implementation source; the `_specs/` workspace is committed separately so the PR diff stays readable; (b) The implementation changes, `implement.md`, `verify.md` and the closure update as **one** commit — and `/verify` performs closure *before* publishing, so the committed `ticket.md` already reads `closed`; (c) Everything except `ticket.md`, which is committed by `/verify` so that closure is never delayed by a failed push; (d) The whole working tree, because staging a subset would break PB-9 | | |
| 3 | The plan adds an ADR but keeps `mode: standard`. What is the reasoning? (`plan.md > OQ-3`) | (a) ADRs may only be recorded on `standard` tickets; `high_risk` uses a different record; (b) No `observability/**` runtime is touched and every edit is reversible, so `high_risk` is not mandated — but the delivery-boundary shift is architecturally notable, so it is recorded; (c) The mode is fixed at `/start-ticket` and cannot be changed afterwards; (d) `high_risk` would have required two approvals, which was not available | | |
| 4 | Why is the next-step guidance defined once as a shared contract rather than written per command? (`plan.md > Approach`, step 1; NFR-5 / NS-5) | (a) Because `command-architecture.md` is the only file the validation model may reference; (b) Because a per-command version would need a new rule family for each command; (c) So the structure and vocabulary are identical across all eight commands and agree with the canonical state machine; (d) Because guidance is generated at runtime from `project-config.yaml`, which has a single schema | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | This ticket removes commit creation from `/implement` — yet its own `implement.md` records commits. Is that a contradiction? (`implement.md > Commits`) | (a) No — it was implemented under the **prior** `/implement` contract, since the no-commit behaviour is what this ticket introduces for *subsequent* tickets; (b) No — the commits are on a scratch branch that is discarded before publishing; (c) Yes — it is recorded as a deviation and accepted by the reviewer; (d) Yes — but PB-8 exempts governance tickets from the delivery boundary | | |
| 2 | `ADR-007` says "/implement commits" in its Context, which this ticket makes false. Why was it not edited? (`implement.md > Deviations`) | (a) It was edited, but the change is listed under Deviations because it was unplanned; (b) Because editing it would have required a second approval under `high_risk`; (c) Because ADRs are append-only and immutable — ADR-008 extends it rather than rewriting it; (d) Because ADR-007 belongs to wf-004 and only that ticket's owner may amend it | | |
| 3 | Two edits to `.claude/docs/adr/README.md` and `_specs/_templates/verify.md` went beyond the plan. What was the rule applied to them? (`implement.md > Deviations`; IM-4) | (a) They were reverted, because IM-4 forbids any change not in "Files to change"; (b) They were flagged in `implement.md` rather than made silently — the missing ADR-007 row was added and two adjacent legacy `em` references corrected, while the pre-existing ADR-005/006 gaps were left alone rather than fabricating their ticket ids; (c) They were moved into a follow-up ticket and removed from this branch; (d) They were folded into the plan retroactively so that "Files to change" stayed accurate | | |

- Score: **not taken.**
