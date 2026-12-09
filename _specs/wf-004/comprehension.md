---
ticket: wf-004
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
  clickup: https://app.clickup.com/t/86exzgdy8
  github:
---

# Comprehension — wf-004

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
| 1 | `/publish-pr` may write to a ticket whose state is `closed`, which is terminal. Why is that not a violation? (`plan.md > D2`, `R1`; AC-6) | (a) `closed` is terminal only for `/verify`; delivery commands are exempt from the state machine; (b) It writes exactly one metadata field, `links.github`, and never `state` or a state-history entry — a metadata write, not a transition; (c) It writes to `links.github` in the **artifact** front-matter, not in `ticket.md`, so `ticket.md` is untouched; (d) The write reopens the ticket to `verified` for the duration of the publish and closes it again | | |
| 2 | Why was publishing delivered as a new `/publish-pr` command rather than by extending `/implement` or `/verify`? (`plan.md > D3`, Approach; AC-8) | (a) `/implement` and `/verify` are read-only and cannot invoke an external process; (b) A new command was cheaper to write than editing two existing contracts; (c) It keeps the existing seven command contracts untouched, and isolates an inherently mutating, externally-dependent action; (d) The state machine forbids any command from having more than one postcondition state | | |
| 3 | Why does all `git`/`gh` logic live in `scripts/github_publish.py` rather than in the command file? (`plan.md > D5`; PB-7) | (a) Markdown command files cannot invoke subprocesses at all; (b) It follows the ADR-005 pattern set by `clickup_intake.py` — the command orchestrates, an isolated helper owns the external I/O, keeping the command thin, testable and swappable; (c) `gh` requires a Python wrapper to pass SSH credentials; (d) The validation model's `PB` group can only be enforced against a `.py` file | | |
| 4 | What does the helper do when a PR for the branch already exists? (`plan.md > D9`, step 1; Edge Cases) | (a) It aborts with a coded error so no duplicate is created; (b) It closes the existing PR and opens a fresh one from the current artifacts; (c) It creates a second PR and records both URLs in `links.github`; (d) It returns the existing open PR's URL — re-publish is idempotent, no duplicate and no error | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | AC-9 was validated during implementation without touching the network. How? (`implement.md > Validation run`) | (a) By opening a PR against a throwaway fork and deleting it afterwards; (b) By pointing `origin` at a local bare repository so the push had nowhere to go; (c) By running the suite with `--offline`, which `gh` honours; (d) `publish(...)` was invoked with `gh` simulated missing (`shutil.which` → `None`), and it aborted with `GH-1 ERROR` before any push or PR | | |
| 2 | Why were AC-1 through AC-5 **not** validated at `/implement`? (`implement.md > Validation run`; IM-9) | (a) Because `/implement` never pushes, so the live push/PR run was deferred to `/verify` per the plan; (b) Because `gh` was not yet authenticated on the machine at that point; (c) Because those ACs are inspection-only and need no execution; (d) Because the branch `ticket/wf-004` did not exist until `/verify` created it | | |
| 3 | `implement.md` records one thing that was produced and deliberately **not** committed. What, and why? (`implement.md > Deviations`) | (a) The live PR's URL, because it is written by `/publish-pr`, not by `/implement`; (b) The `PB` rule group, because the validation model is a deployment runtime file; (c) A transient `scripts/__pycache__/` from the `py_compile` check — a build artifact, not a planned file; (d) `ADR-007`, because ADRs are appended only after the verify gate | | |

- Score: **not taken.**
