---
ticket: z8pmx9m6ah
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-09-02
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ah"
  github: ""
---

# Review — z8pmx9m6ah

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — **41 findings**, every one answered in `plan.md > Panel response`.
> It does not claim a staged gate ran, and the comprehension check was not taken
> (see `comprehension.md`).

## Review Scope

`spec.md` (11 functional and 4 non-functional requirements, and the acceptance
criteria as amended by the panel) and `plan.md` **revision 2**.

**Three majors were reached independently by all three lenses — and one lens
found a leak in this ticket's own acceptance criterion.**

## Plan Summary

One rule function, enforced at every place a device is resolved from caller
input, made **free** by one cached field, and made **impossible to forget** by a
boot-time assertion in the shape ticket 24 established. Redaction moves the
permission to where the fetch is chosen, so a field the caller may not see is
never read. The WebSocket half carries the handshake identity and narrows
per-recipient rather than merely routing.

## Risks

- **No schema change and no migration**, so rollback is a single revert — which
  is what makes shipping three surfaces together acceptable.
- **One route is deliberately exempted** from the boot assertion, with both
  reasons written into the exemption itself.
- **The system identity for the non-HTTP surface is a powerful object**, placed
  where misuse would be visible in review.

## Assumptions

- The in-memory device instance is the right home for the owning account,
  provided every creation and change point refreshes it.
- Ticket 24's boot-assertion pattern generalises to "a route naming a device must
  carry the ownership guard".

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

### The three convergent majors

**1 — The unicast reply is a data race that kills the process.** Revision 1 had
the fetch-devices reply written straight to the requesting connection. **Every
write today happens on the single hub goroutine**; a write from the
per-connection reader races the broadcast, and gorilla's
`panic("concurrent write to websocket connection")` lands in a goroutine that
**has no recover** — the whole process goes down. A leak-closure ticket would
have shipped an availability defect.

**2 — Device creation becomes a black hole for the role this ticket exists to
serve.** Creation hard-codes an empty account, while the seeded ordinary role
holds device create and pair. Ship revision 1 and an ordinary user creates a
device they can then **never list, pair, or delete**.

**3 — The cached account and the row account are two different inputs to one
rule**, so a device could appear in a listing and 404 on use, or the reverse.

### The leak inside the ticket's own acceptance criterion

The 404 body echoes the **resolved** device id, and resolution falls back to a
JID lookup that returns the instance's own id. So probing with a JID answers with
**another account's device name** for a real device, and with the submitted
string for a missing one. The criterion's "same body as a genuinely missing
device" was **false as written** — and the difference hands the prober exactly
what the refusal was meant to withhold.

### Other findings that changed the design

| Ref | Finding | Decision |
|---|---|---|
| A | The in-memory account **can** go stale, on one path | The attach path refreshes the cached field after a successful attach |
| B | Making the fetch-devices broadcast principal-filtering would change its semantics | It keeps them; the payload gains the field that lets narrowing happen **per recipient** |
| E | Twelve hand-placed guards need ticket 24's safety net | A boot-time assertion, same shape |
| F | The ownership 404 must echo the **caller's own string** | Adopted |

## Decision

`APPROVED`

- Rationale: the plan is traceable to every requirement and treats the three
  surfaces as the single property they are — a REST layer claiming isolation
  while the socket broadcast everything would make the claim false. Its two
  structural choices are what make it hold: the rule exists **once** and cannot
  be forgotten, because a route that names a device without it stops the server;
  and the check costs **nothing**, because the account is cached where the
  fan-out loop can read it. The panel round caught an availability defect that
  would have killed the process, a role-versus-feature contradiction that would
  have made device creation useless for ordinary users, and a leak in the
  ticket's own criterion — the refusal that was supposed to reveal nothing was
  revealing another account's device name.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-09-02 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Keep every socket write on the single hub goroutine — a unicast reply must not
   be written from the reader.
2. Give device creation the caller's account, or the ordinary role cannot use the
   feature it holds permissions for.
3. Make the cached account and the row account **one** input, and refresh the
   cache on every path that changes the account.
4. Echo the **caller's own string** in an ownership 404.
5. Run a mutation on the fan-out filter — a filter that compares a value with
   itself reads correctly and delivers everything.
6. Place the system identity where misuse would require importing the non-HTTP
   package, not in a leaf every file already imports.
7. Record the exemption for the account-scoped administration route **with its
   reasons**, so it does not read as an oversight.
