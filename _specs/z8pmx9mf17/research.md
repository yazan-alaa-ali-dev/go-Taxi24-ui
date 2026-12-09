---
ticket: z8pmx9mf17
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-15
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mf17"
  github: ""
---

# Research — 7 · Derive navigation and the home surface from permissions

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| ticket 5's permissions layer | The typed list with exactly one reader — and no consumer until now. |
| ticket 6's lens, scoped device list, query keys and API clients | Built, tested, and **shipped to nobody**, because nothing imported them. |
| `src/lib/source-policy.test.ts` | **Fails the build when a shipped file so much as names the role field.** The phase-2 study records that the users surface will eventually collide with this, because the role list is a **wire field** the API sends and receives — so the collision has to be settled here. |
| the test environment | `vitest` in node: **no jsdom, no component renderer**. A decision embedded in JSX **cannot be proven**, and the acceptance criteria demand proof. |
| the route tree | Where a URL-supplied account id could become a scope. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **navigation**, derived from the permission list.
- **the home surface**, chosen by what the principal holds.
- **the account context bar**, persistent.
- **the scope-entry path**, guarded.

## Risks & unknowns  <!-- RS-4 -->

1. **A route can hand an account administrator a foreign scope from a URL.**
   Found independently by two lenses, and the reason the design changed.
2. **The worst reachable operational mistake in this phase** is a super
   administrator sending from a customer's account while believing they are in
   their own — and the context bar is the only thing in front of it.
3. **A condition written against a role name will lie** the first time an
   operator composes a fourth role.
4. **The role list is a wire field**, so the build-failing rule against naming it
   and the need to send and receive it are on a collision course.
5. **There is no component renderer**, so a decision left in JSX is a decision no
   test can reach — and two of the acceptance criteria are about decisions.
6. **A guard that is a separate call is a guard a caller can omit** — and with no
   renderer, its omission is invisible to the suite.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **How are the criteria proven without a renderer?** → By lifting every
   decision out of JSX into something a test can call directly.
2. **How is the URL-scope hole closed?** → The permission becomes part of the
   scope-entry function's own contract, not a separate check.
3. **Where is the role-field collision settled?** → **Here**, once, on the first
   real decision path — rather than left for the users surface to discover.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The no-renderer constraint is not incidental: it dictates the module shape, and
  it is why a passing test suite is **not** sufficient evidence in this
  repository.
