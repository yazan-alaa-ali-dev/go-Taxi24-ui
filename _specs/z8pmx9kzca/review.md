---
ticket: z8pmx9kzca
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-25
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kzca"
  github: ""
---

# Review — z8pmx9kzca

> **Backfilled record (2026-09-19).** The `/review` command was not run. What
> **did** happen is the advisory panel review of revision 1 **against the
> source** — 40 findings, every one answered in `plan.md > Panel response`. This
> file consolidates that event into the review-gate shape. It does not claim a
> staged gate ran, and the comprehension check was not taken (see
> `comprehension.md`).

## Review Scope

`spec.md` (10 functional and 6 non-functional requirements, 8 constraints, and
the acceptance criteria covering ordering, boundary, switching, marking and the
operator surface) and `plan.md` **revision 2**. Branch cut from
`ticket/z8pmx9kzc9` (ticket 18's tip: the routing projection, the send gate, and
the send seam below it).

**Three of the four majors were raised independently by more than one lens, and
one of them — verified in whatsmeow's own source while answering the panel —
invalidated the mechanism revision 1 was built on.**

## Plan Summary

Not "a retry". Four separable pieces, each answering one of the ways this feature
goes wrong: a **pure ordering function** beside its single caller; a **lazy**
sibling read confined to the failure branch and issued only after the agent has
answered; an account boundary enforced **in SQL** so it survives a coding
mistake; and a switch rule driven by an **allowlist of conditions that prove
nothing was sent**.

The selection is inserted between the sanitise step and the delivery call — the
one place ticket 18's AC-3 reserved for it — and ticket 18's pre-flight refusal
is left exactly as written.

## Risks

- **Residual, recorded:** a socket that is down at the send instant but would
  have recovered within the delivery budget still causes a switch rather than a
  wait. §5.2 already made that choice; the alternative (waiting, then possibly
  losing the reply) is worse than the customer seeing a different number once.
- **Every `meta → *` transition is unreachable in production until ticket 20** —
  specified and tested, not exercised.
- **The account column is writable by anyone holding the shared credential**, and
  after this ticket that action reroutes live customer traffic. No new capability
  is granted, but the user story's promise is bounded by that column (CON-8).

## Assumptions

- The switch table stated once in the tree is what both the send path and the
  operator surface consult — otherwise NFR-6 is unenforceable.
- One fleet snapshot is sufficient for sibling connectivity on the failure
  branch.

## Open Questions

- None blocking.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). Full tables in `plan.md > Panel response`.

**40 findings.** Four design decisions came out of them.

**D1 is the one that matters most, and it is a correction to a fact, not a
preference.** Revision 1 asserted that a failure returning `ErrNotConnected`
proves nothing reached WhatsApp, and built the switch rule on it. The panel's
pressure on the duplicate-reply rule is what sent the author into whatsmeow's
source — where `SendMessage` reaches that error from **two indistinguishable
places**: one before the frame is marshalled (nothing sent) and one *after* the
frame was written and the reconnect found no socket (**WhatsApp may already hold
the message**). A switch on it is exactly the duplicate-reply bug the ticket
exists to prevent, arriving through the error the design most wanted to trust.

The rule was inverted into an **allowlist**, with unknown errors on the
**no-switch** side — so a whatsmeow version that adds an error this code has not
been taught about cannot cause a duplicate reply. The same change answered the
performance lens's strongest finding: connectivity is now read **at the send
instant**, which is not a prediction at all but the same condition the very next
call would hit.

**D0 — the pre-flight refusal does not move.** Revision 1 narrowed it so an
accounted Meta device could fall back. **All three lenses rejected it**, for three
separate reasons: it reinstates an exhaustion case (a device that can never
deliver holding one of 32 in-flight slots and up to 90 s per inbound message, on
an **unauthenticated** trigger); it **inverts** a ticket-18 acceptance test that
revision 1 described as "rewired to the new signature"; and it buys nothing,
because every transition out of a Meta arrival is refused in this scope.

**D2 — three things that look like one.** The panel caught both halves: the
**conversation** must not swap with the device (the debug row's chat key resolves
through a **per-device** LID lookup, so fixing the device key alone still
de-partitions it on exactly the failover path), and the **customer's address**
must not either (a LID is meaningful only inside the arrival device's LID map — a
sibling that has never spoken to this customer has no mapping, so at best the
send fails and at worst it resolves **elsewhere**). The resolved-phone check
stopped being decorative and became the load-bearing guard for **every** switch.

**D3 — marking.** Two lenses independently showed the planned call site can never
carry a send error, so the criterion was unimplementable as drawn — and worse, if
the *refusal reason* had fed the counter instead, three brief reconnects would
write a never-auto-cleared `blocked` on a healthy number. A stranger messaging
the number three times during a 30-second logout could have taken it out of
service. The classification now reads the **error**, terminal is narrow,
everything unknown is transient, and the window is bounded.

The asymmetry is recorded deliberately: the transport gate is fail-**closed**
because refusing to send is inaction, while marking is an **action** that takes a
working number out of service and is never lifted automatically — so its default
must be "do not".

## Decision

`APPROVED`

- Rationale: the plan is traceable to every acceptance criterion and is shaped
  around the four specific ways this feature causes harm rather than around the
  happy path. Its guards are structural: the boundary is SQL, the ordering is
  pure and bounded to two entries, the sibling read cannot touch the green path,
  and the switch allowlist fails safe on anything unrecognised. The panel round
  corrected a factual premise verified in a dependency's source, reversed a
  narrowing that would have inverted a prior ticket's acceptance test, caught two
  things that must **not** swap with the device, and found a marking design that
  was both unimplementable and a denial-of-service.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken; under the workflow as written this decision would not have been
  recordable until it passed at 100%.

## Approvals

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-25 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check.

## ADR reference

- ADR: none

## Required Follow-up Actions

1. Re-measure the ticket-18 read baseline on the **unmodified tree of this
   branch** before the first edit, so NFR-1's "+0" is measured rather than
   inherited.
2. Ask the connectivity question through **one** seam in both the ordering and
   the send exit — two seams can disagree and produce a fallback that silently
   never fires.
3. Prove the per-attempt budget by letting an attempt actually consume time, and
   run the mutation (deriving attempt 2's context from attempt 1's) to confirm
   the test fails.
4. Judge the **stored** transport, not the displayed one, when computing the
   operator-facing eligibility — a sanitised out-of-list value reads as
   whatsmeow.
5. Keep the ordering function free of context, I/O and error returns, in its own
   file, since its purity is an acceptance criterion.
6. Confirm by diff that no migration, no operator send path, and no deployment
   runtime file is touched.
