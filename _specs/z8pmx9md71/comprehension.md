---
ticket: z8pmx9md71
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/7
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md71"
  github: ""
---

# Comprehension — z8pmx9md71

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
| 1 | Why is "rely on `permissions[]`, not on the role name" a rule rather than a preference? (`spec.md > Business goal`) | (a) Because role names are localised and can differ per deployment; (b) Because permissions are **compile-time constants** in the backend while roles are **rows in a database** — an operator can compose a fourth role without a redeploy, so any check keyed on a role name is wrong by construction; (c) Because the role is omitted from the principal for account-scoped users; (d) Because the role field is deprecated and will be removed | | |
| 2 | What makes the masked-field trap "the thing that causes the most silent bugs"? (`spec.md`) | (a) The field is nulled rather than deleted, so a type check passes; (b) Masking **deletes the key**, so comparing to `false` and defaulting with `||` are **both wrong and both look right** — which is why the replacing rule must be **executable** before any screen reads a maskable field; (c) The mask is applied per request, so the same field is sometimes present; (d) The key is renamed rather than removed, so a spread copies it silently | | |
| 3 | Why does the wrapper **hide** rather than disable? (`spec.md`) | (a) Because a disabled control still receives focus and breaks keyboard navigation; (b) Because a disabled control **advertises a capability the user does not have** and invites the refusal the guard exists to spare them; (c) Because disabling requires per-control support the design system lacks; (d) Because hiding is cheaper to render in long lists | | |
| 4 | How must a 403 be read, and what must it **not** trigger? (`spec.md`) | (a) As a permission rejection — with **no refresh and no logout**, proved executably; (b) As an identity failure, since the token was refused; (c) As a transient error, retried once before surfacing; (d) As a session end, but with a distinct message from an expiry | | |
| 5 | The security lens asked the 403 message to gate on an error code. Why was that not done? (`plan.md`) | (a) Because the code varies by deployment; (b) Because the reference's error table gives the 403 row a code of **`—`** — **there is no code to gate on** — so the finding is real and the **other half** of its own suggestion is taken, with the unavailability recorded; (c) Because gating on a code would couple the UI to a contract that is still changing; (d) Because the envelope is stripped by the proxy | | |
| 6 | The three open questions were answered unanimously. What were the answers? (`plan.md`) | (a) Ship the composite props, fold in the redaction module, and wire 403 everywhere; (b) **Cut** the composite props, keep the redaction module **separate**, and **stop** the 403 wiring at the shared action-mutation hook; (c) Defer all three to the phase-2 screens; (d) Cut the composite props, fold in the redaction module, and wire 403 at the HTTP client | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 split each hook into an exported selector plus a hook. What made the plan's shape impossible? (`implement.md`) | (a) The store's subscription API does not expose a selector form; (b) A React hook cannot be called outside a render, and this repository has **no renderer** in its test environment — so a test of the hooks themselves could only have been written against a **mock**, which is precisely what the finding requiring the real store rejected; (c) The hooks needed the catalogue, which imports the store, closing a cycle; (d) The selectors were needed by a non-React consumer | | |

- Score: **not taken.**
