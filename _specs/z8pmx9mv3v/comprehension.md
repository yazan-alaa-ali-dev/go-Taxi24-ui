---
ticket: z8pmx9mv3v
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/6             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3v"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/14"
---

# Comprehension — z8pmx9mv3v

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
> requires — but the **Owner's answer** column is deliberately empty. An answer
> written by anyone other than the owner, at any time, is not a comprehension
> check; it is the thing the check exists to prevent.
>
> To make this record genuine: read the named artifact section, fill in the
> answer column, and mark `result` / `score` / `status` accordingly. The correct
> option is **not** marked below, so the exercise is real.

## Review gate

> Questions derived from `plan.md` (Revision 2) + `spec.md` (CG-2). To be
> answered before the `/review` decision is considered genuine.

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Why is the badge driven by `has_debug` rather than by the presence of `metadata_debug`? (`plan.md > Approach`; AC-10/AC-11) | (a) `has_debug` is cheaper for the backend to compute than embedding the payload; (b) `metadata_debug` is typed `unknown`, so it cannot be tested for truthiness; (c) The page carries a 1 MiB embedding budget, so a message past it reports `has_debug: true` with no payload attached; (d) The payload is only present while the opt-in is on, and the badge must appear whether or not it is on; (e) both (c) and (d) | | |
| 2 | The plan moved the `include_debug` spelling into `src/api/chat.ts` instead of allowlisting a third file in the source-policy rule. Why? (`plan.md > Approach`, fork 1; panel senior 1 / security 2) | (a) An allowlist turns a rule into an exemption, and `AC-6` is better evidenced against the serialised URL anyway; (b) ESLint cannot express a multi-file allowlist; (c) The rule would still have failed because `stripComments` runs first; (d) `message-view.tsx` is excluded from `SOURCES` by the existing filter, so the rule could not see it | | |
| 3 | What exactly does "the panel latches its source" guarantee, and which failure does it prevent? (`plan.md > Approach`, fork 3; AC-14/AC-17) | (a) `diagnosticsSource(message)` is read once in a `useState` initialiser, so flipping the opt-in off cannot turn N open panels into N simultaneous fetches; (b) The panel caches the fetched payload so reopening it issues no second request; (c) The query is disabled until the panel opens, so no observer is created; (d) The source is memoised per render, so `formatDiagnostics` does not re-run on every list refetch | | |
| 4 | Why was `canRead` threaded into the per-message query's `enabled`, when the whole surface is already absent without the permission? (`plan.md > Approach`, fork 6; AC-3) | (a) Because `enabled: false` is the only way to stop React creating an observer; (b) Because a hidden control whose request still fires manufactures the refusal the guard existed to spare the user — and without it `AC-3` had no executable guard anywhere; (c) Because the backend answers `403` for an unpermitted caller and the error would surface as a toast; (d) Because `message-media.tsx` requires every sibling query to match its `enabled` shape | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2). To be answered before
> PASSED is considered genuine.

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | The plan said to reuse `displayText` from `surfaces.ts` for the payload text, and the implementation did not. What went wrong and how was it found? (`implement.md > Deviations 1`) | (a) `displayText` is not exported from `surfaces.ts`, so the typecheck failed; (b) `displayText` caps at a different length, so the 20 000-character cap could not be applied; (c) `displayText`'s strip is `[\p{Cc}\p{Cf}]` and `Cc` includes `U+000A`, so the indentation test failed with the payload flattened onto one line; (d) The reuse created an import cycle between `diagnostics.ts` and `surfaces.ts`, caught by lint | | |
| 2 | Mutant E6 (`include_debug` spelled at the call site) survived on its first run. Was that a defect in the rule? (`implement.md > Mutation pass`) | (a) No — it was written as a comment, and `stripComments` runs before any rule matches; re-run as real code it was killed, so the mutant was invalid, not the rule; (b) No — the rule only covers files listed in `LISTS`, and the call site is not one of them; (c) Yes — the rule was relaxed afterwards to end `\},?\s*\]`, which is what let it pass; (d) Yes — it was fixed by adding `message-view.tsx` to the source-policy allowlist | | |
| 3 | `npm run format:check` was named in the plan's validation strategy but is not part of the recorded validation. What was done instead, and why? (`implement.md > Deviations 2`; AC-25) | (a) It was skipped as out of scope and no formatting was checked; (b) It fails on 478 files at baseline because the tree is CRLF under `core.autocrlf=true` while prettier defaults to `endOfLine: lf`, so each touched file was diffed against `npx prettier` with line endings normalised and four wrappings applied by hand; (c) `prettier --write` was run on the eleven touched files, which is equivalent; (d) `.prettierrc` was changed to `endOfLine: auto`, which made the check pass | | |

- Score: **not taken.**
