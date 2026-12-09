---
ticket: wf-pilot-001
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/5             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup:
  github:
---

# Comprehension — wf-pilot-001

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
| 1 | Why was a stdlib Python script chosen over a shell script driving `jq`? (`plan.md > Approach`; AC-1) | (a) `jq` cannot report which file failed, only that one did; (b) It avoids a `jq` dependency and stays cross-platform; (c) Shell scripts cannot set a process exit status portably; (d) The repository already forbids adding files under `scripts/` that are not Python | | |
| 2 | What must the check do when it finds **no** JSON files at all? (`spec.md > Edge Cases`; AC-2) | (a) Exit 0 and say so — nothing invalid was found; (b) Exit 1, because an empty observability tree is itself a misconfiguration; (c) Exit 2, distinguishing "nothing to check" from both pass and fail; (d) Print a warning and exit with the count of files found, which is 0 | | |
| 3 | AC-3 is validated against an invalid JSON file placed in a temp dir **outside** the repo. Why not simply corrupt one of the four real files? (`plan.md > Validation strategy`; AC-4) | (a) Because the four real files are tracked by git and the check refuses to read modified files; (b) Because AC-4 requires the check to modify no files, and the repo's own configs must stay untouched by the validation of the tool itself; (c) Because `json.load` caches parse results per path within a run; (d) Because the script skips any file whose mtime is newer than the script's | | |
| 4 | A file containing only `[]` — is it a pass or a fail? (`spec.md > Edge Cases`) | (a) Fail, because an observability config must be an object; (b) Fail, because an empty array carries no dashboard or target; (c) Pass — it is well-formed JSON, and well-formedness is the only thing being checked; (d) Skipped, because the walker only collects files with a non-empty top-level object | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | `implement.md` records a nuance against IM-3 ("branch from clean `main`"). What was actually uncommitted at branch time, and why was it accepted? (`implement.md > Deviations`) | (a) A partially-written `scripts/` directory left from an abandoned attempt, which was deleted before branching; (b) The governance framework itself, which had not yet been committed, so the branch carried it forward; (c) The four observability JSON files, which had been reformatted and were restored before branching; (d) Only this ticket's own `_specs/wf-pilot-001/` workspace — no *unrelated* source change existed, so the branch was created and the ticket's own artifacts travelled onto it | | |

- Score: **not taken.**
