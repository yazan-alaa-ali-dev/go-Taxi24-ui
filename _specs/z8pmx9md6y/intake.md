---
ticket: z8pmx9md6y
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6y"
  github: ""
---

# Intake — 2 · Build the single-source-of-truth auth session store on cookies

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9md6y` |
| Title | 2 · Build the single-source-of-truth auth session store on cookies |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9md6y |

> **Depends on:** `z8pmx9md6x` · **Blocks:** `z8pmx9md6z`, `z8pmx9md70`, `z8pmx9md71`

## Goal

The backend removed basic auth entirely and replaced it with a JWT access token
plus an opaque refresh token. The dashboard has **no session layer at all**:
ticket 1 deleted the credential it used to hold and put nothing in its place, so
**every guarded endpoint answers 401 today**.

Build the **one place** the session lives — the tokens, the access token's
absolute expiry, and the user object with its permissions — persisted through
**cookies only**.

## Why "one place" is the requirement

Three later tickets stand on it — the login screen, silent refresh, and the typed
permissions layer — and **each of them is a different reason to reach for the
session**. If more than one module can answer *"what is the current session?"*,
**they will disagree, and the disagreement will be an auth bug**.

## User story

> As **a System Admin**, I want the session (tokens, user, permissions) to live
> in **one single source of truth** persisted in **cookies, never in
> localStorage**, so that **no part of the app invents its own copy of the auth
> state and the tokens are not sitting in a storage the whole page can trivially
> dump**.

## Scope as qualified

**Storage and state only:** no login screen, no refresh scheduler, no
permission-driven UI.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.**

## Open questions

Recorded with the answers the delivered design embodies.

1. **Are cookies chosen because they are XSS-safe?**
   **Answer: no — and the spec says so explicitly.** The choice is deliberate and
   is **not** a claim of XSS safety; the reasoning and its limits are recorded in
   *Known limits*.

2. **Where is `expires_in` converted?**
   **Answer: once, inside the store, at the moment the pair is stored.** It
   describes the **access token alone**, and converting it anywhere else — or
   more than once — is how two modules come to disagree about when a session
   ends.

3. **How many modules may touch `document.cookie`?**
   **Answer: one** — a cookie adapter, and nothing else in the source.

4. **What attributes does every cookie carry?**
   **Answer: `SameSite=Strict`, `Path=/`, and `Secure` when the page is
   `https:`.**

5. **What lifetime does each cookie get?**
   **Answer: its own token's.** The access cookie lives as long as the access
   token; the refresh cookie as long as the refresh token.

6. **Can this ticket create a session?**
   **Answer: no — deliberately.** It can only **rehydrate** one that already
   exists. Creating one is the next ticket.

## Readiness Status

`READY`
