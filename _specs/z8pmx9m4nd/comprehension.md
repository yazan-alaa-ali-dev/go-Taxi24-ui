---
ticket: z8pmx9m4nd
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m4nd"
  github: ""
---

# Comprehension — z8pmx9m4nd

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
| 1 | Revision 1's timeout model was found defective by two lenses from opposite directions. What would it have shipped? (`plan.md > The timeout model`) | (a) A chain whose ceiling was the **sum** of the per-provider budgets, so a webhook consumer could wait three times the stated maximum; (b) A failover that works for a vendor returning `401` and does **not** work for a vendor that **hangs** — because a hung primary consumes the whole ceiling and providers 2 and 3 are never started; (c) A chain that retried the primary before advancing, billing it twice; (d) A per-attempt budget with no floor, so the last provider got microseconds | | |
| 2 | What replaced it? (`plan.md`; `implement.md > Panel findings`) | (a) A fixed budget per provider with the ceiling removed; (b) Parallel attempts, taking the first response; (c) **Proportional budgets** — the ceiling stays fixed and each attempt gets `min(providerTimeout, remaining/(n-i))`; (d) A circuit breaker that skips a provider that hung on the previous message | | |
| 3 | The research finding rejected all three mechanisms the ticket proposed. What was it, and which one property mattered most? (`plan.md > The research finding`) | (a) That Hamsa supports a WebSocket STT endpoint, which removes the handshake cost; (b) That the batch API accepts a `data:` URL, so no media need be hosted; (c) That a **documented Realtime HTTP API** takes the bytes inside the request and returns the text in the response — so the customer's recording is **never placed at any URL**, the final `transcript_status` is preserved, and no new endpoint exists; (d) That the job API exposes an undocumented polling endpoint with sub-second latency | | |
| 4 | Why is `Reason` built as a pure lookup? (`plan.md`; `implement.md`) | (a) Because string formatting allocated on the hot path; (b) Because the operator-facing string crosses a trust boundary — assembled from a registry name, a fixed sentence per kind and a provider constant, a vendor body cannot forge a status line into it; (c) Because each provider would otherwise need its own translation table; (d) Because the audit line must be parseable by the log shipper | | |
| 5 | Why is provider state resolved **live** rather than snapshotted at configure time? (`implement.md > Panel findings`) | (a) Because an operator may change the chain without a restart; (b) Because a snapshot would report "disabled" in the existing transcription tests, which mutate the config directly and **never run a startup path**; (c) Because the registry holds credentials that must not persist in memory; (d) Because the chain order is re-read per message to honour priority changes | | |
| 6 | A provider named in the chain has no credentials, and another name is unknown. What happens in each case? (`spec.md > REQ-9, REQ-10`) | (a) Both are skipped with one startup warning each; (b) Both stop the process at startup, naming the offending entry; (c) The credential-less one is **skipped with one startup warning**; the unknown one **stops the process at startup** naming the entry; (d) The credential-less one fails per message; the unknown one is skipped silently | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 2 added a clamp the plan did not describe. What was the bug, and how was it found? (`implement.md`) | (a) The floor could exceed what the ceiling had left, so a provider could be promised **more time than existed** — found by a failing test, not by reading; (b) The remaining budget was recomputed from the wall clock rather than the context, drifting under load; (c) The last provider received the whole remainder, starving nothing but breaking the stated ceiling; (d) The clamp was needed because `minAttemptBudget` became a `var` | | |
| 2 | Deviation 3 split the startup logging function rather than rewriting it. Why? (`implement.md`) | (a) Because the chain report needed to run before configuration was parsed; (b) Because ticket 07's ElevenLabs diagnostics (base-URL validity, plaintext refusal, proxy usability, language pinning) had to survive intact — dropping them would be a **silent regression in an area this ticket is meant to leave alone**; (c) Because the function exceeded the package's line limit; (d) Because the chain report must not log when the chain is empty | | |
| 3 | Deviation 5 collapses a duplicate chain entry. Which requirement does that protect? (`implement.md`) | (a) REQ-11 — an unconfigured chain must be silent; (b) REQ-15 — the first provider returning text stops the chain; (c) REQ-16 — each provider is attempted at most once and never re-entered, so `hamsa,hamsa` must not bill one vendor twice for a single message; (d) REQ-21 — the operator-visible ceiling would otherwise be exceeded | | |

- Score: **not taken.**
