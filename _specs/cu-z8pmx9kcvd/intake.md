---
ticket: cu-z8pmx9kcvd
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-19
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvd"
  github: ""
---

# Intake — 10 · Harden debug retention

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-19.

## Ticket Reference

| Field   | Value                                |
| ------- | ------------------------------------ |
| Slug    | `cu-z8pmx9kcvd`                      |
| Title   | 10 · Harden debug retention          |
| Owner   | developer                            |
| Created | 2026-08-19                           |
| ClickUp | https://app.clickup.com/t/z8pmx9kcvd |

> **Execution order:** 10 of 15 · **Depends on:** 06 · **Blocks:** 13
> **Reference:** `gowa-study-ar.html` §11 task 10

## Goal

Ticket 03 created `message_debug` and ticket 06 started filling it: one row per
message carrying the agent's diagnostics payload verbatim — prompt context,
session and thread identifiers, the model, token counts, and whatever fragments
of the system prompt the agent echoed back. That row is **several times the size
of the message it describes**, and nothing ever deletes it.

Give an admin a way to bound how long that is kept.

## Why this is hardening, not housekeeping

Two consequences follow from an unbounded table, and the second is the reason for
the classification:

1. **Growth.** Debug rows outpace the messages themselves, so a customer
   deployment's database ends up dominated by diagnostics nobody reads after the
   incident is closed.
2. **Disclosure.** A copy of the database taken at any point in the future still
   contains **every** prompt and **every** internal reasoning fragment the system
   has ever produced.

## User story

> As **an ADMIN**, I want to **bound how long debug data is kept**, so that
> **diagnostic payloads containing prompts and internal reasoning cannot
> accumulate indefinitely**.

## Scope as qualified

A retention window (default 30 days), a scheduled in-server sweep, and an
authenticated on-demand trigger. Nothing else.

**Scope reduction recorded:** the card originally also covered webhook signing.
It was removed on **2026-08-19** because enabling `AGENT_WEBHOOK_SIGN` needs no
code — it is an environment change. This ticket is the retention cleanup only.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No** (CON-3, CLAUDE.md hard stop). Nothing under `docker-compose.yml`,
`docker/golang.Dockerfile`, `docker/entrypoint.sh` or `.github/workflows/`.

**Dependency note carried forward:** the branch is cut from
`ticket/cu-z8pmx9kcvb` (ticket 08, PR #6), not `main`.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Does this ticket also cover `message_transcript`, as the card's conditional
   suggests?**
   **Answer: no — the conditional resolves to `message_debug` only.** Verified:
   there is no `CREATE TABLE message_transcript` anywhere in `src/`, and the
   migration list ends at 47. **No table is created to satisfy the conditional**
   (CON-1).

2. **Is retention per device or per deployment?**
   **Answer: per deployment.** Retention is an operator policy over the stored
   data, not a per-device operation (REQ-5) — so no per-device or per-chat policy
   either.

3. **Can the caller supply the cutoff (e.g. `?days=`)?**
   **Answer: no.** A caller-supplied cutoff turns an authenticated — or CSRF'd —
   request into an **evidence-destruction primitive**: `cutoff=now` wipes every
   diagnostics row. The window comes from configuration only.

4. **Which timestamp column bounds the age?**
   **Answer: `created_at`, not `updated_at`.** Retention bounds how long a
   payload may be *kept*, counted from capture; `updated_at` would let the
   `ON CONFLICT` path restart a row's clock and outlive the policy.

5. **Does this ticket build authorization?**
   **Answer: no — it confirms it** (CON-4, AC-11). It verifies that the existing
   basic auth already covers the surface and places what it adds inside that same
   surface.

6. **Does the scheduled sweep also refuse when no `APP_BASIC_AUTH` is
   configured?**
   **Answer: no, and that is deliberate.** Refusing there would leave the
   deployment with **no authentication** — whose payloads are the most exposed —
   as the only one with no retention. The refusal belongs to the REST trigger
   alone.

7. **Does retention shrink the database file?**
   **Answer: no.** Deleted pages go to the freelist and the file keeps its
   high-water mark. Said plainly in the documentation so "retention" is not read
   as "the database gets smaller". `VACUUM` is deliberately not added.

## Readiness Status

`READY`
