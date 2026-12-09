---
ticket: z8pmx9md6y
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6y"
  github: ""
---

# Review — z8pmx9md6y

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source**, before any code was written — **24 findings: 19 adopted, 3 declined
> with reasons, 2 noted**, and **two changed the design outright**. It does not
> claim a staged gate ran, and the comprehension check was not taken (see
> `comprehension.md`).

## Review Scope

`spec.md` (the owned fields, the cookie attributes, the lifetimes and the
single-owner requirement) and `plan.md` **revision 2** — the plan **after** the
panel.

## Plan Summary

Two new modules own everything this ticket adds, and four existing files gain a
few lines each.

The **cookie adapter** is the only code in the source that touches
`document.cookie`. It is **split in two on purpose**: a **pure** attribute-string
builder that takes the secure flag as an argument, and a thin I/O layer that
reads the page's own scheme. That split is what makes the attribute test
executable under the Node test environment, where there is no `document` and no
`location`.

The **session store** is the single owner: it holds the documented fields,
converts the expiry to an absolute timestamp **exactly once**, and is the only
module that calls the cookie adapter for a session value.

The **typed auth client** carries a runtime shape check on the response, and one
module per API area is the repository's existing layering.

## Risks

- **Cookies are not an XSS defence**, and the spec says so — an unqualified claim
  here would be worse than none.
- **The import cycle is real and documented**, so it needs runtime proof rather
  than a comment.

## Assumptions

- The backend's documented shapes are stable enough to check at runtime rather
  than trust.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**19 adopted, 3 declined, 2 noted — two changed the design outright.**

The one worth naming shapes the whole module boundary: the test environment has
no `document` and no `location`, so a cookie module that reads the page's scheme
inline is **untestable**. Splitting it into a pure builder plus a thin I/O layer
is not a style preference — it is what makes the attribute requirement
**executable**.

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and it is built around
  the property the ticket exists to guarantee — **one** answer to "what is the
  current session?", with the expiry converted once, inside that owner, and one
  door to cookie storage. The module boundary is chosen so the security-relevant
  requirement is testable rather than asserted. The cookie decision is stated
  with its limits instead of being dressed as an XSS defence.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-11 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. A guard the plan promises to **mutate** must exist and be executed — a
   source-scan rule alone cannot go red.
2. Exercise the **real** interceptor chain, which also proves the documented
   import cycle resolves at runtime.
3. Give the source-policy suite a **self-check**: a glob that silently matches
   nothing makes every other rule vacuously pass.
4. Keep the pure/IO split, or the cookie attribute requirement cannot be tested
   under Node.
5. State the cookie choice's limits in the spec rather than implying XSS safety.
