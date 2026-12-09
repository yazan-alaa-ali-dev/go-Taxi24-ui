---
ticket: z8pmx9kzc8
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
  clickup: "https://app.clickup.com/t/z8pmx9kzc8"
  github: ""
---

# Comprehension — z8pmx9kzc8

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) generated **from the artifact under review**; the gate
> records its decision only at 100% (CG-4). Options are alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked — an answer written by anyone but the owner is the
> thing this check exists to prevent.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | All three lenses found the same defect in revision 1. What was it? (`plan.md > Panel response`) | (a) The two fields were added to `agentResponse` instead of `agentRequest`; (b) The usable-`webhook_url` gate stayed on a function that now returns the row, so `account_id` would be `""` for **every** device on the global `WHATSAPP_WEBHOOK` fallback — the majority deployment and the exact case the ticket exists to serve; (c) The row was resolved before the `phone == ""` early return, so skipped messages paid a read; (d) The payload map was mutated inside the Chatwoot goroutine | | |
| 2 | Why could the gate not simply be deleted? (`plan.md > Approach`; SEN2) | (a) Because `webhookConfigFromRecord` would then return a non-pointer and break the callers; (b) Because `isEventWhitelistedForDevice` switches from the global whitelist to the **device** whitelist on a non-nil config — so a row with `webhook_events` set but no `webhook_url` would **silently stop forwarding events delivered today**; (c) Because the global fallback list is only consulted when the config is nil, so a non-nil config would skip it; (d) Because the gate is what prevents a nil-pointer dereference on `*WebhookURL` | | |
| 3 | What changes about the session-id fallback's query, and what had to be fixed first? (`plan.md > Approach`) | (a) It becomes a join across `devices` and `accounts`, requiring migration 62; (b) It becomes `GetDeviceRecord(sessionID)` — the **same single PK seek**, returning the whole row — but that function's explicit `SELECT` list omits the webhook columns although `DeviceRecord` declares them, so the type quietly lies; (c) It is removed entirely, since the JID path now always resolves a row; (d) It gains a `COALESCE` on the boolean column, which is where the two engines disagree | | |
| 4 | Correction PERF1 overturned a premise from the ticket's own research. Which? (`plan.md > Panel response`) | (a) That `GetDeviceRecordByJID` guesses a sibling when two companion slots match; (b) That the forward path runs on the whatsmeow event thread — it runs in a **detached per-event goroutine** with its own 30s context, so AC-6's honest reason is "don't add work to a per-event goroutine", not "don't block the socket"; (c) That both seams are PK seeks — one is an index scan; (d) That `docs/webhook-payload.md` is the only consumer surface | | |
| 5 | Correction SEC2 called a revision-1 claim "worse than none". What was the claim, and what is true? (`plan.md > Panel response`) | (a) That signing removes replay — in fact `AgentSignatureValue` covers the **body alone** with no timestamp or nonce, so a captured request stays replayable; what signing removes is **key disclosure to every destination**; (b) That the global key is per-device — in fact it is shared, so disclosure is total; (c) That `transport` is validated on write — in fact only on read; (d) That `account_id` stays inside the deployment — in fact it reaches the global fallback list | | |
| 6 | Finding SEC3 was adopted and then overridden. By whom, and on what grounds? (`spec.md > AC-10`; `plan.md`) | (a) By the performance lens, because the conditional cost a branch on the hot path; (b) By the **owner**, because signing is switched off deliberately as a *testing* configuration and withholding data from that configuration defeats its purpose — the mitigation is operational, not conditional; (c) By the senior lens, because `omitempty` made the omission indistinguishable from an empty account; (d) It was not overridden; the fail-closed rule ships | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation D-2 removed `omitempty` from the two `agentRequest` fields. Why? (`implement.md`) | (a) Because Go's encoder cannot apply `omitempty` to a string field on a struct with `db` tags; (b) Because with the fail-closed rule gone, `omitempty` would make an empty `account_id` vanish — contradicting the webhook semantics where `""` means "no account" and is written explicitly; (c) Because the agent rejects requests with absent fields; (d) Because `omitempty` would have made the key-set assertion in AC-2 fail | | |
| 2 | `-race` was part of the plan's validation and was not run. How was AC-7 proved instead, and why is that recorded as stronger? (`implement.md > D-4`) | (a) By a mutex assertion inside `addWebhookAccountRouting`; (b) By running the suite 1000 times with `-count=1000` to surface the race statistically; (c) Deterministically: `forwardToWebhooks` runs synchronously **before** `go forwardToChatwoot(...)`, so the keys being present at submit time means they were written before that goroutine existed — moving the injection below the `go` statement makes the test **fail, not flake**, a stronger guard than a detector that only trips when the scheduler cooperates; (d) It was skipped and recorded as unverified | | |
| 3 | `src/cmd/root_test.go` was listed in "Files to change" and left untouched. Is that a scope violation? (`implement.md > D-3`) | (a) No — placing the new line after the `utils.AgentEnabled()` early return means the function stays silent when the bridge is disabled, so the existing test passes unmodified; the file is listed and left untouched, which is the safe direction; (b) Yes — it is recorded as an IM-4 deviation and accepted; (c) No — the file was deleted and its tests moved into `root_agent_test.go`; (d) Yes — the test was updated but the diff was reverted before publishing | | |

- Score: **not taken.**
