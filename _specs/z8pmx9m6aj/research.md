---
ticket: z8pmx9m6aj
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-03
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6aj"
  github: ""
---

# Research — 26 · User and account administration

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | Delegates the **entire** repository interface and mirrors all eleven identity methods. Its own comment says a new repository method *"is invisible to any caller holding the wrapper until it is mirrored here."* A new method not mirrored here **does not compile**. |
| `src/usecase/identity.go` (`:147-151`) | The bootstrap is **skipped whenever any user exists**, so it cannot fire against a populated table — which is why there is no API-level recovery for a lost administrator. |
| `src/pkg/auth/perm.go` | The catalogue, and the fact that **roles are rows**: an operator can compose a role holding user-management without holding message-send. That composability is what makes a naive ceiling a privilege-escalation primitive. |
| ticket 24's boot assertion | The requirement that every route on this surface carries its guard as the **first** handler. |
| `user_repository_test.go` (ticket 22) | Slices the migration list **open-ended**, unlike the account and debug versions of the same test — so appending a migration pulls it into ticket 22's own assertions. |
| `src/usecase/user_admin.go` (to be created) | The home of the ceiling, the interlock and the transactional writes. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. One appended migration. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — the administration statements, plus the wrapper mirrors that make
  them reachable at all.
- **usecase** — the transactional writes, the epoch bumps, the privilege ceiling
  and the last-administrator interlock.
- **REST** — the CRUD surface plus a dedicated password endpoint, each guarded
  first.

## Risks & unknowns  <!-- RS-4 -->

1. **Seven new repository methods would not compile.** The wrapper delegates the
   whole interface and its own comment says so — and the first plan did not list
   that file at all.
2. **A user-management holder could escalate to full administrator.** A guard
   that protects only the *removal* of the permission says nothing about its
   *grant*: a caller could assign themselves the admin role, or simply **reset
   the administrator's password and log in as them**. Because roles are rows, an
   operator can compose a "supervisor" that holds user-management without
   message-send — and for exactly that role the endpoint is a
   privilege-escalation primitive.
3. **A partial-update body that cannot tell "absent" from "empty" blanks the
   account.** With only one field a pointer while the update binds the account
   unconditionally, a status-only change would **manufacture the
   owns-nothing principal** the acceptance criteria exist to forbid.
4. **The same hole defeats the last-admin interlock.** The count filters on the
   active status while the guard triggers on the literal disabled value — so any
   **third** status value removes the last administrator **silently**.
5. **The rollback story is false.** The bootstrap variable was offered as the
   recovery path for a lost administrator; it cannot fire against a populated
   table. There is **no API-level recovery at all**.
6. **An interlock that asks the wrong question refuses harmless operations.**
   "Would this leave zero active administrators?" without "does this user
   administer at all?" refuses disabling an **ordinary** user in a deployment
   that has no live administrator — a refusal about someone who never held the
   permission, which an operator cannot act on.
7. **An open-ended migration slice in an earlier ticket's test** silently absorbs
   a new migration into assertions that were never about it.
8. **A revoke that is a separate exported method is a second, non-transactional
   way to do the same thing** as the revoke inside the delete.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **What bounds the privilege ceiling?** → Both directions — the **grant** as
   well as the removal — and it must account for roles composed by an operator,
   not only the seeded ones.
2. **How does a partial update express "leave this alone"?** → Pointer fields
   throughout, so absent and empty are distinguishable, and the update binds only
   what was supplied.
3. **What does the interlock actually ask?** → Two questions, not one: *does this
   user administer at all*, and *would this leave zero active administrators*.
   Re-enabling is never refused.
4. **Where does the revoke live?** → **Inside** the delete's own transaction, not
   as a separate method.
5. **Is the epoch bump a separate write?** → **No** — same transaction as the
   change that motivates it, or the guarantee is not one.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The most consequential finding is not in this ticket's code but in its **claim**:
  the stated rollback path does not exist, which raises the interlock from a
  nicety to the only safeguard.
