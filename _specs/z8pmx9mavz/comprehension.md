---
ticket: z8pmx9mavz
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/6
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mavz"
  github: ""
---

# Comprehension — z8pmx9mavz

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) from the artifact under review; recorded only at 100%
> (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Clearing a device's webhook URL is described as failing in three ways. Which is the one an admin would **not** anticipate? (`spec.md > Business goal`) | (a) It destroys the stored secret and event list, because all four columns are written in one update; (b) It does not stop the events — it **redirects** them to a deployment-wide endpoint the admin does not own, because the forward falls through to the global list; (c) It cannot be undone without a migration; (d) It disables the device entirely, so manual sends fail too | | |
| 2 | Why does the same clearing also leave the customer receiving generated answers? (`spec.md`) | (a) Because the auto-reply path is separate from the webhook path and unaffected; (b) Because the same URL is the AI agent endpoint, so clearing it makes the bridge fall back to the **global** agent — and the only switch that stops that is a deployment-wide environment variable belonging to the operator; (c) Because the bridge caches the last known endpoint for the token lifetime; (d) Because the agent reply is produced by the deployment's default device, not the customer's | | |
| 3 | Why does **one** gate cover all thirteen event families? (`plan.md > Approach`) | (a) Because the gate is applied in the storage layer, below every family; (b) Because all thirteen funnel through a single webhook decision function — so there is **no second path to forget**; (c) Because the families share one event struct and the flag is a field on it; (d) Because the remaining families are gated by ticket 25's fan-out filter | | |
| 4 | Why does the flag produce **silence** rather than a change of destination? (`plan.md`) | (a) Because the device's URL is preserved, so no fallback is triggered; (b) Because the deployment-wide fallback sits **inside the same branch** the gate encloses; (c) Because the global list is consulted only for devices with no account; (d) Because the forward returns early before the event is serialised | | |
| 5 | How is "no added reads" satisfied? (`plan.md > Approach`) | (a) By caching the flag on the in-memory device instance; (b) **By construction** — both gate sites already hold the device row, and the agent bridge resolves the *same* row through the *same* helper, with a comment recording that it deliberately adds no read; (c) By reading the flag once at startup into a process-wide map; (d) By moving the gate into the storage layer, where the row is already open | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 says an existing test "caught a real upgrade bug". What was it, and what is the one-line fix? (`implement.md`) | (a) The pre-existing-database test builds a pre-ticket-16 database by dropping every device column added after version 50 and re-running the whole migration list; the new column was not in that rollback list, so the migration re-applied against a table that still had it and failed with a duplicate-column error — **a real deployment would not have booted**. The fix adds one line beside the seven device columns already there for the same reason; (b) The migration was inserted rather than appended, shifting every later index; (c) The column default differed between engines, so the upgrade wrote nulls; (d) The test asserted a migration count that had to be bumped, and the bump was missed | | |

- Score: **not taken.**
