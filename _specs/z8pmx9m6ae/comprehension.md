---
ticket: z8pmx9m6ae
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ae"
  github: ""
---

# Comprehension — z8pmx9m6ae

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) from the artifact under review; recorded only at 100%
> (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Why does this ticket ship alone, with no HTTP surface at all? (`spec.md > Business goal`) | (a) Because ticket 23 owns every route change and the two cannot merge cleanly; (b) So a **schema** problem is discovered on its own — on a shared production PostgreSQL where the statements land in **one transaction** and a single unportable one stops the server booting — rather than tangled with a routing change; (c) Because basic auth cannot coexist with a permission middleware in the same build; (d) Because the seeder must run before any handler is registered | | |
| 2 | Why are permissions in Go and roles in the database? (`plan.md > Approach`) | (a) Because the permission table has no primary key and cannot be upserted; (b) Because permissions are **compile-time facts** — each is wired to a route in ticket 24 — while roles and grants are rows, so an operator can compose a role without a redeploy; (c) Because migrations are append-only and roles change more often than permissions; (d) Because the catalogue is too large to seed in one transaction | | |
| 3 | D1 moved the seeder out of `pkg/`. What was wrong with the original justification? (`plan.md > D1`) | (a) `pkg/` packages cannot import `usecase`, which the seeder needed; (b) The narrow port would have required a second test fake for every existing consumer; (c) The stated rationale — avoiding an import cycle — was **simply false**: `pkg/utils/whatsapp.go` already imports the storage domain, so there was never a cycle to avoid; (d) The seeder needed a transaction, which the narrow port could not express | | |
| 4 | D3 dropped ten of sixteen repository methods. Why is that not an omission? (`plan.md > D3`) | (a) Because they were duplicates of methods the account repository already provides; (b) Because they were ticket 23/24 surface the spec already excludes — and the invariants a later ticket needs are written into the **migration comments** instead of guessed at; (c) Because they were unreachable through the wrapper and would not have compiled; (d) Because the seeder calls them indirectly through the six that remain | | |
| 5 | Why is a seeder failure deliberately **not** fatal? (`plan.md > D5`) | (a) Because the seeder runs before the database connection is validated; (b) Because basic auth is still the only enforcer for the length of this ticket, so a seeding problem must not become an outage; (c) Because two concurrent boots would otherwise both abort; (d) Because the catalogue can be re-seeded by an operator endpoint | | |
| 6 | What is escalation E-1, and what exactly does **this ticket** change about it? (`plan.md > E-1`) | (a) The tables land in a schema where the public-endpoint role holds full DML with row-level security disabled — **already true today** for message content, chat history and device webhook secrets; this ticket changes the **stakes** by adding password and refresh-token hashes to the same set; (b) The tables are created without row-level security, which this ticket introduces for the first time; (c) The bootstrap credential is readable in `ps`, which this ticket fixes with an env-only path; (d) The migration transaction runs as a superuser, which this ticket downgrades | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation D-1 fixed a trimming bug. What would have shipped, and why was the *larger* case worse than the one the test caught? (`implement.md`) | (a) The function trimmed the whole credential while its own comment said the password is not trimmed — an 8-character password was stored as 7 and refused; had it been 9, it would have been stored **silently different from what the operator typed**, surfacing much later as "the password I set does not work"; (b) The username was trimmed but the password was not, so a padded username created a duplicate row; (c) The colon split took the last colon rather than the first, truncating passwords containing one; (d) The credential was read before the environment was loaded, so it was always empty | | |
| 2 | D-2 fixed a log line that named a different user than the row stored. Why was the fix put in the logging rather than in the parser? (`implement.md`) | (a) Because the parser runs before the repository and cannot know the normalised form; (b) Because lower-casing in the bootstrap too would put the normalisation rule in **two places** — exactly the drift the single chokepoint exists to prevent; (c) Because the repository's normalisation is configurable and the bootstrap must not assume it; (d) Because the log line is the only consumer of the raw value | | |
| 3 | D-3 uses a different portability guard than ticket 16's, and says so because it "looks like a weakened assertion". Why is it not? (`implement.md`) | (a) Because it runs on both engines while ticket 16's ran only on SQLite; (b) Because ticket 16's guard rejects the literal `"DEFAULT 1)"` — a positional string aimed at `BOOLEAN … DEFAULT 1` — which cannot be reused where an `INTEGER` column legitimately defaults to 1; the new guard checks the construct directly and would still catch what ticket 16 was protecting against; (c) Because the new guard also rejects `BLOB` and `AUTOINCREMENT`, which the old one missed; (d) Because ticket 16's guard was removed, so there is nothing to compare against | | |

- Score: **not taken.**
