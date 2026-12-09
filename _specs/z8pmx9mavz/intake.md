---
ticket: z8pmx9mavz
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mavz"
  github: ""
---

# Intake — 27 · Disable a device's webhook without deleting it

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9mavz` |
| Title | 27 · Disable a device's webhook without deleting it |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9mavz |

## Goal

There is today exactly one way for an account admin to stop a device's webhook:
clear its URL. That is a **deletion**, and it is worse than useless for the job
the admin actually has — *"stop the robot, let me answer this customer myself for
ten minutes."*

It fails in **three separate ways at once**:

1. **It destroys the settings.** All four columns are written in one update, so
   clearing the URL also clears the secret and the event list. Re-enabling means
   re-entering them — and the secret is the one value the admin may no longer
   have.
2. **It does not stop the events — it redirects them.** With the device's URL
   gone, the forward falls straight through to the **deployment-wide** webhook
   list. The admin asked for silence and got a change of destination, to an
   endpoint they do not own.
3. **It does not stop the automatic reply.** The same URL is the AI agent
   endpoint, so clearing it makes the bridge fall back to the **global** agent —
   the customer keeps receiving generated answers. The only switch that stops
   that is a deployment-wide environment variable belonging to the operator, not
   to the account admin.

So the admin who wants to take over one conversation manually must either accept
that the agent keeps answering over their shoulder, or ask the operator to
restart the deployment with the bridge off for **every** account.

## User story

> As **an Account Admin**, I want to **disable the webhook of a device in my
> account without deleting its stored configuration**, so that **the automatic
> reply driven by the webhook response stops, I can answer manually through the
> send API, and I can re-enable it later with the same settings without entering
> them again**.

## Scope as qualified

Deliberately **not** a new configuration surface: one boolean column, one route,
and two gates on paths that **already read the device row**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No.** One appended migration.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Does disabling preserve the settings?**
   **Answer: yes — that is the entire point.** The flag is persistent, defaults
   to enabled, and is independent of every other device (REQ-1).

2. **Does disabling stop the global fallback too?**
   **Answer: yes.** The single forward decision function is gated, and the
   deployment-wide fallback sits **inside the same branch** — so one flag stops
   delivery completely rather than redirecting it.

3. **Does it stop the AI agent reply?**
   **Answer: yes**, because the bridge resolves the **same row** through the
   **same helper**, so the second gate costs no read.

4. **How many event families does one gate cover?**
   **Answer: all thirteen** — message, receipt, call, presence, delete, group ×2,
   label, newsletter ×4 — because they all funnel through one decision function.
   **There is no second path to forget.**

5. **Does the gate cost a query?**
   **Answer: no — by construction.** Both gate sites already hold the device
   row; reading one more field off a struct in hand costs nothing.

## Readiness Status

`READY`
