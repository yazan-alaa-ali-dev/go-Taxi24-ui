---
ticket: z8pmx9m6aj
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6aj"
  github: ""
---

# Comprehension — z8pmx9m6aj

> Single-owner gate control (ADR-009 / CG-1..CG-4): multiple-choice questions
> (**≥4 options each**) from the artifact under review; recorded only at 100%
> (CG-4). Options alphabetical.
>
> **Backfilled record (2026-09-19).** The staged gates were not run, so the check
> was never taken. The **Owner's answer** column is deliberately empty and the
> correct option is not marked.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Why does the spec say ticket 25's tenant isolation "has no tenants to isolate"? (`spec.md > Business goal`) | (a) Because the device account column defaults to blank and nothing populates it; (b) Because the only principal in the system holds the account-management permission, which the device rule grants **every** device by definition; (c) Because the WebSocket fan-out filter is disabled until a second account exists; (d) Because the bootstrap administrator has no roles assigned, so its permission set is empty | | |
| 2 | Which finding would have **stopped the build**, and why did the plan miss it? (`plan.md`) | (a) Seven new repository methods, because the wrapper delegates the **entire** interface and mirrors all eleven identity methods — its own comment says a new method is invisible until mirrored there — and revision 1 **did not list that file at all**; (b) The new migration, because the list is index-positional and revision 1 inserted rather than appended; (c) The guard placement, because the boot assertion refuses to start with an unguarded route; (d) The pointer fields, because Go cannot bind a nil pointer in a SQL statement | | |
| 3 | The escalation finding names **two** ways a user-management holder could become a full administrator. What are they? (`plan.md`) | (a) Assigning themselves the admin role, or **resetting the administrator's password and logging in as them**; (b) Deleting every other administrator, or disabling the enforcement guard; (c) Creating an account with a blank id, or bumping their own token epoch; (d) Granting themselves a second role, or editing the seeded catalogue | | |
| 4 | Why does the composability of roles make that finding sharper? (`plan.md`) | (a) Because a composed role bypasses the boot assertion; (b) Because roles are **rows**, so an operator can compose a "supervisor" holding user-management **without** message-send — and for exactly that role the endpoint is a privilege-escalation primitive; (c) Because the union of two roles can exceed the seeded admin's set; (d) Because a role can be renamed, so a ceiling keyed on the name fails open | | |
| 5 | One type decision defeated **two** acceptance criteria. Which decision, and what were the two failures? (`plan.md`) | (a) Making only one field a pointer while the update bound the account unconditionally — so a status-only change **blanked the account** (manufacturing the owns-nothing principal), and the last-admin guard triggered on the literal disabled value while the count filtered on active, so **any third status value removed the last administrator silently**; (b) Using a string for the role list, so an empty list cleared all roles; (c) Returning the user type from the password endpoint, so the hash leaked; (d) Typing the epoch as an int32, so it overflowed after repeated bumps | | |
| 6 | Why is the stated rollback path false, and what does that change? (`plan.md`) | (a) The bootstrap variable is skipped whenever any user exists, so it **cannot** fire against a populated table — there is no API-level recovery at all, which turns the last-admin interlock from a nicety into the only safeguard; (b) The revert would drop the migration and with it every user row; (c) The previous binary rejects the new token epoch, logging everyone out permanently; (d) The bootstrap creates a user with a blank account, which ticket 27 forbids | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | D-1 says the seventh repository method changed identity. What happened, and why? | (a) The revoke method was dropped because the security lens required the revoke to run **inside** the delete's own transaction — a separate exported method would have been a second, non-transactional way to do the same thing — and the seventh method became the role-existence check the privilege ceiling genuinely needs; (b) It was renamed to match the wrapper's convention; (c) It was split into two, one per engine; (d) It was deferred to ticket 27, which owns cross-account revocation | | |
| 2 | D-2 corrected an interlock that refused a harmless operation. What was it refusing, and why was the refusal unactionable? | (a) It asked only *"would this leave zero active administrators?"* and never *"does this user administer at all?"* — so disabling an **ordinary** user in a deployment with no live administrator was refused with a message about removing the last administrator: a refusal about someone who never held the permission, whose removal takes nothing away; (b) It refused re-enabling a disabled administrator, because the count was taken before the update; (c) It refused deleting any user while a refresh family was live; (d) It refused a password change for the caller's own account | | |
| 3 | D-3 bounded a test from an **earlier** ticket. Why was that necessary? | (a) Because the earlier test asserted on a migration count that this ticket changes; (b) Because it sliced the migration list **open-ended**, unlike the account and debug versions of the same test — so appending a migration pulled it into ticket 22's own assertions; (c) Because it ran only under one build tag and the new migration needs the other; (d) Because it duplicated an assertion this ticket adds, and the two disagreed | | |

- Score: **not taken.**
