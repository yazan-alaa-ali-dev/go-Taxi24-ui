---
ticket: cu-z8pmx9kcv8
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
  clickup: "https://app.clickup.com/t/z8pmx9kcv8"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/4"
---

# Comprehension — cu-z8pmx9kcv8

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
| 1 | Finding `[P-1]` says NFR-1/AC-10 were unachievable before the plan changed. What was in the way? (`plan.md > Panel response`) | (a) `AgentSignatureValue` logged the computed signature at debug level; (b) `initEnvConfig` opens with `fmt.Println(viper.AllSettings())`, which dumps every viper key — including the new agent key, and already including `whatsapp_webhook_secret`, `chatwoot_api_token` and the `DB_URI` password; (c) `logAgentConfiguration()` was placed in `helpers.go`, which runs twice — once per server; (d) The README instructed operators to paste the key into `.env.example` | | |
| 2 | Why is the agent **URL** redacted in the startup line, not just the key? (`plan.md > [P-2]`; AC-10) | (a) Because a long URL would wrap the log line and hide the signing mode; (b) Because an endpoint routinely carries a token in userinfo or the query string, so printing it verbatim leaks the secret by another route; (c) Because the URL is derived from the key in signed mode; (d) Because `RedactURL` is needed anyway for the `<invalid-url>` case and reusing it is free | | |
| 3 | What does `AgentSignatureValue` do when the configured key is empty? (`plan.md > [P-3]`) | (a) It returns `ErrAgentKeyMissing` in **both** modes, because signing with an empty key produces a well-formed but forgeable `sha256=…`; (b) It returns the empty string in verbatim mode and an error only in signed mode; (c) It falls back to a process-lifetime random key so requests remain distinguishable; (d) It panics, since an unconfigured integration should never reach the signing path | | |
| 4 | The panel asked for the timeout to drop to 10–15 s and was declined. Why? (`plan.md > Declined`) | (a) Because the value is bound with `DurationVarP` and cannot be lowered below the viper guard; (b) Because 15 s is below the TCP keep-alive interval the gateway uses; (c) Because the peer is a generative model and §08 fixes the budget at 60–120 s — 15 s would time out **correct** replies; the reviewer's real concern (unbounded in-flight calls) belongs to ticket 06; (d) Because AC-1 fixes the default at 90 s and a spec change was out of scope | | |
| 5 | Why are `JIDToE164`/`E164ToJID` new functions rather than an extension of `NormalizePhoneE164`? (`plan.md > Approach`; AC-7) | (a) Because `NormalizePhoneE164` lives in a package `pkg/utils` may not import; (b) Because `NormalizePhoneE164` returns a bare `"+"` for `"@s.whatsapp.net"` — exactly the partial result AC-7 forbids — and it has four existing call sites whose behaviour must not shift; (c) Because the new helpers must be callable before `config` is initialised; (d) Because a single function cannot serve both conversion directions | | |
| 6 | Do the new helpers reject `@lid`, `@g.us` and `@newsletter`? (`plan.md > Behavioural detail`) | (a) No — a `@lid` user part is numeric but is not a phone number; the caller in ticket 06 already guards groups and broadcasts, and putting the policy in a format converter would hide it; (b) Yes — all three are rejected, returning `""`; (c) Yes for `@g.us` and `@newsletter`, no for `@lid`, which is a valid user domain; (d) No — because the server domain is stripped before the digit test, so the question never arises | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | One file was added that the plan did not list. Which, why, and what makes it acceptable under IM-4? (`implement.md > Deviations`) | (a) `src/cmd/helpers.go` — because the startup helper had to live beside the other cross-server wiring; (b) `src/cmd/root_test.go` — because `[P-1]` was explicit that TC-3 must not pass unverified, and both the startup line and the settings dump live in `package cmd`, so the assertion cannot be written from `pkg/utils`; it adds five tests and changes no production file; (c) `.env.example` — because AC-1 cannot be demonstrated without the five keys being present somewhere; (d) `src/pkg/utils/digest.go` — because `GetMessageDigestOrSignature` needed an exported wrapper | | |
| 2 | `go test` reported 24 failures. Why is that recorded as **no regression**? (`implement.md > Validation run`) | (a) Because all 24 are in packages this ticket does not touch, and packages are independent; (b) Because 24 were measured on a clean `main` worktree at `2f2bbb3` **and** 24 on this branch — the same number — and every package this ticket touches (`pkg/utils`, `cmd`) passes; (c) Because the failures are all `TestResolveDocumentMIME/Zip`, a documented Windows MIME difference; (d) Because the `go-source` profile treats pre-existing failures as warnings | | |
| 3 | How was NFR-1 ("the key never reaches the logs") actually evidenced? (`implement.md > Validation run`) | (a) By code review of every `logrus` call site in the changed files; (b) By the unit test on `RedactURL`, which proves query values are replaced; (c) By running the built binary with a real key in **both** the URL query string and `AGENT_WEBHOOK_KEY`, with `APP_DEBUG=true`, and confirming `grep -c "super-secret-key"` over the whole log is **0**; (d) By asserting that `redactedSettings()` marks every key whose name contains `key`, `secret`, `token`, `password`, `auth`, `uri` or `dsn` | | |

- Score: **not taken.**
