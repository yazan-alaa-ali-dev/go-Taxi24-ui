---
ticket: z8pmx9md71
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-13
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md71"
  github: ""
---

# Research — 5 · A typed permissions layer from `/auth/me`

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/api/auth.ts` | Already types the principal and **already validates that `permissions` is a string array** before the value is trusted — so the wire data is sound; nothing reads it. |
| `src/stores/auth.ts` | Stores `permissions[]`; the diagnostics view even counts them. |
| every screen with a control | Renders unconditionally today, so an ordinary account sees a send box, pin and archive buttons, and device actions that all end in a refusal. |
| the shared action-mutation hook | The natural and **deliberate** stopping point for the 403 wiring. |
| the test environment | **No renderer.** A hook cannot be called outside a render, so a test of a hook could only be written against a **mock** — which is exactly what one finding rejects. |
| the reference error table | Gives the 403 row a code of **`—`**. |
| the reference §09/§11 | Masking deletes the key. `=== false` and `|| 'unknown'` are both wrong and both look right. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **a typed catalogue** spelled exactly as the wire spells it, carrying the two
  documented traps.
- **checking primitives** — a hook, a composite check, and a hiding wrapper.
- **a separate redaction module** with the key-presence helper.
- **the shared action-mutation hook** for the 403 message.

## Risks & unknowns  <!-- RS-4 -->

1. **A role name is not a permission.** Roles are rows an operator can compose,
   so any check keyed on a role name is wrong by construction the first time
   someone adds a fourth role.
2. **Masking deletes the key**, so the two natural readings — comparing to
   `false`, defaulting with `||` — are both wrong **and both look right**. The
   replacement rule must be **executable**, not documentary, before any screen
   reads a maskable field.
3. **A disabled control advertises a capability the user does not have**, and
   invites the refusal the guard exists to spare them. Hiding is the only correct
   affordance.
4. **A 403 treated as an identity failure logs the user out** for a permission
   they never had — the worst possible reading of the status.
5. **The proposed mitigation for the 403 message is unavailable.** The
   reference's error table gives that row **no code**, so gating on one is
   impossible. The finding is real; only half of its suggestion can be taken.
6. **The hooks cannot be tested as hooks.** There is no renderer, so a test could
   only run against a mock — which is what the finding demanding "the real store"
   rejects.
7. **Folding the redaction rule into the permissions module** would couple two
   authorities that must stay independent: key presence answers *was this field
   masked*, permission answers *may this user see the surface at all*.

## Open questions  <!-- RS-5 -->

> All settled before implementation — and **all three were answered unanimously
> by the lenses**.

1. **Do the composite wrapper props ship?** → **No — cut.**
2. **Is the redaction module folded in?** → **No — kept separate.**
3. **How far does the 403 wiring go?** → **It stops at the shared
   action-mutation hook.**

And the one the panel could not grant: **can the 403 message gate on an error
code?** → **No.** There is no code in the contract to gate on; the other half of
the suggestion is taken instead, and the unavailability is recorded rather than
quietly ignored.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The testability constraint is decisive again here: **no renderer** is what
  forces the primitives to expose pure selectors rather than hooks alone.
