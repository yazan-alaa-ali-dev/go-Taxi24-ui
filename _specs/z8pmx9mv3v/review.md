---
ticket: z8pmx9mv3v
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3v"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/14"
---

# Review — z8pmx9mv3v

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses (`senior-reviewer`, `security-reviewer`,
> `performance-reviewer`) reviewed revision 1 of the plan **before any code was
> written**, returned 32 findings, and every finding is answered in
> `plan.md > Panel response`. This file consolidates that real event into the
> review-gate shape. Two things it does **not** claim: that a staged `/review`
> gate ran, and that the comprehension check was taken — see
> `comprehension.md`, where the questions are recorded as **not yet answered**.

## Review Scope

`spec.md` (27 acceptance criteria, 9 test cases) and `plan.md` **Revision 2**,
plus the source files named in the plan's "Files to change". The advisory panel
ran read-only over **Revision 1**, and Revision 2 is the artifact its findings
produced.

Dependency status at the time: the branch is cut from the tip carrying both
prerequisites — `z8pmx9md71` (the typed permissions layer, which supplies
`MESSAGES_DEBUG_READ`) and the `z8pmx9mf1b` chats surface. The pull request
targets `main`, at the owner's instruction.

## Plan Summary

One translated query parameter, one new API-client function, one pure decision
module, one new component pair, and four small edits — shaped so that none of the
three existing layers it stands on (permissions, redaction, the chats screen)
changes its contract.

The wire name `include_debug` is confined to `src/api/chat.ts`: `ChatMessagesParams`
carries a UI-level `includeDebug?: boolean` and `getChatMessages` translates it,
so the source-policy rule asserting one home for the spelling is *true* rather
than allowlisted. The badge is driven by `hasDiagnostics(message)` (`=== true`),
never by the payload's presence, because the 1 MiB page budget decouples them.
The panel is rendered only when open — so an unopened row mounts **no query
observer at all** — and it **latches** its source in a `useState` initialiser, so
flipping the opt-in off cannot convert N open panels into N simultaneous
requests. `canRead` is threaded into the query's `enabled`, matching the
`message-media.tsx` precedent, which is what gives `AC-3` an executable guard.
The debug endpoint's unspecified envelope is decided on the **key**: unwrap a
sole `metadata_debug`, keep an object carrying siblings, and render nothing at
all — silently — for anything that is not a non-empty object.

## Risks

- `metadata_debug` is arbitrary server-authored content of unknown schema and
  unknown sensitivity (system prompts, model parameters, customer PII, references
  to configured credentials), put on screen verbatim behind a single permission
  with no field-level redaction. That is the ticket's stated purpose and the
  backend is the authority on who may read it; the plan records it explicitly
  rather than leaving it implicit.
- A permission downgrade that does **not** end the session leaves an
  already-fetched payload resident for up to its 60 s `gcTime` while the surface
  itself disappears. The mitigation depends on an administrative permission change
  bumping the token epoch, which `src/lib/http.ts` already handles — an
  assumption, stated as one.
- The debug endpoint's response envelope is **unverified against a live server**
  (§12; no backend reachable from this environment). The design makes the unknown
  safe instead of guessing at it.
- `keepPreviousData` means that in the window just after the opt-in flips, the
  rows on screen belong to the previous un-embedded page, so opening a badge then
  issues one per-message fetch even though the embedding page is in flight.
  Self-correcting, and the latch makes it strictly a one-request event.

## Assumptions

- An administrative permission change bumps the token epoch and forces a
  sign-out.
- `results()` unwraps `{code, message, results}` before `debugPayloadOf` sees
  anything, so no transport envelope can reach the screen.
- `invalidateQueries` refetches only **active** observers by default, so a send
  costs one page refetch rather than one per cache variant.
- Ordinary diagnostics payloads are a few KB; the 1 MiB page budget is the
  pathological case, not the common one.

## Open Questions

- None blocking. The debug endpoint's envelope stays unproven by design and is
  carried into `implement.md > Known limits` rather than guessed at.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory
> only:** they inform the owner; they never block the decision (RP-2). The full
> finding-by-finding table, with the owner's response to each, is in
> `plan.md > Panel response` and is not duplicated here.

**32 findings over Revision 1**, across three lenses — **accepted and folded into
the design: 14; accepted as documentation: 6; answered without a design change:
9; declined: 3.** Two findings changed `spec.md` itself (`AC-26` and `AC-27` were
added at review). Revision 2 is the result.

Four findings were raised **independently by two lenses**, and they are the ones
that mattered most:

| Raised by | Sev | Finding | Disposition |
|---|---|---|---|
| senior 1 / security 2 | major | Source-policy rule 4 contradicted the code the plan itself wrote — `include_debug` would have lived in `message-view.tsx` too, so the rule would have failed the build on the day the feature landed. | **Accepted, and the design moved rather than the rule.** Both lenses offered an allowlist; an allowlist turns a rule into an exemption. Instead the parameter is translated in `src/api/chat.ts`, so the rule is true. This also removed `includeDebugParam` entirely, and `AC-6` is now asserted against the **serialised URL** — stronger evidence than the one it replaced. |
| senior 3 / security 3 | major | The maskable-field rule was shape-matched and trivially evadable: `== false`, `!== true`, `?.`, bracket access, destructuring, Yoda. | **Accepted** — replaced with a containment rule plus a `=== false` net, and every evasion spelling the lenses named was added to the mutation pass. All four were later killed (`implement.md` E1–E4). |
| senior 5 / security 4 | major | The panel's `enabled` omitted the permission, unlike the `message-media.tsx` precedent, leaving `AC-3` with **no executable guard anywhere**. | **Accepted in full**, both halves: `canRead` threaded into `enabled`, and a call-site containment rule so a future ticket cannot call `getMessageDebug` from an ungated surface. |
| performance 7 / senior 11 | minor | `['message-debug', id]` dropped the `chat_jid` discriminator its sibling key carries, so a cached payload could serve after a device switch. | **Accepted** — the key matches `['media', id, chat_jid]`, with a bounded `gcTime` alongside. |

Three findings were **declined**, with reasons recorded in `plan.md`:

1. Forcing the embed off while searching (performance 1) — a control that
   silently turns itself off is the "looks broken" failure `AC-5`/`AC-8` exist to
   avoid. A 300 ms debounce was adopted instead.
2. Collapsing open panels when the opt-in is toggled (performance 2) — it
   discards work the operator did. The source latch was adopted instead.
3. Pinning the debug endpoint's real shape against a live `GET` (security 1) — no
   gowa backend is reachable from this environment, and claiming an observation
   that was not made would be worse than a documented assumption. Recorded in
   `implement.md > Known limits` as undone rather than claimed.

One finding is worth naming because the panel corrected a factual error rather
than a preference: Revision 1 claimed a disabled `useQuery` "runs no hook", which
is not true of React (senior 9). The corrected guarantee is stronger — an
unopened row does not render the panel at all, so it mounts no observer.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every acceptance criterion; its "Files to
  change" list is complete and matches what was actually changed; and it is the
  smallest change that satisfies the spec — three existing modules consumed
  unchanged, one new decision module, one new component, four small edits, no new
  dependency, no deployment runtime file. The advisory panel's four
  independently-duplicated `major` findings were each resolved by **moving the
  design**, not by widening a rule, and the two findings that could not be
  resolved in this environment were converted into acceptance criteria (`AC-26`,
  `AC-27`) or recorded as known limits.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken at the time. Under the workflow as written this decision would not
  have been recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered; answering them is what
  would make this gate record genuine rather than reconstructed.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-15 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Confirm at implementation time that the `Cc`/`Cf` strip reused from
   `surfaces.ts` does not flatten the pretty-printed payload — assert the
   rendered indentation, do not assume the reuse is correct.
2. Run the mutation pass named in the validation strategy, including the four
   evasion spellings the security lens listed by name; a mutant that survives is
   a rule that reads stronger than it is.
3. Record the debug endpoint's unverified envelope in `implement.md` as a known
   limit, explicitly as undone rather than observed.
4. Record the permission-downgrade/`gcTime` residency window as a stated
   assumption, not an implicit one.
5. Compare the test-count baseline (34 files / 642 tests) after the change, so a
   suite that silently stopped collecting a file is visible.
