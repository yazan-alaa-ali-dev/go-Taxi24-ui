---
ticket: z8pmx9kzc9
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
  clickup: "https://app.clickup.com/t/z8pmx9kzc9"
  github: ""
---

# Comprehension — z8pmx9kzc9

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) generated **from the artifact under review**; recorded
> only at 100% (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Finding D1 replaced four flat fields with one value. What failure does that prevent, and **when**? (`plan.md > D1`) | (a) A nil client reaching the delivery step, which panics on `Store`; (b) Ticket 19 swapping the client to a sibling **without** swapping the transport — the gate would then validate the **arrival** device and send on the **sibling**, fail-open and silently; the failure is unreachable today and certain once ticket 19 ships; (c) The agent response overwriting the account id before delivery; (d) A stale row being reused across two inbound messages | | |
| 2 | Why is there a refusal both pre-flight **and** at the send exit? (`plan.md > Approach`; NFR-4) | (a) The pre-flight covers `auto_reply.go` and the exit gate covers the agent path; (b) The pre-flight avoids burning a paid agent call on a device that can never deliver; the **exit gate** is the guarantee, because it sits at the one place the reply is actually sent, so a ticket-19 candidate passes through it by construction rather than by remembering to call it; (c) The exit gate is an optimisation and the pre-flight is the guarantee; (d) SQLite's staleness window requires re-checking after the agent call | | |
| 3 | Why must the gate read the `transport` column rather than the identifier? (`spec.md > AC-5`) | (a) Because the JID is normalised by `NormalizeJIDFromLID` before the gate sees it; (b) Because a Meta number is stored with a **synthetic `@s.whatsapp.net` JID** that is syntactically indistinguishable from a real one — a shape check is the wrong test and looks right; (c) Because the column is indexed and the JID is not; (d) Because the identifier is absent for a device that has never connected | | |
| 4 | Finding P-2 proposed a test for the UI half of AC-6 and was declined. Why? (`plan.md > Panel response`) | (a) Because the device layer is out of scope under CON-2; (b) Because the proposed test is a **tautology** — it passes today unchanged and passes identically for `whatsmeow` — so it would have recorded a **false pass**; source review plus a stated limit replaced it; (c) Because no `meta_cloud` row can exist, so the test could not be seeded; (d) Because `deriveState` is in a package the test binary cannot import | | |
| 5 | The AC-2 read baseline is described as a **pair**, not a number. What is the pair? (`plan.md > Step 1`) | (a) One read per seam, so 1 and 1; (b) 1 when the JID row resolves, and 2 when it carries no `webhook_url` **and** a session id resolves; (c) 0 on the green path and 1 on the fallback; (d) 2 before the agent call and 1 after it | | |
| 6 | Why is the ticket's original TC-5 wording ("no read is performed at all") corrected? (`spec.md > TC-5`) | (a) Because the empty-reply branch still calls `SetMessageDebug`, which is a read; (b) Because the row read **precedes** the agent call, so one read has already happened before any reply exists — the criterion is restated as "no read is added **after** the response arrives"; (c) Because the count is per inbound message, not per reply; (d) Because `NormalizeJIDFromLID` performs a whatsmeow-store lookup that was uncounted | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Why could the existing `agentRepoSpy` not serve the differential test? (`implement.md > D-1`) | (a) Because it is in a package the new test file cannot import; (b) Because it overrides only `SetMessageDebug`, so the **successful** half panics on `StoreSentMessageWithContext` through its nil embedded interface — a new spy covering both writes was added, which also made a new assertion possible: a refused device stores **nothing**; (c) Because it records calls in a map that is not goroutine-safe; (d) Because it asserts on the old `deliverAgentReplyArgs` shape | | |
| 2 | The test target carries an empty client rather than `nil`. Why was the fix put in the test and not in production code? (`implement.md > D-2`) | (a) Because a nil check would have cost an allocation on the hot path; (b) Because production cannot reach the delivery step with a nil client — the caller returns early on `client == nil` — so the delivery step is entitled to assume one, and a nil guard would be **test scaffolding pushed into production code**; (c) Because the gate runs before the client is dereferenced anyway; (d) Because `whatsmeow.Client` has no usable zero value, so the test had to construct one regardless | | |
| 3 | The plan said the signature change would break no build because the literals are keyed. Where was that wrong? (`implement.md > D-3`) | (a) For `deliverAgentReplyArgs`, whose field was renamed rather than retyped; (b) For `buildAgentRequest`, whose **final parameter changed type** — each call site now wraps its record in the extracted helper, preserving the original assertion exactly and additionally covering the new function; (c) For the refusal-reason constant, which is untyped; (d) It was not wrong; the breakage came from the new test file only | | |

- Score: **not taken.**
