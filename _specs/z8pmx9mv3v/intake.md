---
ticket: z8pmx9mv3v
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3v"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/14"
---

# Intake — 12 · A message's AI diagnostics, behind an explicit opt-in

> **Backfilled record (2026-09-19).** This ticket was delivered directly rather
> than through the seven staged commands (see `ticket.md > Delivery note`). This
> file is a retroactive intake record reconstructed from `spec.md` and `plan.md`
> — it documents the request as it was actually scoped, and it does **not**
> claim that an `/intake` stage ran on 2026-09-15.

## Ticket Reference

| Field   | Value                                                               |
| ------- | ------------------------------------------------------------------- |
| Slug    | `z8pmx9mv3v`                                                        |
| Title   | 12 · Show a message's AI diagnostics behind an explicit include_debug opt-in |
| Owner   | developer                                                           |
| Created | 2026-09-15                                                          |
| ClickUp | https://app.clickup.com/t/z8pmx9mv3v                                |

## Goal

Make the `metadata_debug` payload the backend stores against a message reachable
from the conversation the operator is already reading — behind an explicit
opt-in, so that reading a conversation never becomes a diagnostics download, and
behind `messages.debug.read`, so that a principal without the permission sees no
surface at all.

## User story

> **As** an Account Administrator,
> **I want** to see the AI diagnostics stored against a message, and to ask for
> them explicitly rather than on every page load,
> **so that** I can explain why the agent answered the way it did without turning
> every conversation read into a diagnostics download.

## Scope as qualified

Three surfaces, one permission:

1. One opt-in control on the messages toolbar, off on first load, that adds
   `include_debug=true` to the message query.
2. A per-message badge driven by `has_debug === true`, shown whether or not the
   opt-in is on.
3. A collapsed per-message panel that renders the embedded payload when the page
   carried one, and otherwise fetches `GET /message/{message_id}/debug` for that
   one message, on open.

## Readiness checks

- [x] The request has a clear, single focused outcome (one ticket = one outcome).
- [x] The goal is stated in one or two sentences.
- [x] Success is describable in observable, testable terms.
- [x] No hard-stop condition applies (see `CLAUDE.md > Hard stop conditions`).
- [x] Any deployment runtime file impact is known and called out below.

## Deployment runtime impact

**No.** The deliverable is confined to the chats surface: two API-client edits,
one new pure decision module, one new component, and three small edits under
`src/`. No **deployment runtime file** (`.github/workflows/ci.yml`,
`.github/workflows/release.yml`, `vite.config.ts`, `package.json`,
`index.html`) is in scope, and no runtime dependency is added — `vitest` already
resolves the `@` alias through the existing `resolve.alias` in `vite.config.ts`.

## Open questions

The questions below were the ones the work actually turned on. Each is recorded
with the answer the delivered design embodies — reconstructed from `plan.md`, not
from a contemporaneous intake conversation.

1. **Does the badge follow `has_debug`, or the presence of `metadata_debug`?**
   **Answer: `has_debug`, tested as `=== true`.** The page carries a 1 MiB
   embedding budget (§08), so a message past that budget still reports
   `has_debug: true` with no payload attached. A badge driven by the payload's
   presence would silently disappear for exactly the messages the operator most
   needs to open. (`AC-10`, `AC-11`.)

2. **What does the UI do when a maskable field's key is absent?**
   **Answer: nothing at all.** Masking is key deletion (§09), so absence is a
   normal, expected state — not an error. No toast, no banner, no retry, no
   placeholder, and no `metadata_debug || {}` default. (`AC-20`.)

3. **Does the control disable itself for a principal without the permission?**
   **Answer: no — it is absent from the DOM.** A caller without
   `messages.debug.read` who sends `include_debug=true` is ignored **silently**
   by the backend (no `403`), so a rendered-but-inert control is a control that
   looks broken. (`AC-2`.)

4. **Where is the permission resolved?**
   **Answer: once, in `src/pages/chats.tsx`, passed down as a boolean.**
   `MessageView` holds the composer's `draft` in the same component that renders
   the rows, so a permission hook placed there is re-evaluated per keystroke. The
   file already hoists three such booleans for this reason; a fourth joins them.
   (`AC-4`, `NFR-2`.)

5. **What is the response envelope of `GET /message/{message_id}/debug`?**
   **Answer: treated as unproven.** §12 records that the endpoint is absent from
   `openapi.yaml`, and no gowa backend is reachable from this environment. The
   design therefore decides on the **key**, not the value's shape, and renders
   nothing at all for an answer it does not recognise. Recorded as a known limit
   rather than resolved. (`AC-26`, `implement.md > Known limits`.)

6. **Is the opt-in persisted across reloads?**
   **Answer: no.** It is component state that dies with the page — which is what
   `AC-5` ("off on first load") requires.

## Readiness Status

`READY`
