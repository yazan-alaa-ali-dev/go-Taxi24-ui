---
ticket: wf-pilot-003
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/7             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup:
  github:
---

# Comprehension — wf-pilot-003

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
| 1 | Why are `validation_checks` and `validation_profiles` two separate blocks rather than one? (`plan.md > Target schema`; VP-4) | (a) Because a YAML anchor cannot span two concepts in the same block; (b) Because checks are global while profiles are per-ticket and must live under the ticket's own key; (c) Because profiles must reference **only** check-ids — commands exist only in `validation_checks` — so a profile carrying a command string is invalid; (d) Because the two are validated by different rule families and each family may only read one top-level key | | |
| 2 | A required command cannot run at all (not found, shell error). What result is recorded? (`plan.md > Design decisions 3`) | (a) `error` ("could-not-run") — a non-pass that makes the overall outcome FAILED; never a silent pass; (b) `pass`, because the check did not fail — it did not run; (c) `skipped`, and the AC it maps to falls back to evidence-only review; (d) The `/verify` command aborts before writing `verify.md`, so nothing is recorded | | |
| 3 | Why does `/verify` resolve commands from configuration instead of holding them? (`plan.md > Approach`; AC-6) | (a) Because command strings in a Markdown file cannot be executed by the harness; (b) Because embedding commands in `/verify` would couple the workflow to specific frameworks — keeping them in config leaves the workflow framework-agnostic, and adding a second check becomes a `project-config.yaml`-only edit; (c) Because the validation model forbids any command file from containing a shell string; (d) Because profiles must be swappable per ticket at run time, which a fixed command list cannot express | | |
| 4 | What happens to a ticket whose plan names **no** profile? (`plan.md > VP-5`; AC-8) | (a) `/verify` falls back to the default profile `observability-config`; (b) `/verify` runs every defined check, since nothing narrowed the set; (c) `/verify` runs no profile-execution path at all and behaves exactly as before — the feature is opt-in; (d) `/plan` blocks with a VP-1 error until a profile is named | | |
| 5 | This ticket's **own** verification could not name a profile. Why, and what was done instead? (`plan.md > Validation strategy`) | (a) Because the feature does not exist until it is implemented — so verification uses direct commands plus a throwaway sample ticket created and removed during verify; (b) Because profiles may not be applied to governance tickets; (c) Because `observability-config` was still unseeded at that point, so there was nothing to reference; (d) Because VP-1 would have failed, the plan naming a profile that the config did not yet contain at `/plan` time | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | How was VP-4 (separation of concepts) actually evidenced at implementation time? (`implement.md > Validation run`) | (a) By the ADR, which declares the separation; (b) By a schema validator run over `project-config.yaml`; (c) By confirming the two are separate top-level blocks, that `command:` appears only under `validation_checks` and never under `validation_profiles`, and that the profile's `requires` lists `check`/`depth` only; (d) By grepping `/verify` for framework names and finding none | | |
| 2 | How was VP-2 (validation commands are read-only) evidenced? (`implement.md > Validation run`) | (a) The seed check was run and `git status` was unchanged afterwards; (b) The script was inspected for write calls and none were found; (c) The check was run inside a read-only bind mount; (d) `verify.md`'s template has no column for a working-tree diff, so the property is structural | | |
| 3 | The seed check invokes `scripts/validate_observability_json.py`. Was that script modified by this ticket? (`implement.md > Deviations`) | (a) No — the check *invokes* the existing read-only validator but changes no script and no runtime config; (b) Yes — it gained a `--pass-when` flag so the config's pass condition could be honoured; (c) Yes — it was moved under `.claude/` so that all workflow tooling lives together; (d) No — it was replaced by an inline command string in `validation_checks` | | |

- Score: **not taken.**
