---
ticket: z8pmx9mf1b
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1b"
  github: ""
---

# Research — 11 · Account settings, and the operational screens wrapped in the account

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## The three dishonesties on screen today  <!-- RS-4 -->

The dashboard is **correct on the wire and dishonest on screen**:

| What the screen does | What is actually true |
|---|---|
| Offers an ordinary user a composer | Every submit will be refused |
| Reports a message as WhatsApp, with a WhatsApp id | It left over **SMS** |
| Tells a user they have no devices yet | They belong to **no account** |

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| the account settings client (ticket 6) | Typed, and **has had no caller since**. |
| the account detail page | Gains a third tab beside the existing two. |
| the chats/composer surface | Where a control is offered that the permission layer already knows will be refused. |
| the message row | Where an SMS-delivered message is reported as a WhatsApp one. |
| the device surfaces | Where "no account" is rendered as "no devices yet". |
| `src/features/devices/message-media.tsx` | Holds a **per-row query hook** and a **per-row permission hook** — two different problems with two different fixes. |
| the memoised row | A **performance** invariant, distinct from either placement problem. |
| `src/lib/source-policy.test.ts` | The executable-rule suite these invariants are written into. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the account detail page** — one new tab.
- **the operational screens** — honesty about scope and permission.
- **the executable rules** — the per-row invariants.

## Risks & unknowns  <!-- RS-4 -->

1. **A successful write can leave the switch showing a stale value** — raised
   **independently by all three lenses**, and the finding that most justifies the
   review.
2. **The request body must carry a real JSON boolean.** A string, a number or an
   omission is refused and **nothing is written**, so no code path may produce
   one.
3. **A switch shown before its value is known invents a state** the operator will
   act on.
4. **Three candidate surfaces are one sentence apart from scope creep.** Two were
   cut.
5. **A per-row query hook and a per-row permission hook look like one problem and
   have different fixes** — and a rule that covers both produces a failure
   message that says *"something in this list is wrong"* rather than naming the
   problem.
6. **The memoised row is a performance invariant**, not a placement one, and
   folding it in loses that distinction.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Why one ticket?** → Three concerns, **one sentence**. Two further candidates
   cut as scope creep, with reasons recorded.
2. **What does the switch show while pending?** → Not a guessed default.
3. **How are the per-row invariants expressed?** → As **separate** executable
   rules, one per distinct fix, so a failure names the problem.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- This is the phase's closing ticket: its subject is the gap between what the
  wire supports and what the screens admit.
