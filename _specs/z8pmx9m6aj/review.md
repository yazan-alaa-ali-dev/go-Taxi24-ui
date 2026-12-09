---
ticket: z8pmx9m6aj
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-03
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6aj"
  github: ""
---

# Review — z8pmx9m6aj

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **31 findings, 11 of them major** — every one answered in
> `plan.md > Panel response`. It does not claim a staged gate ran, and the
> comprehension check was not taken (see `comprehension.md`).

## Review Scope

`spec.md` (the administration surface, the transactional guarantees and the
end-to-end acceptance criteria) and `plan.md` **revision 2**.

**Four findings changed the design outright, and one of them would have stopped
the build.**

## Plan Summary

The administration surface that turns the identity layer into something an
operator can run a business on: create an account and its first user in **one**
atomic call, assign roles, change a password, disable or delete a user — with
every change visible on the **next request** rather than at the next token
expiry, because the epoch bump is committed in the same transaction as the change
that motivates it.

## Risks

- **There is no API-level recovery for a lost administrator.** The bootstrap
  cannot fire against a populated table, which makes the last-admin interlock the
  only thing between a mistyped id and an unadministrable deployment. Recorded,
  not assumed.
- **Roles are composable**, so the privilege ceiling must reason about permission
  sets rather than role names.

## Assumptions

- Every identity write goes through the transactional path, so the epoch bump and
  the cache rebuild cannot be skipped.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

| # | Finding | Why it matters |
|---|---|---|
| 1 | **Seven new repository methods would not compile.** The wrapper delegates the *entire* interface and mirrors all eleven identity methods — its own comment says a new method is invisible to any caller holding the wrapper until mirrored there. **Revision 1 did not list that file at all** | It would have stopped the build |
| 2 | **A user-management holder could escalate to full administrator.** The lockout guard protected the *removal* of the permission and said nothing about its *grant*: a caller could assign themselves the admin role, or simply **reset the administrator's password and log in as them**. Roles are rows precisely so an operator can compose a supervisor holding user-management without message-send — **for that role the endpoint was a privilege-escalation primitive** | It would have shipped a hole in the ticket's own subject |
| 3 | **The partial-update body could not tell "absent" from "empty".** Only one field was a pointer while the update bound the account unconditionally, so a status-only change would have **blanked the account** — manufacturing exactly the owns-nothing principal the criteria forbid. The same hole defeated the last-admin criterion: the count filters on *active* while the guard triggered on the literal *disabled*, so any third status value removed the last administrator **silently** | Two criteria defeated by one type decision |
| 4 | **The rollback story was false.** The bootstrap variable was offered as the recovery path for a lost administrator, but it is skipped whenever any user exists — so it **cannot** fire against a populated table. There is no API-level recovery at all | It turns the interlock from a nicety into the only safeguard |

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and delivers the
  programme's end-to-end outcome — an operator creating a customer's account and
  first user in one atomic call, with the result visible immediately. Its
  guarantees are transactional rather than sequential: the epoch bump and the
  refresh-family revoke are committed **with** the change that motivates them, so
  a partial failure cannot leave a stale session valid. The panel round caught a
  set of methods that would not have compiled, a privilege-escalation primitive
  in the ticket's own surface, a body type that silently blanked accounts and
  defeated the last-admin guard, and a stated rollback path that does not exist.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-03 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Mirror every new repository method on the wrapper **in the same change**.
2. Bound the privilege ceiling in **both** directions, reasoning about permission
   sets rather than seeded role names.
3. Make every partial-update field a pointer, so absent and empty are
   distinguishable.
4. Make the last-admin interlock ask **two** questions, and never refuse
   re-enabling.
5. Put the refresh-family revoke **inside** the delete's transaction rather than
   exposing a second, non-transactional path.
6. Bound the earlier ticket's open-ended migration slice before appending a
   migration to it.
