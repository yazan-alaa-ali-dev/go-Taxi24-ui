---
ticket: z8pmx9mf1a
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/6
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1a"
  github: ""
---

# Comprehension — z8pmx9mf1a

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
| 1 | The spec calls this the most delicate ticket in the phase. For what reason? (`spec.md > Business goal`) | (a) Because six endpoints must be wired in one screen; (b) **Not because the endpoints are many** — they are six and all already typed — but because **the semantics of the fields are not obvious, and every non-obvious one is destructive when got wrong**; (c) Because it is the only surface that writes to the identity tables; (d) Because it must serve three audiences from one component | | |
| 2 | What does an **empty** account field mean, as distinct from an absent one? (`spec.md`) | (a) Nothing — the server treats both as "unchanged"; (b) An **attempt to leave a user able to address no device**; (c) A request to inherit the acting administrator's account; (d) A validation error rejected client-side before the request | | |
| 3 | What happens to a user's sessions when a non-empty change is saved? (`spec.md`) | (a) The access token is rejected and the refresh token survives, so the session recovers silently; (b) Every access **and** refresh token that user holds is rejected, **with no grace window**; (c) Nothing until the next token expiry; (d) Only the tokens issued before the account was set | | |
| 4 | Why is the 72-limit on passwords a trap? (`spec.md`) | (a) Because it is a **byte** limit, not a character one — so a 30-character Arabic password is over the limit while the string's own length reports 30, and a character-based check accepts what the server refuses; (b) Because it counts the bcrypt salt as part of the input; (c) Because it is enforced only on creation, not on reset; (d) Because it is measured after the bidi strip, which can shorten the value | | |
| 5 | How is a password that reaches the screen through the server's rejection text handled? (`plan.md`) | (a) The rejection text is replaced wholesale with a generic sentence; (b) It is redacted **the way this repository already redacts two other credentials** — reusing an existing mechanism rather than inventing a third; (c) The rejection is suppressed and only the status code is shown; (d) The field is cleared on any rejection, so the value cannot be echoed back | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 records that a new source rule "caught two leaks in this ticket's own code". What were they, and why is that notable? (`implement.md`) | (a) Two raw identifiers interpolated into template literals — a success toast and a change summary — written **earlier the same hour**; the rule had been written as a guard against *future* edits and failed on its own commit, which is exactly the hazard the finding described; (b) Two calls to the untouched API layer that bypassed the pruner; (c) Two password fields rendered without the byte check; (d) Two role selections written as merges rather than replacements | | |

- Score: **not taken.**
