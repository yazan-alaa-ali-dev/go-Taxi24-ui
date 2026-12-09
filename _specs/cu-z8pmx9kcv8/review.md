---
ticket: cu-z8pmx9kcv8
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcv8"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/4"
---

# Review — cu-z8pmx9kcv8

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses were consulted on the plan **before any code was
> written**, and every finding is answered in `plan.md > Panel response`. This
> file consolidates that real event into the review-gate shape. It does **not**
> claim a staged gate ran, and it does not claim the comprehension check was
> taken — see `comprehension.md`, where the questions are recorded as **not yet
> answered**.

## Review Scope

`spec.md` (10 acceptance criteria, 4 test cases, 7 functional and 4
non-functional requirements) and `plan.md` **revision 2**, plus the source files
named in "Files to change". The advisory panel ran read-only over **revision 1**;
revision 2 is the artifact its findings produced.

Branch `ticket/cu-z8pmx9kcv8`, cut from `main` at `2f2bbb3`. Position in the
chain: 05 of 15, depends on nothing, blocks 06 and 08.

## Plan Summary

Three additive pieces, each following a pattern the repository already uses, so
tickets 06 and 08 find a finished seam instead of a decision.

**Configuration:** five package-level settings in `src/config/settings.go`, each
with a persistent cobra flag and a viper binding — byte-for-byte the shape used
by the Chatwoot and webhook settings beside them. `AgentWebhookURL` defaults to
`""`, which **is** the disabled state; the key defaults to `""` rather than the
study document's `test-key-123`, so a shared secret can never ship in the binary.

**One signing seam:** a new `AgentSignatureValue(body []byte) (string, error)`
that reads `config.AgentWebhookSign` on **every call** and returns either the key
verbatim or `"sha256=" + GetMessageDigestOrSignature(body, key)`. The whole flip
lives in one `if` inside one function, so enabling HMAC later is an environment
change, and the digest primitive is reused rather than re-implemented.

**Phone helpers:** `JIDToE164` and `E164ToJID` added beside the existing phone
vocabulary, deliberately **not** folded into `NormalizePhoneE164` — which returns
a bare `"+"` for `"@s.whatsapp.net"`, precisely the partial result AC-7 forbids,
and has four call sites whose behaviour must not shift.

## Risks

- **The ticket is inert but the surface it prepares is not.** The signature
  covers the body only, so a captured request is replayable; and a receiver that
  accepts *either* mode creates a downgrade path. Both are contract properties
  ticket 06 must carry to the omni team, recorded on the function's doc comment.
- **A 90 s budget with one goroutine per inbound message is unbounded
  concurrency.** Real, but it belongs to the caller; carried as an explicit
  requirement on ticket 06.
- **Plain-key mode is the default and is only safe over TLS.** Mitigated by a
  startup warning on a non-`https` scheme and a README statement, not by
  refusing to run.
- **`.env.example` is left stale** for the duration, because it carries unrelated
  uncommitted edits. Deferred to 06 rather than staged silently.

## Assumptions

- `pkg/utils` may read `config` — already true of `general.go` and `whatsapp.go`,
  so no new dependency edge is created.
- `initApp` runs exactly once for both the REST and MCP servers via
  `cobra.OnInitialize`, so one startup log line there serves both.
- The agent settings are init-only; if ticket 08 ever needs runtime mutation it
  must move to `sync/atomic` rather than lock a per-message read.

## Open Questions

- None blocking. Three items are deliberately deferred to ticket 06 rather than
  decided here: the `.env.example` block, concurrency bounding, and raising the
  timestamp/nonce question with the omni team.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding list is in `plan.md > Panel response`.

**Five majors adopted, nine minors adopted, four declined with reasons.**

The round's decisive finding is `[P-1]`, from the senior lens, and it is the kind
a plan review exists to catch: `initEnvConfig` opens with
`fmt.Println(viper.AllSettings())`, which dumps **every** viper key to stdout on
every start. NFR-1 and AC-10 were therefore **unachievable** as the plan stood —
and the line was already leaking `whatsapp_webhook_secret`, `chatwoot_api_token`
and the `DB_URI` password before this ticket existed. Redacting the dump in place
brought the ticket's own criterion into reach and closed three pre-existing leaks
as a side effect, without adding a file to the change set.

The other four majors each closed a path by which the new key could escape or be
forged:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-2]` | security | The startup line must not print the agent URL verbatim — an endpoint routinely carries a token in userinfo or the query string | A unit-tested `RedactURL` that drops userinfo, replaces every query value, drops the fragment, and answers `<invalid-url>` rather than echoing an unparseable value. This is also the testable form of TC-3 |
| `[P-3]` | security | Signing with an empty key yields a well-formed, **forgeable** `sha256=…` | `ErrAgentKeyMissing` returned in **both** modes; startup logs an error when the URL is set and the key is not. The sentinel's text interpolates neither key nor body |
| `[P-4]` | security | A non-`https` endpoint with a verbatim key leaks the secret on every message | One startup `Warn` on a non-`https` scheme, and a README statement that plain-key mode requires TLS |
| `[P-5]` | performance | The timeout default was unstated | `90 * time.Second`, `DurationVarP` + the `GetDuration > 0` guard, with its rationale recorded on the setting |

Among the minors, two shaped the design rather than hardening it: `[P-6]` moved
the startup helper into `root.go` beside `initApp` (which already runs once for
both servers), dropping `helpers.go` from the file list entirely; and `[P-7]`
built `E164ToJID` from the existing `CleanPhoneForWhatsApp` + `WhatsappTypeUser`
instead of letting it become a **third** phone→JID variant — naming the
`chatwootLinkChatJID` twin in the doc comment and deliberately leaving it alone.

**Four declined**, each with a reason:

1. **Drop the timeout to 10–15 s** (performance). The peer is a generative model
   and §08 fixes the budget at 60–120 s precisely because a reply routinely takes
   tens of seconds — 15 s would time out **correct** replies. The reviewer's real
   concern (unbounded in-flight calls) is genuine but belongs to the caller, and
   is recorded as a requirement on ticket 06.
2. **Use a distinct header (`X-Hub-Signature-256`) for signed mode** (security).
   AC-1/AC-2/AC-3 define one *configured* header carrying both modes and the omni
   contract names it; changing the wire shape unilaterally would break the agreed
   integration. The downgrade risk is documented instead.
3. **Add a timestamp/nonce to the signed material** (security). Same reason — it
   changes the payload the omni team validates against. Recorded for 06 to raise
   with them rather than decided here.
4. **Drop `AgentEnabled()` as speculative** (senior). Kept: it acquires a caller
   in this ticket (the startup check) and is the single expression of AC-6, which
   06 and 08 must not each re-derive.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all ten acceptance criteria and is the
  smallest change that satisfies them — five settings, one function, two
  conversions, and documentation. Every piece follows a convention already in the
  tree rather than inventing one, the digest primitive is reused rather than
  re-implemented, and the whole surface is inert while `AGENT_WEBHOOK_URL` is
  empty, so NFR-2 is structural rather than asserted. The panel round converted
  an unachievable NFR-1 into an achievable one and closed three pre-existing
  secret leaks on the way; the four declines are each argued against the omni
  contract or against a named alternative, not waved away.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-18 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Measure the pre-existing test-failure count on clean `main` at `2f2bbb3`
   **and** on the branch, and compare. An unqualified "the suite fails" is not
   evidence.
2. AC-6 and AC-10 are startup behaviour and are not reachable by the suite — run
   the built binary twice, configured and unconfigured, and grep the whole log
   for the key.
3. Save and restore the `config` globals with `t.Cleanup` in every new test, and
   do not call `t.Parallel()` — `src/pkg/utils` already holds in-package tests
   that would see leaked state.
4. Record on the `AgentSignatureValue` doc comment: the init-only caveat, the
   once-per-request contract, the single-mode requirement on the receiver, and
   the replay limitation.
5. Leave `.env.example` alone and carry the five keys to ticket 06.
6. Carry to ticket 06 as an explicit requirement: bound the number of in-flight
   agent calls (worker pool or semaphore) rather than one goroutine per message.
