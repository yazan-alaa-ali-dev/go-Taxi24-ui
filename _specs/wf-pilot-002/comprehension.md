---
ticket: wf-pilot-002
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
  clickup:
  github:
---

# Comprehension — wf-pilot-002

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

> Questions derived from `plan.md` (the revision authored after
> `CHANGES_REQUESTED`) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Why does the ClickUp HTTP call live in `scripts/clickup_intake.py` instead of inside the `/start-ticket` command? (`plan.md > Implementation boundary`) | (a) Because a command file cannot read an environment variable; (b) Because the command is thin and the helper is self-contained, unit-testable in isolation, and **swappable** — a future MCP or API change is confined to one module, and the command is not a curl wrapper; (c) Because `urllib` may only be imported from files under `scripts/`; (d) Because CU-3 can only be enforced against a Python file | | |
| 2 | Follow-up #1 from the review asked about token setup. What did the revised plan do, and what did it deliberately **not** do? (`plan.md > Token setup`) | (a) It added a gitignored `.clickup-token` file and documented its format; (b) It stored the token in `project-config.yaml` under a `secrets` block, read at command time; (c) It made **no** `.gitignore` change — the token is supplied via the `CLICKUP_API_TOKEN` environment variable, so there is nothing to ignore — and documented the setup in the command contract and the ADR instead; (d) It deferred the decision to `/implement`, where the helper's argument parsing would settle it | | |
| 3 | Follow-up #3 concerned the slug. What rule did the revision commit to? (`plan.md > Slug rule`) | (a) `cu-<task_id>` always wins, so a workspace is always traceable to its ClickUp task; (b) A user-provided `slug` is primary; `cu-<task_id>` is only the fallback default when no slug is given; (c) The slug is derived from the fetched task title, slugified; (d) Both are written — `cu-<task_id>` as the directory and the user's slug as `ticket.md > ticket` | | |
| 4 | What is the required behaviour when the fetch fails (bad id, unset token, network error)? (`plan.md > Validation strategy`; CU-4) | (a) No workspace is created at all — the failure is atomic; (b) The workspace is created with empty `title`/`description` and a `blocked` status; (c) The workspace is created and the command retries the fetch on the next command invocation; (d) The workspace is created but `ticket.md > state` is held at `draft` until a later fetch succeeds | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | This ticket was implemented on the `ticket/wf-pilot-001` branch, not a fresh `ticket/wf-pilot-002`. What is recorded about that? (`implement.md > Deviations`) | (a) It is an unrecorded accident discovered later during `/verify`; (b) IM-3/GU-4 were waived by explicit instruction so that all workflow/governance/ClickUp work is consolidated on one branch and merged later as a single integration effort — recorded as an authorized branch deviation; (c) The branch was renamed afterwards so the record matches GU-4; (d) GU-4 does not apply to governance tickets, so no deviation exists | | |
| 2 | Two acceptance criteria were **not** validated at `/implement`. Which, and why? (`implement.md > Validation run`) | (a) AC-1 and AC-3, because they describe unchanged behaviour and so need no evidence; (b) AC-2 and AC-6, because both require a real `CLICKUP_API_TOKEN` and a real task id; (c) AC-4 and AC-5, because triggering a failure would have written a partial workspace; (d) AC-5 and AC-6, because proving a negative (no writes to ClickUp) needs a network capture | | |
| 3 | How was CU-3 / AC-5 — "read-only, no ClickUp writes" — actually evidenced? (`implement.md > Validation run`) | (a) By inspecting the helper: only `method="GET"` appears; there is no POST/PUT/DELETE/PATCH anywhere; (b) By running the helper against a task and confirming its ClickUp status did not change; (c) By capturing the outbound traffic with a proxy during a live run; (d) By the ADR, which declares the integration one-way; declaration is the evidence | | |

- Score: **not taken.**
