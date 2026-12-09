---
ticket: z8pmx9m6pg
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/7
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6pg"
  github: ""
---

# Comprehension — z8pmx9m6pg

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
| 1 | Revision 1 placed the stage in a new package. Why does that not compile? (`plan.md > Where the stage lives`) | (a) Because a new package cannot declare a migration; (b) Because the stated reasoning is wrong — the send usecase **already imports** `infrastructure/whatsapp`, so that package **is** the one both callers reach and there is nothing to be "below"; the proposed shape specified an **import cycle**; (c) Because the agent bridge is in an internal package the new one cannot reach; (d) Because the gateway's HTTP client must be constructed before the WhatsApp client | | |
| 2 | What is the firing condition, and where does it come from? (`spec.md`, `plan.md`) | (a) Any non-nil error from the last WhatsApp attempt; (b) A timeout only, since other errors may have been accepted; (c) An outcome that **proves nothing reached WhatsApp** — reusing ticket 19's allowlist rather than deriving a second one, because a stage that fires on any failure is a **duplicate delivery**, not a rescue; (d) The account switch being on, plus a configured gateway | | |
| 3 | What does a deployment that never enables the feature experience? (`spec.md`) | (a) One extra debug line per message, which is negligible; (b) A single startup warning and nothing else; (c) **Bit-identical behaviour to today** — the switch defaults off and is independent of every other account and device; (d) An extra account read per send, amortised by the existing row cache | | |
| 4 | Where does the gateway credential live, and where may it never appear? (`spec.md > REQ-3`) | (a) In the account row, encrypted, and never in a response; (b) Entirely in the environment — and never in the database, a response, or a log line; (c) In the deployment's secret store, referenced by name from the account row; (d) In the environment, and echoed once at startup for operator confirmation | | |
| 5 | How many terminal points does the stage have, and where? (`plan.md > Approach`) | (a) One, shared by both paths through a common helper; (b) Three structural pre-send points on the operator path, and **one** terminal exit on the agent path after **both** attempts; (c) One per device in the sibling order, so each failure can escalate; (d) Two on each path — before and after the WhatsApp attempt | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | D-1 changed the unconfigured-gateway skip to log **nothing at all**, not even at debug. What forced it? (`implement.md`) | (a) A lint rule forbidding debug logs in `infrastructure/`; (b) An **existing** test — ticket 18's refusal-dedupe check, which counts debug lines — failed because the stage added one per message; that is the exact per-message-line-on-every-deployment problem the panel objected to, caught one level lower; (c) The logger was nil at that point, so any level would have crashed; (d) The reason string contained the recipient's number | | |
| 2 | D-2 added a logger fallback. Why is that a **production** defect rather than a test artifact? (`implement.md`) | (a) Because the package logger is assigned inside the WhatsApp DB initialiser, not at package initialisation — everything else in the package runs after that, but this stage is reached from the send usecase, which a caller can drive independently; a nil dereference would have **crashed the send the stage was called to rescue**; (b) Because the test harness stubs the logger and production does not; (c) Because the logger is per-device and the stage runs before a device is resolved; (d) Because the fallback is only needed under the purego build tag | | |

- Score: **not taken.**
