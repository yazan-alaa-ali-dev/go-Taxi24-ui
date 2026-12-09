---
ticket: cu-z8pmx9kcvb
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvb"
  github: ""
---

# Intake — 08 · Add the debug mode toggle proxy endpoint

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-18.

## Ticket Reference

| Field   | Value                                          |
| ------- | ---------------------------------------------- |
| Slug    | `cu-z8pmx9kcvb`                                |
| Title   | 08 · Add the debug mode toggle proxy endpoint  |
| Owner   | developer                                      |
| Created | 2026-08-18                                     |
| ClickUp | https://app.clickup.com/t/z8pmx9kcvb           |

> **Execution order:** 08 of 15 · **Depends on:** 05, 06 · **Blocks:** 12
> **Reference:** `gowa-study-ar.html` §09

## Goal

Let an admin turn the omni debug mode on for **one** customer's phone number,
collect the diagnostic detail for that conversation, and turn it back off —
**without the shared agent secret ever reaching a browser**.

The omni API already exposes the switch, but reaching it requires the shared
secret in the `X-Agent-Signature` header. A browser-side call would put that
secret in the JavaScript bundle, readable by anyone with devtools — and the
exposure **survives** the planned move to HMAC, because the same secret is what
signs. So GOWA proxies the call server-side and reuses ticket 05's signing
helper, leaving exactly one place in the codebase that decides what goes in that
header.

## User story

> As **an ADMIN**, I want to **turn the omni debug mode on or off for a specific
> phone number from our own API**, so that **I can collect diagnostic detail for
> one customer conversation without pasting the shared agent secret into a
> browser**.

## Scope as qualified

One endpoint — a **thin, stateless proxy**. One request in, one signed request
out, the upstream body handed back byte for byte. It owns no state, caches
nothing and retries nothing.

This is the third of four omni pieces: 03/05 fixed the contract, 06 built the
bridge that produces the diagnostics, this ticket exposes the switch that turns
them on, and 12 builds the UI on top of it.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No.** Nothing under `docker-compose.yml`, `docker/golang.Dockerfile`,
`docker/entrypoint.sh` or the three workflow YAMLs is in scope.

**Dependency note carried forward:** ticket 05's signing helper and ticket 06's
agent conventions are hard dependencies and are **not on `main`**. The branch is
cut from `ticket/cu-z8pmx9kcv9` (ticket 06, PR #5) and the PR targets that branch.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Does GOWA store whether debug is on?**
   **Answer: no.** The omni API owns the TTL, so a local copy would silently
   diverge the moment the TTL expired (§09). No state, no cache, no
   reconciliation — and consequently no read endpoint either.

2. **Where does the upstream URL come from?**
   **Answer: server configuration, never the request.** A caller-supplied URL
   would turn the endpoint into an SSRF primitive that signs its own requests.

3. **Is the upstream response body reshaped?**
   **Answer: returned unmodified**, including any field the documented
   `{phone, enabled, expires_at}` shape does not name (REQ-5, AC-6).

4. **Is the signing logic duplicated for this call?**
   **Answer: no — `utils.AgentSignatureValue` is reused verbatim.** It already
   switches between raw key and `sha256=<hmac>` per call, and already refuses to
   sign under an empty key. Calling it is the whole of REQ-4.

5. **Is this built as an extension of ticket 06's `callAgent`?**
   **Answer: no.** That function is unexported, lives in
   `infrastructure/whatsapp`, is shaped around the bridge's request/response
   pair, and is entered from a detached goroutine under a gate that exists to
   bound *inbound message* volume. Widening it would couple two unrelated call
   sites and force ticket 06's file open again. The one thing that must not fork
   — the signing helper — is shared.

6. **What happens when the toggle URL is unconfigured?**
   **Answer: a structured "not configured" error, and no dial-out** — and no
   other route changes behaviour (NFR-4, AC-15).

7. **Is an upstream failure ever reported as success?**
   **Answer: never.** A timeout, a non-2xx status, or a body that is not valid
   JSON is surfaced as a structured error carrying a code that names the failure
   — not as a 200 with an empty result (REQ-7).

## Readiness Status

`READY`
