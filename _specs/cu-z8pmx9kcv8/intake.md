---
ticket: cu-z8pmx9kcv8
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv8"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/4"
---

# Intake — 05 · Add agent configuration and phone format helpers

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-18.

## Ticket Reference

| Field   | Value                                               |
| ------- | --------------------------------------------------- |
| Slug    | `cu-z8pmx9kcv8`                                     |
| Title   | 05 · Add agent configuration and phone format helpers |
| Owner   | developer                                           |
| Created | 2026-08-18                                          |
| ClickUp | https://app.clickup.com/t/z8pmx9kcv8                |

> **Execution order:** 05 of 15 · **Depends on:** — · **Blocks:** 06, 08
> **Reference:** `gowa-study-ar.html` §08

## Goal

Build, once, the three things the omni AI agent integration needs — **where** the
agent is, **how** to authenticate to it, and the **phone-format conversion**
between the WhatsApp JID world and the E.164 world the agent API speaks — so that
tickets 06 (the message bridge) and 08 (the dashboard proxy) add behaviour
instead of each re-deciding configuration.

## User story

> As **the SYSTEM**, I want to **configure the omni AI endpoint, its
> authentication header and the signing mode from the environment**, so that
> **the integration can run today with a plain shared key and switch to HMAC
> signing later by flipping one value instead of rewriting code**.

## Scope as qualified

Three additive pieces and nothing else: five settings with CLI flags and
environment bindings; one signing seam that produces the outbound header value
from a request body; and two phone conversions beside the ones the service
already owns. **No outbound HTTP call, no event-handler wiring, no REST route** —
those belong to 06 and 08.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No.** The deliverable is confined to `src/config/`, `src/cmd/`,
`src/pkg/utils/` and `README.md`. No **deployment runtime file**
(`docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the
three GitHub workflow files) is in scope — CLAUDE.md hard stop.

`.env.example` is **deliberately excluded** as well, though it is not a runtime
file: it carries unrelated uncommitted edits in this working tree, and staging it
would drag them into this ticket's commit. Adding the five keys there is carried
as a follow-up for ticket 06.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **What is the default for the shared key?**
   **Answer: the empty string, not the study document's `test-key-123`.** A
   default key is a shared secret shipped inside the binary.

2. **What happens when the agent is not configured at all?**
   **Answer: nothing at all.** An empty `AGENT_WEBHOOK_URL` is the disabled
   state: the service starts normally, nothing validates it, no error is
   reported, and only a `Debug` line is emitted. An optional integration must
   never become a new startup dependency or a new failure mode (AC-6, NFR-2).

3. **Is the signing mode read once at process start, or per request?**
   **Answer: per request.** The mode is a deployment decision, not a
   compile-time one, so the whole flip lives in one `if` inside one function
   (AC-9, NFR-4).

4. **Should the two new phone conversions be folded into the existing
   `NormalizePhoneE164`?**
   **Answer: no.** That function returns a bare `"+"` for `"@s.whatsapp.net"` —
   precisely the partial result AC-7 forbids — and it has four existing call
   sites whose behaviour must not shift.

5. **Does the signing seam filter WhatsApp server domains (`@lid`, `@g.us`,
   `@newsletter`)?**
   **Answer: no — and that is a decision, not an omission.** A `@lid` user part
   is numeric but is not a phone number; the caller in ticket 06 already guards
   groups and broadcasts, and putting the policy inside a format converter would
   hide it. Documented on the function so 06 makes the choice explicitly.

6. **Is a second header used for signed mode?**
   **Answer: no.** AC-1/AC-2/AC-3 define **one** configured header carrying both
   modes, and the omni contract in §08 names it. Changing the wire shape
   unilaterally would break the agreed integration.

## Readiness Status

`READY`
