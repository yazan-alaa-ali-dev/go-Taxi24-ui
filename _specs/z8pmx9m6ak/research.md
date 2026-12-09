---
ticket: z8pmx9m6ak
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-04
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ak"
  github: ""
---

# Research — 27 · Tenant isolation

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Anchors, not line numbers

Every reference is a **named symbol**. The files move under edits, and a plan
that cites a line number is wrong the moment the first step lands.

| Anchor | Where |
|--------|-------|
| the catalogue, the role grants, the admin permission set | `src/pkg/auth/perm.go` |
| the device rule | `src/pkg/auth/scope.go` |
| the MCP system principal | `src/ui/mcp/helpers/principal.go` |
| the account usecase (create, list, attach, resolve) | `src/usecase/account.go` |
| the user-admin ceiling, create/update/get/list | `src/usecase/user_admin.go` |
| the user listing | `domains/chatstorage/interfaces.go`, `infrastructure/chatstorage/user_admin_repository.go`, `infrastructure/whatsapp/chatstorage_wrapper.go` |
| the seeder and the bootstrap | `src/usecase/identity.go` |
| the identity boot block | `src/cmd/root.go` |

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/usecase/user_admin.go` | The ceiling bounds a caller by the target's **permission set**, never by the target's **account** — and two administrators of different customers hold the same seeded role, so their sets are identical and the ceiling passes. |
| `src/ui/mcp/helpers/principal.go` | Builds the MCP system principal from the admin permission set, **with a blank account**. Anything that redefines that set without noticing this breaks every MCP tool call. |
| `src/pkg/auth/scope.go` | The existing device rule, and its cross-account escape hatch keyed on the account-management permission. |
| `src/domains/chatstorage/interfaces.go` | Carries an existence check and **no account row read** — deliberately, because "the paths that need it do not need the row". |
| ticket 25's device-scope assertion | The established shape for a closed exempt set with a written reason beside each entry. |
| the request validators | Refuse a blank account outright — which changes where a defaulting step may be placed. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`pkg/auth`** — two new permissions, a new role, and the account rule beside
  the device rule.
- **usecase** — both administration surfaces bounded, and the account-minting act
  raised to the global tier.
- **storage** — the user listing bounded **in SQL**.
- **REST** — a boot assertion for the account-scoped routes.
- **MCP** — unchanged in behaviour, but directly at risk from the permission-set
  redefinition.

## Risks & unknowns  <!-- RS-4 -->

1. **Redefining the admin permission set breaks the MCP surface.** The system
   principal is built from it with a **blank account**, so every MCP tool call
   would resolve nothing. Found independently by all three lenses.
2. **A naive list bound opens a new hole while closing one.** Passing a pointer
   to the caller's own account means a **blank-account** caller issues a query
   for the empty account and receives **every accountless user** — the exact
   wildcard the non-empty conjunct exists to forbid.
3. **The ceiling is vertical only.** It stops a caller climbing; it does nothing
   about two callers on the same rung, which is the entire subject of this
   ticket.
4. **A cross-account refusal that differs from "not found" is an enumeration
   oracle** across tenants.
5. **Filtering a global page after the fact still reads the other tenant's
   rows**, and paginates wrongly.
6. **A defaulting step placed after validation is dead code.** The validator
   refuses a blank account outright, so the obvious call — create a user with no
   account — would be refused.
7. **Adding an account-row read to bound a list is a disproportionate trade**:
   it means a new interface method **plus** its wrapper mirror, to avoid scanning
   a table with one row per tenant.
8. **A promotion mechanism that fires silently is worse than none** — a
   deployment must gain its first global administrator deliberately.
9. **An empty exempt set that is deleted rather than kept** turns a future
   exemption into a quiet removal of the assertion rather than a reviewable edit.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Do the route guards change?** → **No.** The existing permissions keep
   answering "may you use this surface"; the new tier answers "may you leave your
   own account".
2. **Where is the account rule written?** → **Once**, as a pure leaf function
   beside the device rule.
3. **How are the lists bounded?** → **In the query** for the table that grows per
   user and is paginated. For the table with one row per tenant, a three-line
   usecase filter is the proportionate answer — adding an interface method plus a
   wrapper mirror to avoid scanning it is the trade the small-change rule exists
   to refuse.
4. **What does a cross-account refusal return?** → The **same bytes** as a target
   that does not exist.
5. **Where does the account escape hatch live now?** → On the **new global
   tier**, so every path that already consults the device rule narrows with it.
6. **How is the first global administrator created?** → Deliberately, without
   hand-written SQL and **without** a silent automatic promotion.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- Two of the plan's own claims were checked and found wrong here, and both are
  recorded rather than carried forward (Risks 1 and 2).
