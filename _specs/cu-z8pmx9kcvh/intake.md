---
ticket: cu-z8pmx9kcvh
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-08-22
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvh"
  github: ""
---

# Intake — 14 · Migrate chat storage to PostgreSQL

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`.
> It documents the request as it was actually scoped, and does **not** claim that
> an `/intake` stage ran on 2026-08-22.

## Ticket Reference

| Field   | Value                                     |
| ------- | ----------------------------------------- |
| Slug    | `cu-z8pmx9kcvh`                           |
| Title   | 14 · Migrate chat storage to PostgreSQL   |
| Owner   | developer                                 |
| Created | 2026-08-22                                |
| ClickUp | https://app.clickup.com/t/z8pmx9kcvh      |

> **Execution order:** 14 of 15

## Goal

Chat storage is pinned to one SQLite file. That makes the message volume a
property of a **single-writer file** and makes it impossible to run more than one
instance of the service against one dataset. Let the same store run on PostgreSQL
— removing both limits **without changing anything a client of the API can
observe**.

## User story

> As **the SYSTEM**, I want to keep conversations and messages in PostgreSQL
> instead of a local SQLite file, so that several service instances can share one
> dataset and the message volume is no longer limited by a single-writer file.

## Scope as qualified

A backend selected from the configured URI, a schema valid on both engines, a
statement layer that speaks each driver's placeholder form, and a **separate
operator command** to move existing data. Existing SQLite deployments keep
working with **no config change and no data movement**.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No** (CON-1, AC-19). Nothing under `docker-compose.yml`,
`docker/golang.Dockerfile`, `docker/entrypoint.sh` or the three workflows.
`.env.example` is documentation, not a runtime file, and is in scope.

**No new module dependency** either: `github.com/lib/pq` is already required
(CON-3).

**Branch note carried forward:** cut from `fix/stream-replaced-kills-process`
(`a4526a7`), the current tip carrying migrations 48–50, which `main` does not
have.

## Open questions

Recorded with the answers the delivered design embodies — reconstructed from
`plan.md`, not from a contemporaneous intake conversation.

1. **Are the 193 `?`-form statements rewritten by hand?**
   **Answer: no — that is the expensive, error-prone answer.** The placeholder
   form becomes a property of the **handle** rather than of each call site: the
   repository keeps its readable `?` source form and a thin handle rebinds to
   `$N` immediately before the driver sees the query. Not one of the 193 call
   sites changes.

2. **Is the WhatsApp session store included?**
   **Answer: no.** `DB_URI` was moved by ticket 02; this ticket touches only the
   chat store (CON-2).

3. **Is data moved automatically at startup?**
   **Answer: no — moving data is an operator action**, a separate command.

4. **Does an existing SQLite deployment have to change anything?**
   **Answer: nothing.** Same URI handling, same pragmas, same pool size, same
   schema (CON-4, AC-17). That is what makes the default path a non-event.

5. **Can AC-18 claim identical search semantics on both backends?**
   **Answer: only for ASCII, and it says so.** SQLite's `LOWER()` is ASCII-only
   while PostgreSQL's is locale-aware, so a non-ASCII name can match on one and
   not the other. That is not a regression — today's bare `LIKE` is ASCII-only on
   SQLite too.

6. **Does AC-7 claim every query is device-scoped?**
   **Answer: no, and the distinction is deliberate.** `GetChats` is device-scoped
   only when the caller supplies a `DeviceID` filter, and `DeleteChat` deletes by
   `chat_jid` with no device predicate. Both are **pre-existing and unchanged**.
   AC-7 says no query *gains* a cross-device reach.

7. **Are the remaining single-instance assumptions solved here?**
   **Answer: no — documented.** The debug-retention sweeper guards itself with an
   in-process mutex, so two instances can sweep concurrently (idempotent, so it
   costs duplicate work, not data); and index migrations take `ACCESS EXCLUSIVE`
   and briefly block every instance. Both go in the operator note.

8. **Are the 50 index migrations re-tuned for PostgreSQL's planner?**
   **Answer: no.** They were designed for SQLite's planner and are carried across
   unchanged; three specific improvements are recorded as follow-ups rather than
   smuggled in.

## Readiness Status

`READY`
