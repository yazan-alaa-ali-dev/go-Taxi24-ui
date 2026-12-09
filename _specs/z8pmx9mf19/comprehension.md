---
ticket: z8pmx9mf19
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
  clickup: "https://app.clickup.com/t/z8pmx9mf19"
  github: ""
---

# Comprehension — z8pmx9mf19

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
| 1 | Two endpoints answer "which devices does this account own". Which is authoritative, and what goes wrong with the other? (`spec.md > Business goal`) | (a) The registry listing, because it carries connection state the rows lack; the rows omit devices that have never connected; (b) The **rows** endpoint — the same rows the reply path reads. The registry **cannot show a row it did not load**, so building membership from it **silently drops devices**, and the failure surfaces one step later when the reorder submits an incomplete list and is refused; (c) Either, provided both are merged; the refusal comes from a separate validation; (d) The rows endpoint, because the registry listing requires a permission the account administrator lacks | | |
| 2 | Why must the join be a **left** join on the rows? (`spec.md`) | (a) So a device with no connection state still appears; (b) So the registry's connection state wins where the two disagree; (c) So the ordering follows the registry's load order; (d) So a device in the registry but not in the rows is surfaced as an error | | |
| 3 | Emptying the webhook URL and disabling the webhook flag look the same in a UI. What is the difference? (`spec.md`) | (a) Emptying is reversible and disabling is not; (b) Emptying is a **deletion** — it erases the URL, the secret **and** the event list, after which events fall back to the **deployment-wide** list, so events keep going out, just somewhere else; disabling is **silence** — nothing delivered, nothing falls back, and the agent bridge is not called; (c) Emptying stops the agent bridge and disabling stops only the webhook; (d) Emptying is per-account and disabling is per-device | | |
| 4 | What does a UI that conflates them do? (`spec.md`) | (a) Shows a stale state until the next refetch; (b) Either **leaks a customer's events to the wrong endpoint** or **silently stops answering them**; (c) Requires the secret to be re-entered on every save; (d) Breaks the reply order, because a disabled device is skipped | | |
| 5 | One specification change prevented a regression. Which? (`plan.md`) | (a) The reorder no longer requires the complete list; (b) The generic device-creation action **stays** on the device dashboard — taking it away would have **replaced a working button with a guaranteed refusal** for the seeded ordinary role; (c) The membership list moved to the account list page; (d) The webhook dialog became read-only for account administrators | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | The implementation touched 18 paths against the plan's 17. How is that recorded? (`implement.md`) | (a) As an unlisted change accepted under the small-change rule; (b) As a numbered deviation naming the extra path and its reason, with the deployment runtime files explicitly confirmed unmodified and no dependency added; (c) As a plan amendment made after the fact so the lists match; (d) It is not recorded — the count is incidental | | |

- Score: **not taken.**
