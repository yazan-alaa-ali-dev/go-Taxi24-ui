---
ticket: z8pmx9mv3w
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
  clickup: "https://app.clickup.com/t/z8pmx9mv3w"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/15"
---

# Comprehension — z8pmx9mv3w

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
| 1 | The containment rule "failed on the very commit that introduced it". Why? (`plan.md`) | (a) Because the rule ran before the new module was added to the glob; (b) Because `SOURCES` strips comments but **not import specifiers or string literals**, so a word-boundary match hit two legitimate import paths **and** the permission constant — and revision 1's stated reason for believing otherwise **was simply wrong**; (c) Because the rule was case-sensitive and the field names are lower-cased on the wire; (d) Because the rule counted occurrences rather than files | | |
| 2 | What does the shared strip helper do to a two-sentence transcript, and how was it found? (`plan.md`) | (a) It caps it mid-word, which was found by a rendering test; (b) It replaces control **and** format characters with the **empty string**, and the control class contains the newline — so the sentences are **welded together with the space eaten**; **verified in a REPL, not assumed**; (c) It escapes the newline as a literal `\n`, found by code review; (d) It leaves the newline but collapses the following space, found by the mutation pass | | |
| 3 | "The cap bounded the output, not the work." What does that mean here? (`plan.md`) | (a) The cap applied after render, so the DOM held the full string; (b) The helper **scans and trims the whole raw value before slicing**, so the per-row cost is proportional to the **server's** transcript length — unbounded — and memoisation does not shield it, because every refetch replaces all thirty message identities; (c) The cap was measured in characters while the server counts bytes; (d) The cap was applied per row rather than per page, multiplying the work by thirty | | |
| 4 | A recognised non-`done` status carries transcript text. What renders? (`spec.md > AC-34`) | (a) The text, since it is the more specific information; (b) Both, with the status line above the text; (c) **The status line, and not the text** — the server's statement about the recording **outranks a partial artefact of it** — with the choice stated in the module header and covered by a test rather than left implicit; (d) Nothing, since the combination is contradictory | | |
| 5 | Why does the language label never accompany a `no_speech` line? (`spec.md > AC-19`) | (a) Because the language field is deleted for non-`done` statuses; (b) Because "no speech was detected" beside a detected language is a **self-contradicting pair that teaches the operator to distrust the honest line next to it**; (c) Because the label is derived from the transcript text, which is absent; (d) Because the status line already names the language when one was detected | | |
| 6 | Where does the automatic direction attribute go, and why not on an ancestor? (`spec.md > AC-36`) | (a) On the bubble, so the whole row reads consistently; (b) On the **text element only**, with the decoration on a wrapper that inherits the application's direction — because an attacker-chosen right-to-left opening character **may reorder the transcript's own text but must not move the marker that identifies the text as a transcript**; (c) On the wrapper, so the caption and the text stay visually joined; (d) Nowhere — the direction is inferred from the detected language code | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | The mutation pass found three survivors, and two were "tests that could never have failed". What was wrong with the raw-bound test? (`implement.md`) | (a) It compared a very large input against the same input hand-truncated to the bound and asserted they matched — which they do **whether or not the slice exists**, because the display path produces the same result either way; (b) It ran against a fixture shorter than the bound, so the slice was never exercised; (c) It asserted on the length rather than the content, which the cap guarantees trivially; (d) It mocked the strip helper, so the real bound never ran | | |
| 2 | What is the standing rule the implementation applied to a surviving mutant? (`implement.md`) | (a) A survivor is recorded as a known gap with a follow-up ticket; (b) A survivor means **the test is broken**, not that the gap is tolerable — so the test is rewritten until the mutant dies; (c) A survivor is acceptable when the mutated line is unreachable in production; (d) A survivor is resolved by deleting the mutant as invalid | | |

- Score: **not taken.**
