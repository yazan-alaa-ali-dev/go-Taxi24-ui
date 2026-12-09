---
ticket: z8pmx9m6ak
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-04
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ak"
  github: ""
---

# Intake — 27 · Tenant isolation

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9m6ak` |
| Title | 27 · Tenant isolation — a super-admin tier, account-scoped administration, and non-disclosing cross-account refusal |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9m6ak |

> **Depends on:** 22–26

## Goal

Tickets 22–26 built an identity layer that answers **what** a caller may do.
Ticket 25 answered **whose data** — but for **one layer only**, devices. The two
administration surfaces ticket 26 shipped got no equivalent, and their
permissions are therefore **global**.

**Every existing guard in the identity layer is vertical**: it stops a caller
climbing the privilege ladder. This ticket adds the missing **horizontal** guard
— tenant isolation between two callers standing on the same rung.

## The consequence, which is not theoretical

The user-administration ceiling bounds a caller by the target's *permission set*
and never by the target's *account*. Two administrators in two different customer
accounts hold the same seeded role, so their permission sets are identical, so
the ceiling **passes**.

An administrator of one customer can therefore list every user in the deployment,
**reset another customer's administrator password and log in as them**, or delete
another customer's account together with every device it owns — a purge that
destroys whatsmeow session keys and needs **physical access to the customer's
handset** to undo.

## User story

> As **the operator of a multi-tenant deployment**, I want **an account's
> administrator to administer that account and nothing else**, so that
> **delegating day-to-day administration to a customer does not hand them every
> other customer's users, devices and data**.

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

1. **Do the existing permissions change meaning?**
   **Answer: no — the two questions stay separate.** The existing
   account/user-management permissions remain the **route guards**, answering
   "may you use this surface at all". The new global tier answers "may you leave
   your own account" (REQ-2).

2. **Does the seeded administrator gain anything?**
   **Answer: no — it becomes account-scoped.** It keeps every permission it holds
   today and gains **neither** of the new ones (REQ-3).

3. **How many places may express the account rule?**
   **Answer: one.** A pure leaf function beside the existing device rule, called
   by every enforcement point rather than re-decided (REQ-4).

4. **Are list endpoints filtered after the fact?**
   **Answer: no — the bound is applied *in the query***, not by filtering a
   global page (REQ-7).

5. **May an account-scoped administrator create another account?**
   **Answer: no.** Minting an account is a **global-tier act**: an
   account-scoped administrator may administer its account but may not mint
   another (REQ-8).

6. **What does a cross-account refusal look like?**
   **Answer: byte-identical to the answer for a target that does not exist**
   (REQ-9).

7. **What happens to the device rule's existing escape hatch?**
   **Answer: it moves to the new global tier**, so an account-scoped
   administrator sees only its own account's devices through **every** path that
   already consults it (REQ-10).

8. **How does a deployment get its first global administrator?**
   **Answer: without hand-written SQL — and without a silent automatic
   promotion** (REQ-11).

## Readiness Status

`READY`
