---
ticket: cu-z8pmx9kcvb
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/8             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvb"
  github: ""
---

# Comprehension — cu-z8pmx9kcvb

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
| 1 | Why must the dashboard not call the omni toggle directly, and why does HMAC not fix it? (`spec.md > Business Goal`) | (a) A browser-side call puts the shared secret in the JavaScript bundle where devtools can read it — and the exposure **survives** the move to HMAC, because the same secret is what signs; (b) Because CORS would block the `X-Agent-Signature` header; (c) Because the omni API requires a device-scoped `X-Device-Id` a browser cannot supply; (d) Because HMAC needs the raw body, which the browser cannot reproduce byte-exactly after serialisation | | |
| 2 | The panel recommended ozzo's `is.E164`. Why was the recommendation adopted but its mechanism corrected? (`plan.md > [P-2]`; AC-7) | (a) Because `is.E164` is not exported from ozzo v4.3.0 and had to be reimplemented; (b) Because ozzo v4.3.0's rule is `^\+?[1-9]\d{1,14}$` — the plus is **optional**, so `963938113282` would pass the very check AC-7 exists to fail; the rule is `is.E164` **plus** an explicit leading-`+` check; (c) Because `is.E164` rejects numbers longer than 14 digits, which some regions exceed; (d) Because ozzo validates before binding, so the field would always be empty | | |
| 3 | Finding `[P-5]` says the ticket's "admin-only" premise was unenforced. What was actually true, and what was done? (`plan.md > Panel response`) | (a) Basic auth is installed only when a credential is configured, and the default is none — so the handler now refuses with 503 while no credential is configured, and startup says so once; (b) The route was registered outside `registerDeviceScopedRoutes`, so no middleware applied at all; (c) The premise held, but only for deployments using the Docker image; the plan added a warning for source builds; (d) Basic auth applied, but `DeviceMiddleware` ran first and answered 400 before authentication | | |
| 4 | Why is `MaxConnsPerHost` described as "not backpressure"? (`plan.md > [P-9]`) | (a) Because Go's transport **queues** the caller rather than refusing, so a slow upstream accumulates handler goroutines; (b) Because it counts idle connections, not active ones; (c) Because it applies per transport, and two transports target the same host; (d) Because Fiber's own connection pool sits in front of it and is unbounded | | |
| 5 | AC-6 requires the upstream body "unmodified". Why is `map[string]any` insufficient? (`plan.md > [P-11]`) | (a) Because `map[string]any` cannot represent a JSON array at the top level; (b) Because re-marshalling coerces numbers to `float64` and reorders keys — while a typed DTO drops unknown fields; neither is "unmodified"; (c) Because the upstream may return a body that is not an object, which `map[string]any` rejects; (d) Because `utils.ResponseData.Results` is typed `any` and cannot hold a map | | |
| 6 | The plan declines to build this on ticket 06's `callAgent`. Why? (`plan.md > Approach`) | (a) Because `callAgent` is unexported, lives in `infrastructure/whatsapp`, is shaped around the bridge's own DTO pair, and is entered from a detached goroutine under a gate that exists to bound **inbound message** volume — widening it would couple two unrelated call sites and force ticket 06's file open (IM-4); (b) Because `callAgent` does not support the `#debug on` command string; (c) Because `callAgent` signs with HMAC unconditionally, which this endpoint must not do; (d) Because ticket 06 is not yet merged, so its code is unavailable on this branch | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Two of the three deviations share one root cause in ozzo. What is it? (`implement.md > Deviations 1-2`) | (a) ozzo evaluates rules in declaration order, so the leading-`+` rule ran before `Required`; (b) ozzo's `Required` inspects the **pointed-to** value (so `enabled: false` was rejected as blank) while ozzo **skips empty values** (so `Min(1)` silently passed `ttl_minutes: 0`) — the same treatment of "empty" breaking both directions; (c) ozzo does not support pointer fields, so both rules were no-ops; (d) ozzo's error codes are dynamic, which the fixed-code error package could not carry | | |
| 2 | The pass-through assertion had to be rewritten. What would the original have proved? (`implement.md > Deviations 3`) | (a) Nothing — it would have failed while the handler was correct, because decoding into `utils.ResponseData` yields a `map[string]any` and re-marshalling **the test's own copy** reorders keys and rounds `9007199254740993` to `…92`; (b) That the handler dropped unknown fields, which it did until `json.RawMessage` was adopted; (c) That the upstream body was valid JSON, which was already covered by AC-11; (d) That `Results` preserved integer precision, which is what AC-6 actually requires | | |
| 3 | Why does `agent_test.go` assert on logrus's own test hook rather than a string sink? (`implement.md > Deviations`) | (a) Because a sink captures the **text formatter's** output, in which every `%q` is escaped a second time — the assertions would have been testing the formatter rather than the handler; (b) Because a string sink is not goroutine-safe and the handler logs from the semaphore's goroutine; (c) Because the hook is the only way to read entries written at `Info` level; (d) Because a sink would also capture the startup lines, making the assertions order-dependent | | |

- Score: **not taken.**
