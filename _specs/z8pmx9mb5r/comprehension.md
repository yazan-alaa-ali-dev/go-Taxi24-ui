---
ticket: z8pmx9mb5r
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
  clickup: "https://app.clickup.com/t/z8pmx9mb5r"
  github: ""
---

# Comprehension — z8pmx9mb5r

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
| 1 | Why does the existing `sender` field on an outbound row add nothing? (`spec.md > Business goal`) | (a) Because it is null for messages the agent sends; (b) Because it stores the sending **device's** own JID, and the device is already its own column — so the **authorship** is discarded at the moment the row is written; (c) Because it is overwritten by the read path with the chat JID; (d) Because it is only populated when diagnostics were collected | | |
| 2 | Where does the origin value live, and what does that placement prevent? (`plan.md > Seam 1`) | (a) In the storage package, so the write cannot forget it; (b) In the one package **all six** capture points and the storage layer already reach — which imports nothing that could close a cycle back — so the setter, the reader and the validator **cannot drift into three packages**; (c) In the leaf auth package, beside the permission that gates it; (d) In each capture point's own package, with a shared interface | | |
| 3 | Why a struct rather than three loose context values? (`plan.md > Seam 1`) | (a) Because a struct can be marshalled directly into the response; (b) Because three flat values beside each other is **three chances for one of them to be missing**; (c) Because Go context keys must be unique types and three would collide; (d) Because the validator can only be attached to a named type | | |
| 4 | One structural finding says revision 1's unstamped-send warning "detects nothing". Why? | (a) Because it ran only under the test build tag; (b) Because it derived its answer from a Go stack **across a goroutine boundary**, where it is a **constant**; (c) Because the warning fired before the stamp was applied; (d) Because it compared the origin against a vocabulary that was still open | | |
| 5 | The other structural finding says the read path re-opened a closed hole. Which, and through what? | (a) Ticket 25's device scoping, through the WebSocket fan-out; (b) Ticket 27's cross-tenant read, through a **field** rather than a route — because the read-time name resolution was **account-blind**, which is exactly the shape a route-level guard does not catch; (c) Ticket 24's boot coverage, through an unguarded route; (d) Ticket 26's privilege ceiling, through a role grant | | |
| 6 | What does a row written before the migration report? (`spec.md`) | (a) The device's JID, as today; (b) "Origin not recorded" — and it is **never rendered as a guess**; (c) The static auto-reply origin, as the safest default; (d) Nothing — the field is omitted, so a client cannot distinguish it from a permission denial | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | D-1 records something the panel "could not predict". What was it? (`implement.md`) | (a) That the named test file does not exist — that part the panel did catch — but that the real file asserts the catalogue **count** *and* spells out every id, so both had to move; a new test then asserts the new permission's tier from three directions; (b) That the permission id collided with an existing one; (c) That the catalogue is generated, so the count cannot be asserted at all; (d) That the tier is derived at boot, so the assertion is order-dependent | | |
| 2 | D-2 says three more permission-count assertions moved, in packages this ticket otherwise does not touch. Why is that **not** a sign of scope creep? (`implement.md`) | (a) Because they are generated files and the change is mechanical; (b) Because each asserts the **derivation property** — a catalogue entry must reach admin with no grant edit — so the count moving is the assertion **doing its job**, and each now carries a one-line note saying so; (c) Because they were already failing before this ticket; (d) Because the plan listed them and the count was simply mis-stated | | |

- Score: **not taken.**
