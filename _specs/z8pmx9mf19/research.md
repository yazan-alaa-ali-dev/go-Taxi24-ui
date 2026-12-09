---
ticket: z8pmx9mf19
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf19"
  github: ""
---

# Research — 9 · The account devices surface

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| the account-devices endpoint | Reads the **device rows** — the same rows the reply path itself reads. **This is the authoritative membership source.** |
| the filtered device listing | Reads the **live registry**: it carries connection state but **cannot show a row the registry did not load**. Useful as a join, fatal as a source. |
| the reorder endpoint | Requires the **complete** list, so a membership list built from the registry submits a list missing devices and is refused. |
| the webhook configuration endpoint | Emptying the URL is a **deletion** — URL, secret and event list — after which events fall back to the **deployment-wide** list. |
| the webhook-enabled endpoint | **Silence**: nothing delivered, nothing falls back, and the agent bridge is not called. |
| `src/features/devices/webhook-dialog.tsx` | Where both operations meet, and where the secret must never be rendered. |
| `src/features/devices/create-device-dialog.tsx` | The generic device creation the seeded ordinary role actually holds a permission for. |
| `src/lib/query-keys.ts`, `src/lib/source-policy.test.ts` | The shared key builder, and the repository's executable-rule idiom. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change; no dependency added. |
| `.github/workflows/*`, `vite.config.ts`, `package.json`, `index.html` | **Deployment runtime files — read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the account detail page** — the panel replaces the empty state and the
  duplicated count.
- **the webhook dialog** — the delivery switch, the deletion confirmation, the
  read-only arm, and a never-rendered secret.
- **the device card and creation dialog** — small prop changes.
- **the shared key builder and the executable rules.**

## Risks & unknowns  <!-- RS-4 -->

1. **Building membership from the registry silently drops devices** — and the
   damage surfaces one step later, when the reorder submits an incomplete list
   and is refused. The join must be a **left join on the rows**.
2. **Deletion and silence look identical in the UI and are opposite in effect.**
   Conflating them either **leaks a customer's events to the wrong endpoint** or
   **silently stops answering them**.
3. **Taking the generic device-creation action away would replace a working
   button with a guaranteed refusal** for the seeded ordinary role — a
   regression dressed as a scope tightening.
4. **A rendered webhook secret is a disclosure** on a screen an account
   administrator opens routinely.
5. **Skipping TLS verification without stating its consequence** invites an
   operator to disable it casually.
6. **A non-`https:` URL accepted silently** is the same class of problem one
   level down.
7. **A refusal oracle** can be widened accidentally by a criterion phrased more
   broadly than the behaviour it is about.

## Open questions  <!-- RS-5 -->

> All settled before implementation — **two changed the specification, and three
> criteria were added.**

1. **Rows or registry?** → **Rows**, left-joined with the registry.
2. **Does the generic creation action move?** → **No.** The criteria were amended
   rather than shipping a guaranteed refusal.
3. **What was narrowed?** → The refusal-oracle criterion, to the case it is
   actually about.
4. **What was added?** → The secret is masked; skipping TLS verification states
   its consequence; a non-`https:` URL is noticed.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Both of this screen's defining problems are **wire-level facts**, not UI
  choices — which is why they belong in the research record rather than in the
  design.
