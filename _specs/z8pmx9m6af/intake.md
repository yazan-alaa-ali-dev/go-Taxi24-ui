---
ticket: z8pmx9m6af
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-01
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6af"
  github: ""
---

# Intake — 23 · Login and tokens

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6af` |
| Title | 23 · Login and tokens — JWT access/refresh service, `/auth` endpoints, and the Authenticate middleware |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6af |

> **Depends on:** 22 · **Blocks:** 24, 25, 26

## Goal

Make it possible to **obtain and verify a token**. Today the only credential this
gateway understands is a flat `APP_BASIC_AUTH` list: one shared password, no
identity, no roles, no revocation, and a base64 string that never expires sitting
in **every browser's WebSocket URL**. Ticket 22 shipped the identity rows;
nothing reads them.

This is the first ticket that turns a stored identity into a request the server
can attribute to a person.

## The deliberate half-step

It **identifies without denying**. Basic auth stays the enforcer until ticket 24
replaces it, so there is **no commit at which neither mechanism guards the
routes**.

## User story

> As an operator of a shared gateway, I want each person to log in with their own
> username and password and receive a short-lived token, so that disabling one
> person or lowering their role takes effect at once instead of requiring a
> password rotation that logs everybody out.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No** (C-3). **No migration either** (C-2) — the refresh-token table, its three
indexes and the rotation invariant shipped with ticket 22.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Where does the token service live?**
   **Answer: split.** A **leaf** token package that imports nothing from this
   repository, and a **usecase** that orchestrates over the repository. The
   upstream plan put the service in the leaf package; that would give it a
   repository dependency and reintroduce exactly the placement ticket 22
   rejected — and a leaf cannot be one half of an import cycle with the handler
   packages ticket 24 will wire a permission constant into (C-1).

2. **Is the signing algorithm negotiated?**
   **Answer: pinned at verification.** Any token presenting another `alg` is
   rejected (FR-1).

3. **Can a failed login reveal whether the user exists?**
   **Answer: no — in body, code *and elapsed time*** (FR-4). That last clause is
   what makes the requirement non-trivial.

4. **Are role and status read from the token?**
   **Answer: no — from an in-memory snapshot**, so lowering a role or disabling a
   person takes effect **without waiting for the token to expire** (FR-9). And a
   verified request performs **no database query** for authentication (NFR-1).

5. **What happens when an already-rotated refresh token is presented again?**
   **Answer: the whole rotation lineage is revoked** (FR-5) — with rotation safe
   under concurrency, so two simultaneous presentations cannot both succeed
   (NFR-6).

6. **Does anything lose its current guard?**
   **Answer: no.** Every existing route keeps its present behaviour and its
   present guard; this ticket **adds** a middleware that identifies and removes
   nothing (NFR-4, C-4).

7. **Where does the signing secret live?**
   **Answer: read at its call site and passed as an argument** — never parked in
   a config global and never given a CLI flag, because a flag puts a secret in
   `ps` (C-5).

8. **Is bcrypt cost a denial-of-service vector?**
   **Answer: yes, and it is treated as one.** The credential-bearing endpoints
   are rate-limited per client IP so that the cost of a verification cannot be
   used to starve the WhatsApp event goroutines **sharing this process** (NFR-2).

## Readiness Status

`READY`
