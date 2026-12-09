---
ticket: z8pmx9mf1a
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf1a"
  github: ""
---

# Research — 10 · The users administration surface

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/api/users.ts` (ticket 6) | **All six endpoints already typed — and not touched here.** It also holds the dirty-fields pruner the whole edit path depends on, and models the creation body as a **union so the both-or-neither shape does not compile**. |
| `src/lib/query-keys.ts` | Already carries the users key. |
| `src/lib/auth-messages.ts` | Already carries the rejection table — privilege escalation, self-mutation, last administrator, hashing busy, already taken. **Revision 2 does not modify this file at all.** |
| the existing credential redaction | This repository **already redacts two other credentials**; a password reaching the screen through a server rejection is redacted the same way rather than by a new mechanism. |
| the surface/bidi strip | The existing helper for operator-controlled strings. |
| `src/lib/source-policy.test.ts` | The executable-rule suite — which, in this ticket, caught two leaks in the ticket's **own** code. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the users screen** — creation, editing, roles, disable, password reset.
- **the executable rules** that keep the field semantics from being got wrong
  later.
- **not** the API layer, and **not** the rejection-message table.

## Risks & unknowns  <!-- RS-4 -->

Every risk in this ticket is a **field-semantics** risk, and each is destructive:

1. **Absent and empty are different instructions.** An empty account is an
   attempt to leave a user able to address **no device**.
2. **Every non-empty change bumps the token epoch**, rejecting every access and
   refresh token that user holds — **with no grace window**. The customer
   experiences it as "everyone was signed out".
3. **The role list replaces rather than merges**, so a partial selection
   **silently revokes the rest**. The customer experiences it as "the operator
   lost their permissions".
4. **The password limit is 72 bytes, not 72 characters.** A 30-character Arabic
   password is over the limit while the string's own length reports 30 — so a
   character-based check accepts what the server refuses.
5. **A password can reach the screen through the server's own rejection text.**
6. **Operator-controlled strings carry bidi overrides**, which reorder what is
   rendered around them.
7. **Interpolating a user identifier into a sentence is the hazard**, not
   rendering it — the reordering happens against the surrounding text.

**All four of the field-semantics risks are invisible from the outside until they
happen.**

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Is the rejection-message table extended?** → **No — not modified at all.**
2. **How is a leaked password handled?** → Redacted **the way this repo already
   redacts two other credentials**.
3. **How are operator-controlled strings rendered?** → Stripped of bidi overrides
   **first**.
4. **How is the field-semantics knowledge preserved?** → As **executable rules**,
   so a future edit that gets one wrong fails the build rather than a customer.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The distinguishing feature of this ticket is that its difficulty is **entirely
  in the semantics of four fields**, not in the number of endpoints.
