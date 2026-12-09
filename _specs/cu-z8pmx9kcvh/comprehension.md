---
ticket: cu-z8pmx9kcvh
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/9             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvh"
  github: ""
---

# Comprehension — cu-z8pmx9kcvh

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
| 1 | The repository holds 193 statements in `?` form. What does the plan do instead of rewriting them? (`plan.md > Approach`) | (a) A build-time code generator emits a `$N` variant of each statement for the PostgreSQL build; (b) It makes the placeholder form a property of the **handle**: the repository keeps its `?` source form and a thin handle rebinds immediately before the driver sees the query, so **not one of the 193 call sites changes**; (c) It registers a custom `database/sql` driver that accepts `?` and forwards `$N`; (d) It rewrites only the statements the PostgreSQL path actually reaches, leaving the rest in `?` form | | |
| 2 | Rebinding is syntax only. Which of these does it **fail** to fix, in a way that is syntactically valid and dies at runtime? (`plan.md > Approach`) | (a) `INSERT … SELECT ?,?,…` in `storeMessageEditExec` — PostgreSQL infers parameter types from a `VALUES` target but **not** through a `SELECT`; (b) A `LIKE` predicate, because the operator itself differs between engines; (c) `AUTOINCREMENT`, because DDL is not parameterised at all; (d) A `RETURNING id` clause, because SQLite rejects it | | |
| 3 | Why does converting six upserts to `ON CONFLICT … DO UPDATE` matter beyond tidiness? (`plan.md > Approach`, panel finding 4) | (a) It is required for `pq.CopyIn` to stream into the same tables; (b) It removes the only remaining `?`-form statements, so rebinding becomes unnecessary; (c) A shared database lets two instances both see `RowsAffected() == 0` and both insert — one takes a unique violation, and inside `StoreMessagesBatch` that violation **aborts a whole history sync**; it also halves the round trips and removes the `LastInsertId` problem; (d) It converts the DDL's integer boolean defaults, which PostgreSQL rejects | | |
| 4 | A `Rebind` miscount is called out as failing "open". What does that mean here? (`plan.md`, panel finding 10) | (a) The statement is rejected by the driver, so the request fails with a 500 rather than silently; (b) The connection is left open and leaks from the pool; (c) Same-typed arguments shift position, so the query reads **another device's** rows — silent, and exactly the wrong failure mode; (d) The rebind falls back to `?` form, which SQLite accepts and PostgreSQL ignores | | |
| 5 | Two panel findings concerned AC-16. What were they, taken together? (`plan.md`, findings 5 and 6) | (a) AC-16 was unreachable (a schema failure is logged and startup **continues**), **and** its "no partially migrated schema" clause was false (`runMigration` commits per migration); (b) AC-16 duplicated AC-11, and its privilege error echoed the URI; (c) AC-16 could not be tested without a superuser role, and the test would have needed a second container; (d) AC-16 applied to SQLite too, where a privilege failure cannot occur | | |
| 6 | Why is AC-18 scoped to ASCII rather than claiming identical search semantics? (`spec.md > AC-18`; panel finding 28) | (a) Because SQLite's `LOWER()` is ASCII-only while PostgreSQL's is locale-aware, so a non-ASCII name can match on one and not the other — and today's bare `LIKE` is already ASCII-only on SQLite, so this is not a regression; (b) Because the test harness cannot generate non-ASCII fixtures portably; (c) Because `LIKE` is case-sensitive on PostgreSQL and no fix is possible without a functional index; (d) Because chat names are constrained to ASCII by WhatsApp | | |
| 7 | Three performance findings were declined on a shared ground. What was it? (`plan.md > Declined`) | (a) Each would have required a new module dependency, which CON-3 forbids; (b) Each was already implemented by ticket 10 and would have conflicted; (c) Each is a real improvement, but no AC needs it and a storage-**port** ticket is the wrong place to also change query plans — with the added reason that appending to the index-positional migration list conflicts with the other in-flight ticket branches; (d) Each was unverifiable without a production-sized dataset | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Deviation D-2 added truncation that was **not in the plan at all**. What was found, and how? | (a) A `VARCHAR(255)` overflow found by running the suite against PostgreSQL: SQLite ignores the length, PostgreSQL enforces it, so a long derived field would have dropped the **whole** diagnostics row — `metadata_json` still keeps the payload verbatim; only the derived filtering copies are bounded; (b) A UTF-8 validity failure found by the dialect DDL test; (c) An `int4` overflow on `file_length`, found by the end-to-end copy; (d) A missing `NOT NULL` default found by the privilege test | | |
| 2 | Deviation D-5 changed how the AC-15 source guard works. Why? | (a) Because `strings.Contains` cannot express a word boundary, and `$1` matched `$10`; (b) Because several comments in the file legitimately discuss `$N`, so a plain `strings.Contains` failed on the file's own documentation — the guard now walks the AST and inspects string literals only; (c) Because the guard had to run under both build tags and `go/ast` is tag-independent; (d) Because the grep could not see statements built by concatenation | | |
| 3 | `TestResolveDocumentMIME/Zip` failed in both the SQLite and the PostgreSQL runs. How was it disposed of? (`implement.md > Validation run`) | (a) It was confirmed pre-existing by running it in a worktree at the base commit `a4526a7`, where it fails identically — a Windows registry MIME mapping, touching no chat-storage code; (b) It was skipped under `purego`, where the MIME table differs; (c) It was fixed as an incidental one-line change and recorded as a deviation; (d) It was accepted as a known new failure caused by the handle change and recorded in `verify.md` | | |

- Score: **not taken.**
