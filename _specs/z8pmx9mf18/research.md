---
ticket: z8pmx9mf18
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf18"
  github: ""
---

# Research — 8 · The accounts list and the account lifecycle

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/api/accounts.ts` (ticket 6) | **Everything on the wire already exists** — all nine account calls typed and tested, including the two shapes that make this ticket hard: the delete-options union that **cannot be under-filled**, and the **partial-execution report** the delete returns. |
| ticket 7's routes | Both account routes already opened behind the account-management permission, rendering placeholders. |
| `@/lib/surfaces` | The account-name formatter — which **strips Unicode control and format characters**, including the **bidi overrides that reorder what is rendered around them**. Directly relevant to which string may confirm a destructive action. |
| the account listing endpoint | Already returns every account to a global caller and only the caller's own to everybody else — so **one component serves both audiences with no branch**. |
| the device purge semantics | Destroying a device destroys its WhatsApp session keys; **re-pairing needs physical access to the customer's phone**. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **the accounts screen** — list, create, and the lifecycle end.
- **nothing else.** The ticket writes only the surface.

## Risks & unknowns  <!-- RS-4 -->

1. **This is the first surface in the phase that destroys data, and what it
   destroys cannot be recreated from this product.**
2. **A `200` does not mean the delete happened.** The endpoint legitimately
   answers `200` having deleted nothing, so treating the status as the outcome is
   wrong.
3. **The account name is the wrong string to confirm against.** It is **not
   unique** — only the id is, and two accounts of one customer are routinely
   near-identical — and it is **server-controlled text** carrying characters the
   surface layer strips precisely because they reorder rendered output.
4. **Two screens doing the same job diverge within a quarter**, so an "admin
   view" branch is a maintenance defect, not a feature.
5. **An operator can lock themselves out of an account**, and a criterion that
   does not name that case leaves it to production.

## Open questions  <!-- RS-5 -->

> All settled before implementation — **two of them changed the specification
> itself.**

1. **Which string confirms a purge?** → **The account id.** The acceptance
   criterion was amended.
2. **Is the self-lockout case covered?** → **Yes** — a criterion was **added**
   for it.
3. **One component or two?** → **One.** The server already scopes the response.
4. **What does the confirmation show?** → The **partial-execution report**, not a
   success/failure binary.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Everything this ticket needs was already typed and tested by ticket 6 — which
  is what lets it be a pure surface change.
