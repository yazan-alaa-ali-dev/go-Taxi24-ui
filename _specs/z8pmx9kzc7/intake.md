---
ticket: z8pmx9kzc7
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzc7"
  github: ""
---

# Intake — 16 · Add the account layer above devices

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-25.

## Ticket Reference

| Field   | Value                                      |
| ------- | ------------------------------------------ |
| Slug    | `z8pmx9kzc7`                               |
| Title   | 16 · Add the account layer above devices   |
| Owner   | developer                                  |
| Created | 2026-08-25                                 |
| ClickUp | https://app.clickup.com/t/z8pmx9kzc7       |

> **Depends on:** 14 (the PostgreSQL port) · **Blocks:** 17, 18, 19, 20

## Goal

Devices are today a flat list: every WhatsApp number is an island, and nothing in
the store says which numbers belong to the same operator. Tickets 17–20 need that
statement — a reply that cannot leave from the number it arrived on must be able
to leave from a **sibling** number, and "sibling" has no meaning without a
grouping.

Introduce the grouping and the routing columns, **and nothing else**: no runtime
path reads them yet, so the server must behave exactly as it does today.

## User story

> As **an operator running several WhatsApp numbers**, I want **to group my
> numbers under one account and order them**, so that **a later ticket can send a
> reply from a sibling number instead of failing, without the reply ever leaving
> my account**.

## Scope as qualified

Three layers stacked, with the risk concentrated in the bottom one: eleven
append-only migrations, the visibility work that makes the new columns readable,
and a thin five-endpoint API over new repository methods. Nothing on a send,
receive or webhook path is touched — so "no behaviour change" is **structural**
rather than argued.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No** (CON-1). Nothing under `docker-compose.yml`, `docker/golang.Dockerfile`,
`docker/entrypoint.sh` or the three workflows.

**Branch note carried forward:** cut from `ticket/cu-z8pmx9kcvh`, the tip
carrying the PostgreSQL port — migrations 1–50, the rebinding handle and
`runMigrationsAtomically`.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Is an account an authorization boundary?**
   **Answer: no — and this is stated as NFR-5 precisely so tickets 17–20 cannot
   misread it.** Basic auth here is a flat `user:secret` list with no
   per-credential scope, so any authenticated caller can list every account,
   attach any device and block any device. The `WHERE account_id = ?` clauses
   prevent **accidents, not privilege escalation**. Every mutating account call
   therefore records the acting username — the only actor identity the system
   has.

2. **What does `account_id = ''` mean?**
   **Answer: absence of an account, never "one shared account".** Such a row is
   arrival-only and has no siblings, and `GET /accounts` never returns `''` as an
   entity (REQ-5, AC-10, AC-11).

3. **Does the protection decision refuse to mount, or refuse the request?**
   **Answer: refuse the request.** The repo already answers this once —
   `/agent/debug/toggle` declines to exist until there is a credential to
   authenticate an admin with. Refusing to **mount** would make the surface
   change shape with configuration (404 vs 503), which is harder to diagnose and
   harder to test.

4. **Is a unique index created on `devices(jid)`?**
   **Answer: no, and it must not be.** Two companion slots legitimately share one
   `jid` and differ only by `ad_jid` (CON-3, AC-4).

5. **Does the new field reuse the name `AccountID`?**
   **Answer: no.** That name is already taken by `ChatwootDeviceConfig` and means
   a **Chatwoot** account (CON-4) — hence `GowaAccountID`.

6. **Is the Meta token stored?**
   **Answer: never.** The `accounts` row holds a **reference** — an env-var name
   or secrets-store key — accepted only with the configured prefix. The reference
   is never returned in any response, and the resolved value never enters the
   database or a log line (REQ-1, NFR-3, AC-18, AC-19).

7. **Does any runtime path read the new columns in this ticket?**
   **Answer: no — that is the point.** The ticket is deliberately inert, which is
   what makes AC-24's "no behaviour change" checkable rather than argued.

## Readiness Status

`READY`
