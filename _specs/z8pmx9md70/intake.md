---
ticket: z8pmx9md70
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md70"
  github: ""
---

# Intake — 4 · Add silent refresh, 401 recovery and token rotation

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9md70` |
| Title | 4 · Add silent refresh, 401 recovery and token rotation |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9md70 |

> **Depends on:** `z8pmx9md6z` · **Blocks:** `z8pmx9md71`

## Goal

Ticket 3 made a session **creatable**. It did not make one **survivable**.

The access token lives **fifteen minutes**, and nothing in the bundle renews it —
so every session has a hard fifteen-minute ceiling, and the way a user discovers
it is a 401 **in the middle of whatever they were doing**, followed by a login
screen, because the previous ticket correctly reads a refused token as a session
ending. **Reloading does not help**: boot sees an expired access cookie, drops
it, keeps the refresh token and gives up — with a comment saying recovery belongs
to this ticket.

That refresh token is good for **thirty days**, and the server hands out an
expiry for the express purpose of letting the UI renew before the deadline. This
ticket spends both.

## What it adds

1. a **proactive schedule** that renews before the expiry elapses;
2. a **reactive path** that turns a 401 into **exactly one** refresh and a replay
   of the request that failed;
3. **rotation** — the server revokes the old refresh token on every successful
   call, so **both halves of the pair must be replaced together** or the next
   refresh triggers reuse detection and revokes the whole family;
4. a **clean end** when the refresh genuinely fails: full teardown, socket
   closed, login screen, **with the right sentence on it**;
5. a **WebSocket** that carries the access token and is reopened after every
   rotation, because the principal is frozen at the handshake.

## User story

> As **a Normal User**, I want my session to **refresh silently before the access
> token expires**, and to be logged out cleanly when the refresh genuinely
> fails, so that **my work is never interrupted mid-operation by a surprise 401,
> and a dead session never lingers in a half-working state**.

## Scope as qualified

**The session's lifetime.** Permission-driven UI is the next ticket.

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

1. **Is the refresh token read from the cookie at the moment of use?**
   **Answer: no — and this changed the specification.** Doing so narrows a
   reuse-detection window by **opening a principal-substitution one**, which is a
   worse trade.

2. **How many refreshes may one 401 cause?**
   **Answer: exactly one**, followed by a replay of the failed request.

3. **Must both tokens be replaced together?**
   **Answer: yes — rotation makes it mandatory.** Replacing one half leaves the
   next refresh presenting a revoked token, which triggers reuse detection and
   revokes the **whole family**.

4. **Why must the socket be reopened after a rotation?**
   **Answer: because the principal is frozen at the handshake** — a rotated token
   does not reach a socket that is already open.

5. **Where do the three pieces live, and what does each know?**
   **Answer: the boundaries are the whole design.** The rotation itself, single
   flight, lives with the tokens; the proactive schedule knows only **when** the
   access token dies; the reactive path knows only that **a request got a 401**.
   Nothing new is added to the session's ownership or to the socket's
   reconciliation idiom.

## Readiness Status

`READY`
