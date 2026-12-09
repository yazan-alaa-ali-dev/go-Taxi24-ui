---
ticket: cu-z8pmx9kcv9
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
  clickup: "https://app.clickup.com/t/z8pmx9kcv9"
  github: ""
---

# Comprehension — cu-z8pmx9kcv9

> Single-owner gate control (ADR-009 / CG-1..CG-4). At each gate the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**. The gate records its decision **only if 100% of answers are
> correct** (CG-4). Each question's options are listed **alphabetically** — the
> correct answer's position must carry no signal.
>
> **Backfilled record (2026-09-19).** This ticket was delivered without the
> staged gate commands, so the comprehension check was never taken. The questions
> below are generated from the real artifacts (`plan.md` + `spec.md` for the
> review gate; `implement.md` + `spec.md` for the verify gate), exactly as CG-2
> requires — but the **Owner's answer** column is deliberately empty, and the
> correct option is not marked. An answer written by anyone other than the owner
> is not a comprehension check; it is the thing the check exists to prevent.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Why could the existing `submitWebhook` path not carry the agent call? (`spec.md > Business Goal`) | (a) It is fire-and-forget, checks only the HTTP status and **discards the response body** — which is where `{reply, metadata_debug}` lives — and its 10s budget with five retries would produce several different answers to one question; (b) It is registered on a middleware group the event handler cannot reach; (c) It does not support the `X-Agent-Signature` header shape ticket 05 produces; (d) It forwards to every configured webhook, so the agent would receive unrelated traffic | | |
| 2 | Finding `[P-1]` changed the plan's context handling. What was the defect, and why was it serious? (`plan.md > Panel response`) | (a) The context was derived from `context.Background()`, losing the device, so the reply left on the wrong client; (b) One 90s context covered the call **and** the send **and** both storage writes — so in the **common** "the AI took 80s" case the reply would fail to send on an exhausted deadline; (c) The context was never cancelled, so a hung agent leaked a goroutine per message; (d) `AgentTimeout` was read once at process start, so changing it required a rebuild | | |
| 3 | Finding `[P-9]` moved where a gate slot is acquired. Why does the position matter? (`plan.md > Panel response`) | (a) Acquiring it inside the goroutine bounds HTTP calls but **not goroutines**, restoring the exact growth the bound exists to prevent; (b) Acquiring it inside the goroutine would deadlock, since the gate mutex is already held by the event handler; (c) Acquiring it before `go` lets the guards be skipped entirely, which is cheaper; (d) Acquiring it after `go` would make the per-chat limit process-wide rather than per chat | | |
| 4 | Why does `CheckRedirect: http.ErrUseLastResponse` matter for security here? (`plan.md > [P-4]`) | (a) Because a redirect chain would exceed the 90s budget before the agent answers; (b) Because Go's client follows redirects and would forward `X-Agent-Signature` to the new host — a hostile endpoint could `302` to an attacker, stealing the raw key when signing is off, or to an internal metadata address; (c) Because the omni API returns `302` on a throttled request and it must be treated as success; (d) Because following a redirect would re-POST the body, double-charging the agent | | |
| 5 | `IsFromMe` is not the only loop guard. What else is skipped, and why is `IsFromMe` insufficient? (`plan.md > [P-17]`; AC-9) | (a) Nothing else — `IsFromMe` covers every echo of the bridge's own reply; (b) Group, broadcast and status messages, because they are not addressed to the device; (c) A sender that is itself a paired device on this server — because `IsFromMe` alone does not stop **two local devices** messaging each other into an unbounded paid loop; (d) Any sender whose E.164 conversion returns `""`, since a bogus identity would key an endless new session | | |
| 6 | Why is the device id passed to `SetMessageDebug` explicitly, when a device-scoped wrapper already fills one? (`plan.md > [P-7]`; AC-7) | (a) Because the wrapper's id is the **AD JID** while `StoreSentMessageWithContext` keys the message row on the **non-AD** JID, and `message_debug`'s primary key is `(device_id, message_id)` — so the row would be written but never found; (b) Because the wrapper is not reachable from `infrastructure/whatsapp`; (c) Because the wrapper resolves its id from `ClientFromContext`, which falls back to the global client; (d) Because passing it explicitly is the only way to satisfy the `device_id` column's NOT NULL constraint | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | `go test ./...` reported **67** failures. Why is that recorded as no regression, and what does it correct? (`implement.md > Validation run`) | (a) 67 were measured in a clean `git worktree` at `main` (`2f2bbb3`) **and** on this branch, identical per package — and it corrects ticket 05's "24", which was the count for two packages only, not the whole module; (b) 67 is below the profile's tolerance threshold for pre-existing failures; (c) The 67 are all in `infrastructure/chatstorage`, which this ticket does not touch; (d) 43 of the 67 are new but expected, since the bridge adds sqlite-backed tests that need cgo | | |
| 2 | What does `sanitizeAgentReply` do with a reply that exceeds the rune cap? (`implement.md > [P-5]`; AC-13) | (a) It truncates to the cap and appends an ellipsis; (b) It **drops** the reply with a log, rather than silently truncating it; (c) It sends the first chunk and queues the rest as a follow-up message; (d) It strips control characters and lets the length through, since WhatsApp fragments long messages itself | | |
| 3 | `sanitizeAgentReply` strips control characters but keeps two. Which, and why? (`implement.md > Structure`) | (a) `\r` and `\n`, because WhatsApp requires CRLF line endings; (b) `\n` and `\t`, because they are legitimate formatting in a model's answer while the rest are not; (c) `\0` and `\x1b`, because the store rejects the others; (d) None are kept — all control characters are stripped, and the doc comment records that as a known limitation | | |

- Score: **not taken.**
