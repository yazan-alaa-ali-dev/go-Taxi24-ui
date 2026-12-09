---
ticket: z8pmx9mf1b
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
  clickup: "https://app.clickup.com/t/z8pmx9mf1b"
  github: ""
---

# Comprehension — z8pmx9mf1b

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
| 1 | The spec calls the dashboard "correct on the wire and dishonest on screen". Give one of the three examples. (`spec.md > Business goal`) | (a) A device is shown as connected after the socket has closed; (b) **A message that left over SMS is reported as a WhatsApp message with a WhatsApp id**; (c) An account's device count includes devices the registry never loaded; (d) A refused request is reported as a network error | | |
| 2 | Why do three concerns share one ticket? (`plan.md > Approach`) | (a) Because they touch the same three files; (b) Because they share **one sentence** — *the screens must be honest about the account and about what you may do* — and two further candidates were **cut as scope creep** against that same test; (c) Because the phase must close in one ticket by convention; (d) Because each is too small to justify its own review round | | |
| 3 | What must the settings request body carry, and what happens otherwise? (`spec.md > REQ-3`) | (a) A string `"true"`/`"false"`, which the server coerces; (b) A **real JSON boolean** — a string, a number or an omitted field is refused and **nothing is written**, so no code path may produce one; (c) The full account object with the field changed; (d) A boolean plus the account id in the body, which the path already carries | | |
| 4 | What is shown while the current value is not yet known? (`spec.md > REQ-4`) | (a) The last known value from the cache; (b) A default of "off", which is the server's own default; (c) **No guessed state** — the switch must not present a value it does not have; (d) The switch is hidden entirely until the account list resolves | | |
| 5 | Which defect did all three lenses raise independently? (`plan.md`) | (a) The tab being reachable without the account-management permission; (b) **A successful write leaving the switch showing a stale value**; (c) The body being sent as a string; (d) The tab rendering before the account id was parsed from the route | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 shipped twelve source rules where the plan named eight. What was the reasoning? (`implement.md`) | (a) Four rules were added for the cut surfaces, in case they return; (b) Three of the eight were **doing two unrelated jobs each**, and splitting them was the difference between a failure message that **names the problem** and one that says "something in this list is wrong" — the per-row query hook separated from the per-row permission hook (different fixes), and the **memoised row** separated from both because it is a **performance** invariant, not a placement one; (c) The glob matched four more files than expected, so each needed its own rule; (d) The plan undercounted; no rule changed in substance | | |

- Score: **not taken.**
