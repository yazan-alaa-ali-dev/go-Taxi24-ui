---
ticket: z8pmx9m6ae
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-31
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ae"
  github: ""
---

# Intake — 22 · Identity foundation

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6ae` |
| Title | 22 · Identity foundation — users/roles/permissions schema, password hashing, per-account ownership |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6ae |

> **Blocks:** 23, 24, 25, 26

## Goal

The gateway authenticates with one flat list of basic-auth credentials. Every
credential **is the same credential**: there is no user, no role, no permission,
and therefore no way to say "this person may read their own chats but may not
send", or "this person may see the AI debug payload and that one may not".

Ship that missing vocabulary — tables, repository methods, the Go permission
catalogue, an idempotent role seeder, password hashing and the first-admin
bootstrap — **and nothing else**. Basic auth stays installed and stays the only
enforcer for the length of this ticket.

## Why it ships alone

So that a **schema** problem is discovered on its own — on a shared production
PostgreSQL where eleven statements land in **one transaction** and a single
unportable one stops the server booting — rather than tangled with a routing
change.

## User story

> As **an operator**, I want **the identity data layer to exist and be seeded
> correctly before anything depends on it**, so that **the login and enforcement
> tickets that follow are a routing change and not a schema gamble**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (C-3). `src/.env.example` and `src/go.mod` (promoting an existing indirect
dependency to direct) are in scope; no runtime file is.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Is ownership a second axis, or the account?**
   **Answer: the account.** `users.account_id` mirrors `devices.account_id`,
   including its blank-string = *no account* sentinel. **No `owner_user_id`
   column is added to `devices`** (REQ-3).

2. **Are roles and permissions seeded in a migration?**
   **Answer: never.** The catalogue evolves with the code and migrations are
   append-only, so roles, permissions and grants are seeded from Go at boot by an
   **idempotent** upsert (REQ-5). Permissions are compile-time facts — each is
   wired to a route in ticket 24 — so they live in Go; roles and grants are rows,
   so an operator can compose a `supervisor` role without a redeploy.

3. **What is stored for a password and a refresh token?**
   **Answer: a hash, in both cases.** A refresh token is never stored in a form
   that a leaked backup turns into a live session (REQ-6, REQ-7).

4. **How is the first admin created?**
   **Answer: `AUTH_BOOTSTRAP_ADMIN=user:pass`, and only while the `users` table
   is empty** (REQ-8) — with the credential never reaching stdout, a log line,
   `ps` output or shell history (NFR-3).

5. **What is the realistic failure of this ticket?**
   **Answer: not a wrong answer — a server that does not start** against the live
   PostgreSQL database. So every migration is written in a shape **already proven
   on both engines by an existing migration** (NFR-1), one statement per entry
   (C-1), appended only (NFR-6).

6. **Does any HTTP behaviour change?**
   **Answer: none.** No route added or removed, no middleware changed, no handler
   changed, basic auth untouched (NFR-2).

## Escalation raised during this ticket

**Not a finding about this ticket's code, and not fixed here.** The new tables
land in a schema where `anon` — the role behind the project's public endpoint —
holds full DML with row-level security disabled. That is **already true today**
for message content, chat history and device webhook secrets; what this ticket
changes is the **stakes**, by adding password and refresh-token hashes to the
same set.

The remedy is a privilege change against a production database: outside this
ticket's scope, not portable to SQLite (so it cannot be a migration), and the
owner's call. **Owner approved 2026-08-31; handed over as SQL rather than
executed.** See `review.md > Escalation` and `verify.md > Escalation`.

## Readiness Status

`READY`
