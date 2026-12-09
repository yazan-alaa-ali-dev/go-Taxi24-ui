---
ticket: z8pmx9mv3w
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3w"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/15"
---

# Research — 13 · A voice note's transcript, beneath its existing player

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

Every layer this ticket needs **already exists, and none of them changes its
contract**:

| Path | Why it matters |
|------|----------------|
| `src/api/chat.ts` | Already declares the three transcript fields as optional, with a doc comment saying to read them through the key-presence helper. **Nothing is added — and that is an acceptance criterion**, because a new field or parameter here would be a new request this ticket promised not to make. |
| `src/lib/redaction.ts` | Already lists all three as maskable, so the key-presence read type-checks today. |
| `src/lib/permissions.ts` | Already carries the transcript permission. |
| `src/lib/surfaces.ts` | Already exports the single owner of the control/format-character strip and the cap — **and it is the source of two defects this ticket had to find** (Risks 2 and 3). |
| `src/pages/chats.tsx` | Already resolves four permission booleans once, above the list. A fifth joins them. |
| `src/features/chat/message-view.tsx` | Holds the composer's draft **in the same component that renders the rows**, so a hook there re-runs on every keystroke and a hook in a row is one subscription **per message**. |
| `src/features/chat/message-media.tsx` | The audio path — **explicitly not edited**. |
| `src/lib/source-policy.test.ts` | The executable-rule suite. Its `SOURCES` strips **comments** but **not import specifiers or string literals**. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `.claude/project-config.yaml` | Profile `ui-source`. |
| `vite.config.ts`, `package.json`, `index.html`, the two workflows | **Deployment runtime files — read only; never modified** (NFR-6, GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **one pure decision module**, **one new presentational component**, **two small
  edits**, and the executable rules that keep them true.
- **No API change, no request, no dependency.**

## Risks & unknowns  <!-- RS-4 -->

**All four of the findings below were verified against the real files or in a
REPL — not assumed.**

1. **A containment rule can fail on the very commit that introduces it.** The
   rule source strips comments but **not import specifiers or string literals**,
   so a word-boundary match on the field name hits `from './message-transcript'`,
   `from '@/lib/transcript'` **and** the permission constant. The stated reason
   for believing otherwise **was simply wrong**.
2. **The shared strip helper welds sentences together.** Its character class
   replaces control **and** format characters with the **empty string**, and the
   control class contains the newline — so a two-sentence transcript renders as
   one run-on with the space eaten. **Silent corruption of the one thing this
   ticket exists to show.**
3. **The cap bounds the output, not the work.** The helper scans and trims the
   **whole raw value** before slicing, so the per-row cost is proportional to the
   **server's** transcript length — unbounded — and memoisation does not shield
   it, because every refetch replaces all thirty message identities.
4. **Two of the proposed source rules were broken or vacuous** — one tripped
   immediately on a legitimate import path, and another is unreachable once
   containment holds.
5. **A hook in the message view re-runs per keystroke**, and a hook in a row is
   one subscription per message.
6. **An object or callback prop into a memoised row is a fresh identity per
   render**, breaking memoisation **on all thirty rows at once**.
7. **A bidi character in server text can move the marker that identifies the text
   as a transcript**, not merely reorder the text itself.
8. **The repository has no component renderer**, so a decision written inline in
   JSX is a decision no test can reach.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **What does an unrecognised status or malformed language code render?** →
   **Nothing.** "The server made a statement this UI does not understand, so say
   nothing." It is **validation, not translation**.
2. **Does a non-`done` status with text show the text?** → **No — the status
   line.** The server's statement about the recording **outranks a partial
   artefact of it**, and the choice is stated in the module header and covered by
   a test rather than left implicit.
3. **Does the language label ever accompany a non-`done` line?** → **Never** —
   "no speech was detected" beside a detected language is **a self-contradicting
   pair that teaches the operator to distrust the honest line next to it**.
4. **Where does the direction attribute go?** → On the **text element only**,
   with the decoration on a wrapper that inherits the application's direction.
5. **How are the decisions made testable?** → As **pure functions with colocated
   tests**, because no renderer can reach a decision inline in JSX.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Two of this ticket's most important findings are defects in a **shared helper**
  it merely wanted to reuse — found by verification rather than by reading.
