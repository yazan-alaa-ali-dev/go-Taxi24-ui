---
ticket: z8pmx9md6z
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6z"
  github: ""
---

# Intake — 3 · Replace the connect screen with JWT login, logout and a route guard

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9md6z` |
| Title | 3 · Replace the connect screen with JWT login, logout and a route guard |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9md6z |

> **Depends on:** `z8pmx9md6x`, `z8pmx9md6y` · **Blocks:** `z8pmx9md70`

## Goal

Ticket 1 deleted the credential the dashboard used to hold and made every request
same-origin. Ticket 2 built the one place a session lives — but deliberately
stopped short of creating one: **it can only rehydrate a session that already
exists**.

So **nothing in the shipped bundle can produce that session**, every guarded
endpoint answers 401, and the dashboard is unusable end to end.

Close that gap. **This is the first ticket in the chain a human can actually see
working.**

## What replaces the connect screen

The obsolete page still asks for a *Server URL*, a *username* and a *password*
and validates them by probing a device listing — **none of which exists any
more**. It is replaced by three things:

1. a **login screen** that exchanges username and password for a token pair;
2. a **route guard** that refuses every application route without a session and
   returns the visitor to where they were going after they sign in;
3. a **logout** that revokes the refresh-token family server-side and tears down
   the local session, the query cache and the WebSocket.

## User story

> As **a Normal User**, I want to sign in with **username and password** and sign
> out cleanly, so that **I can reach the dashboard with a real session instead of
> the removed basic auth, and I can end that session on demand**.

## Scope as qualified

**Sign-in, sign-out and routing.** Silent refresh and 401 recovery are the next
ticket; permission-driven UI is the one after.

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

1. **Is ending a session a procedure or a state change?**
   **Answer: a state change — and this is the organising decision.** A logout
   button, an expired token, and a server that refuses a token it used to accept
   are **triggers**; the teardown is **one outcome** that everything else reacts
   to: cookies and store cleared inside the store action, the query cache
   cancelled then emptied by an edge-triggered effect, the socket closed because
   its reconciler already reads the store, and the route guard re-rendering
   because the status changed.

2. **Are "the user signed out" and "the server refused the token" the same
   event?**
   **Answer: no — and treating them as one was the decisive defect** in the first
   design. They share a teardown; they do not share a cause, and they must not
   share a report.

3. **How many fields does the login form have?**
   **Answer: exactly two** — and **no field that names a backend address**
   (REQ-1).

4. **What does the login request carry?**
   **Answer: the two credentials and nothing else** (REQ-2) — and the request
   itself carries **no** bearer (REQ-5).

5. **What happens to the destination a visitor was refused?**
   **Answer: they are returned to it after signing in**, or to the root when
   there was none (REQ-4).

6. **Is the response trusted?**
   **Answer: validated for shape first**, then handed to the store, which remains
   the sole holder of the session (REQ-3).

## Readiness Status

`READY`
