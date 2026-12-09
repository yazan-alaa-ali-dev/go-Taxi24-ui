---
ticket: z8pmx9m6ag
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ag"
  github: ""
---

# Intake — 24 · Enforcement

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6ag` |
| Title | 24 · Enforcement — `Require()` on every route, boot-time policy coverage, and complete basic-auth removal |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6ag |

> **Depends on:** 22, 23 · **Blocks:** 25, 26

## Goal

Tickets 22 and 23 built an identity — users, roles, a permission catalogue, a JWT
service and a middleware that turns a bearer token into a principal. **None of it
decides anything yet**: the middleware identifies and passes every request
through, and HTTP basic auth is still the only thing that guards a route.

Turn identity into **authorization**, and delete the old mechanism **in the same
change**, so there is never a deployment running two half-enforcing schemes at
once.

## User story

> As the operator of a gateway that fronts several customers' WhatsApp numbers, I
> want every endpoint to state the permission it requires and the server to
> **refuse to boot** if any endpoint was left unclassified, so that a read-only
> user cannot send a message and a forgotten route cannot ship silently open.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (C-4). But note the rollback shape below — this is the one ticket in the
series with no configuration-level rollback.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Is there a transition period with both schemes active?**
   **Owner decision: no.** No mode flag, no dual-auth window. JWT is the only
   path the moment this ships (C-1) — which is precisely why basic auth is
   deleted **in the same change** rather than flagged off.

2. **What is the rollback, then?**
   **Answer: redeploy the previous binary** (C-2). Because basic auth is deleted
   rather than disabled, **no configuration-level rollback exists**. The database
   needs none.

3. **How is a route's permission discovered?**
   **Answer: it is not discovered — it is written.** The permission is a
   compile-time constant on the route line; **nothing matches request paths at
   runtime** to look up a policy (REQ-2). There is no second source of truth.

4. **What happens if someone forgets a route?**
   **Answer: the server refuses to boot** (REQ-3, NFR-3). Not a silent grant, and
   not a silent denial discovered in production. The public allowlist is a
   **closed, explicitly enumerated** set (REQ-4).

5. **Is "not logged in" the same answer as "not allowed"?**
   **Answer: no — 401 for "who are you", 403 for "I know you and you may not"**
   (REQ-5) — while a denial reveals nothing beyond the status code and a stable
   machine code (NFR-4).

6. **Does the guard cost a query?**
   **Answer: zero.** It reads the in-memory principal ticket 23 built (NFR-1).

7. **How does a browser authenticate a WebSocket?**
   **Answer: a bearer token as a query parameter**, because a browser cannot set
   a header on a WebSocket (REQ-9).

8. **May route registration order change?**
   **Answer: no.** Path prefixes and group structure stay as they are — and in
   particular the documented device-middleware group hazard must not be disturbed
   (NFR-2).

## Readiness Status

`READY`
