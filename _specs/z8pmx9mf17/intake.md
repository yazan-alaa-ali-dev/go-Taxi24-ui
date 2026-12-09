---
ticket: z8pmx9mf17
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf17"
  github: ""
---

# Intake — 7 · Derive navigation and the home surface from permissions

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mf17` |
| Title | 7 · Derive navigation and the home surface from permissions |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mf17 |

> **Depends on:** 5 (the permissions layer), 6 (the lens and API clients)

## Goal

Three kinds of principal use this dashboard and **today they all land on the same
screen**: a device grid. A super administrator who runs the platform, an account
administrator who runs one customer, and an ordinary user who sends messages from
one phone get identical navigation — and every administrative capability phase 2
is building **has nowhere to appear**.

Ticket 6 built the primitives and shipped **none** of them to a user, because
nothing imported them. This ticket is the wiring: **the first decision path built
on `permissions[]`**, and the first screen a principal lands on because of what
they hold.

## The operator's version of the goal

**A super administrator must never be able to send a message from a customer's
account while believing they are in their own.**

That is the worst operational mistake this phase makes reachable, and the
persistent account context bar is the only thing standing in front of it.

## The rule this ticket settles

Permissions are compile-time constants; **roles are rows in a database** an
operator can recompose without a redeploy. A condition written against a role
name **will lie the first time somebody composes a fourth role** — and this
repository already fails the build when a shipped file so much as names the
field. The phase-2 study records that the users surface will eventually collide
with that rule, because the role list is a **wire field** the API sends and
receives.

**This ticket is where that collision is settled, once, and where the rule is
proven to hold on the first real decision path built on top of it.**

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

1. **Is navigation derived or branched?**
   **Answer: derived** — from the permission list, not from a role name and not
   from a hand-written branch per principal type.

2. **What shapes the change more than anything else?**
   **Answer: the absence of a component renderer in the test environment.** The
   acceptance criteria demand that navigation visibility, the surface derivation
   and the scope behaviour be **proven** — and **a decision embedded in JSX
   cannot be proven here**. So every decision is lifted into something a test can
   reach.

3. **Can an account administrator acquire a foreign scope from a URL?**
   **Answer: no — and closing that was the reason the design changed.** Two
   lenses independently found the route that allowed it.

4. **How is the guard kept un-deletable?**
   **Answer: structurally.** The permission is a **required argument** to the
   scope-entry function, which refuses on its own — rather than a separate check
   a caller must remember to make.

## Readiness Status

`READY`
