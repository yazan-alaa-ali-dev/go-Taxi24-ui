---
ticket: z8pmx9mv3w
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mv3w"
  github: "https://github.com/yazan-alaa-ali-dev/go-Taxi24-ui/pull/15"
---

# Intake — 13 · A voice note's transcript, beneath its existing player

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands (see `ticket.md > Delivery note`). Reconstructed from
> `spec.md` and `plan.md`; it does **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mv3w` |
| Title | 13 · Show a voice note's transcript beneath its existing player |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mv3w |

## Goal

An operator reading a conversation today has **no way to know what is in a voice
note without playing it**. The backend already transcribes them and already ships
the result on the message row — **so the text is arriving and being thrown away
by the UI on every conversation load**.

Make that text readable **where the operator already is**, at **no network
cost**, without touching a single thing about how the audio plays or downloads,
and **without ever building a UI state out of a field's absence**: all three
fields are **deleted from the JSON** for a principal without the transcript
permission, with **no 403 and no marker**.

## User story

> **As** an Account Administrator, **I want** to read the text of a voice note
> beneath its player, with the audio still playing exactly as it does today,
> **so that** I can skim what a customer said without listening to every
> recording, and still listen when the wording matters.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (NFR-6). No new runtime dependency, and no change to `vite.config.ts`,
`package.json`, `index.html` or the two workflow files.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Does this add a request?**
   **Answer: none.** The conversation page's request profile afterwards is
   **identical** — same URL, same parameters, same count. The API modules are
   **not edited**, and that is an acceptance criterion, because a new field there
   would be a new request the ticket promised not to make.

2. **Does a `pending` transcript poll?**
   **Answer: no timer, no spinner, no refetch.** A pending transcript is **a fact
   about the server, not work happening in this browser**.

3. **What does an absent key produce?**
   **Answer: nothing at all** — no error, no toast, no banner, no placeholder, no
   retry. **The backend does not distinguish "no transcript stored" from "not
   yours to see", and the UI must not invent the distinction.**

4. **What about an empty transcript on a `done` status?**
   **Answer: nothing at all.** Announcing an empty field is **exactly the
   distinction the redaction rule deletes**, and this app must not restore it.

5. **What if the status is one this UI does not recognise?**
   **Answer: nothing at all** — never treated as done, never a crash. The same
   rule applies to a malformed language code: **validation, not translation.**

6. **Does key presence gate an action?**
   **Answer: never.** Whether the surface exists is answered by the permission
   list; whether one message carries a transcript is answered by the key; **the
   two authorities stay separate modules**.

7. **How is a right-to-left transcript handled?**
   **Answer: per-element automatic direction on the text only.** An
   attacker-chosen right-to-left opening character **may reorder the transcript's
   own text; it may not move the marker that identifies the text as a
   transcript.**

## Readiness Status

`READY`
