---
ticket: z8pmx9mv3v
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3v"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/14"
---

# Research — 12 · A message's AI diagnostics, behind an explicit opt-in

> **Backfilled record (2026-09-19).** Reconstructed from `plan.md` and `spec.md`,
> which carry the findings this investigation would have produced. It documents
> what the codebase looked like to the work, not a `/research` run that happened
> on 2026-09-15.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/api/chat.ts` | Owns `ChatMessagesParams` and `getChatMessages`, and the `MessageInfo` wire type carrying `has_debug` / `metadata_debug`. This is where the `include_debug` spelling belongs — and, by the design chosen, the **only** file in `src/` that may contain it. |
| `src/api/message.ts` | The message endpoint family; `getMessageDebug` joins it, so the per-message diagnostics read lives beside the other message clients rather than inside a component (REQ-14). |
| `src/lib/redaction.ts` | Already exports `hasField` and — written for this exact field — `hasDiagnostics`, whose doc comment already states that `=== true` is the only correct test. **Nothing is added here**; the ticket consumes it. |
| `src/lib/permissions.ts` | Already carries `MESSAGES_DEBUG_READ` (`messages.debug.read`), documented as "read `metadata_debug` and `has_debug`". **Nothing is added here either.** |
| `src/lib/surfaces.ts` | Owns `displayText`, the single control/format strip used for one-line labels. Relevant as a reuse candidate — and as the source of the one real defect the work found (see Risk 6). |
| `src/pages/chats.tsx` | Resolves permission booleans once, above the list, and passes them down. Its own header comment explains why: `MessageView` holds the composer's `draft` in the component that renders the rows, so a hook there re-evaluates per keystroke. Three booleans are already hoisted; a fourth is the whole change here. |
| `src/features/chat/message-view.tsx` | The toolbar, the message query (`['chat-messages', chat.jid, {…}]`), the search input, and `MessageBubble`. Everything the opt-in touches: the switch, the query key, `gcTime`, and the row prop. |
| `src/features/chat/message-media.tsx` | The house precedent for a per-message, permission-gated, lazily-fetched attachment: `enabled: open && canDownload`, and the cache key `['media', id, chat_jid]`. Both shapes are what the new panel is measured against. |
| `src/components/shared/can.test.tsx` | Documents the constraint that dominates the whole design: **there is no component renderer in this test environment** — no jsdom, no React Testing Library — and assertions on output are made with `react-dom/server`. |
| `src/lib/source-policy.test.ts` | The repository's executable source policy — textual rules over `SOURCES`. It is the only reach a suite with no renderer has, and the idiom already used for exactly this. `stripComments` runs before any rule matches. |
| `src/main.tsx` | The QueryClient defaults — it sets only `retry` and `refetchOnWindowFocus`, so there is **no** default `gcTime`/`staleTime`. That is what makes cache growth a real question here. |
| `src/lib/http.ts` | `results()` unwraps the `{code, message, results}` envelope before any caller sees a body, and handles the token-epoch sign-out that a permission downgrade depends on. |
| `src/features/settings/webhook-dialog.tsx` | The existing precedent for bounding `gcTime` on a query whose payload holds a secret. |
| `docs/gowa-frontend-reference-ar.html` | The backend contract: §04 (the permission catalogue, `messages.debug.read`), §08 (the `metadata_debug` opt-in, the 1 MiB page budget, `GET /message/{id}/debug`), §09 (redaction — masking is **key deletion**), §11 (the UI work list), §12 (the note that these three names are **not** in `openapi.yaml`). |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `.claude/project-config.yaml` | `validation_checks` / `validation_profiles` — profile `ui-source` is the one a change under `src/` selects. |
| `vite.config.ts` | Read only. Its existing `resolve.alias` is what lets `vitest` resolve `@` in the new test files, which is why no config change is needed. |
| `package.json` | Read only. Confirms no new dependency is required — the feature uses `lucide-react`, `@tanstack/react-query` and `shadcn/ui`, all already present. |
| `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `index.html` | **Deployment runtime files — read only to understand them; never modified** (GU-2). Nothing here requires them. |

## Possibly affected services / layers  <!-- RS-3 -->

- **`src/api/`** — one new optional param on the chat messages client, one new
  message client function. No response type changes shape; `has_debug` and
  `metadata_debug` already exist on `MessageInfo`.
- **`src/lib/`** — one new module (`diagnostics.ts`) holding every decision as a
  pure function, because a decision written inline in JSX is a decision no test
  in this environment can reach. `redaction.ts` and `permissions.ts` are consumed
  unchanged; `surfaces.ts` is consumed for the one-line failure label.
- **`src/features/chat/`** — one new component pair (badge + latched panel) and
  edits to `message-view.tsx`.
- **`src/pages/chats.tsx`** — one hoisted boolean.
- **Not affected:** the composer, paging, media download, the WebSocket event
  stream (no arm touches the new key), the device store, and every other feature
  directory.

## Available validation commands  <!-- RS-3 -->

Listed, **not run** at this stage. Canonical set:
`project-config.yaml > validation_checks`.

| Check | Command |
|-------|---------|
| ui-typecheck | `npm run typecheck` |
| ui-lint | `npm run lint` |
| ui-test | `npm run test` |

Profile `ui-source` requires all three. Baseline before the change: **34 files,
642 tests** — recorded so that a suite which silently stopped collecting a file
is visible afterwards.

`npm run format:check` exists but is **not usable as a gate here**: it fails on
478 files at baseline, including files this ticket never touches, because the
working tree is CRLF under `core.autocrlf=true` while prettier defaults to
`endOfLine: lf`. Pre-existing and environment-level.

## Risks & unknowns  <!-- RS-4 -->

1. **The 1 MiB page budget decouples the badge from the payload.** A message past
   the budget reports `has_debug: true` and carries no `metadata_debug`. Any
   design that reads the badge off the payload is wrong in exactly the case that
   matters.
2. **Masking is key deletion, and both wrong spellings look right.**
   `has_debug === false` and `metadata_debug || {}` are the two natural readings
   and both are defects. The correct test is key presence, or `=== true`.
3. **A caller without the permission is ignored silently — there is no `403`.**
   So no error state may ever be built out of the fields' absence, and a control
   that fires such a request is a control that looks broken to its user.
4. **There is no component renderer.** Anything asserted about rendered output
   must go through `react-dom/server`, and anything beyond that must be asserted
   textually in `source-policy.test.ts`. This is the constraint that shapes the
   whole design: decisions get lifted into pure functions, components stay thin.
5. **A textual source rule is only as strong as its spelling.** A shape-matching
   rule over `has_debug` is evadable by `?.`, bracket access, destructuring and
   Yoda comparisons — so a containment idiom is needed, and the evasions must be
   tested as mutants rather than assumed.
6. **`displayText`'s strip is `[\p{Cc}\p{Cf}]`, and `Cc` includes `U+000A`.**
   Reusing it on a pretty-printed payload flattens the indentation. The reuse
   looks correct and is not; only a test on the rendered indentation catches it.
7. **No default `gcTime`/`staleTime` exists**, and `includeDebug` adds a ≤1 MiB
   cache variant per `(jid, search, offset, mediaOnly)`. With `keepPreviousData`
   in play, an un-debounced search would pull one such page per keystroke.
8. **Recomputing the panel's source per render is an N+1.** Flipping the opt-in
   *off* replaces every row with one carrying no payload, so every open panel
   flips `embedded → fetch` and one switch flip becomes N simultaneous requests.
9. **A disabled `useQuery` still creates an observer** — React does not skip the
   hook. "No request" and "no observer" are different guarantees, and only the
   second is achieved by not rendering the panel at all.
10. **A per-message cache key without the chat scope can serve across a device
    switch.** The sibling key (`['media', id, chat_jid]`) already carries the
    discriminator; a new one that drops it is a regression against precedent.
11. **`metadata_debug` is arbitrary server-authored content of unknown schema and
    unknown sensitivity** — system prompts, model parameters, customer PII,
    references to configured credentials. Putting it on screen is the ticket's
    purpose; what the UI controls is exposure surface, lifetime and bulk egress.
12. **The debug endpoint's envelope is unspecified** (§12) and no backend is
    reachable from this environment to observe it. It cannot be resolved here —
    only made safe.

## Open questions  <!-- RS-5 -->

> All were settled before implementation; the answers are the ones the delivered
> design embodies. None remained open.

1. **Badge source — `has_debug` or the payload?** → `has_debug`, tested
   `=== true` (Risk 1).
2. **Where is the permission resolved?** → Once in `src/pages/chats.tsx`, passed
   down as a bare boolean; no hook and no `<Can>` inside the row (Risk: keystroke
   re-render).
3. **Absent vs disabled for an unpermitted principal?** → Absent from the DOM
   (Risk 3).
4. **How is `AC-3` given an executable guard?** → `canRead` goes into the
   query's `enabled`, not only into the JSX, matching the `message-media.tsx`
   precedent, and is asserted textually.
5. **How is the unknown response envelope handled?** → Decide on the key: unwrap
   when `metadata_debug` is the object's **sole** key, render the object as-is
   when it carries siblings, and render **nothing at all** when the answer is not
   a non-empty object. No arm invents an error (Risk 12).
6. **How is cache growth bounded?** → A 300 ms search debounce on the value
   entering the query key, and a bounded `gcTime` on both the debug query and the
   embedded page variant. `staleTime: Infinity` on the debug query prevents
   refetch without extending retention (Risk 7).
7. **Is the per-render source recomputation acceptable?** → No; the panel latches
   its source in a `useState` initialiser, so a fetch is reachable only by an
   operator opening a row (Risk 8).

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- No validation or test command was executed here; the baseline figures above
  were recorded for comparison at `/verify`.
