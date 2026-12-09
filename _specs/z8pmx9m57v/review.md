---
ticket: z8pmx9m57v
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-30
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m57v"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/20"
---

# Review — z8pmx9m57v

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses reviewed revision 1 of the plan **against the source**,
> before any code was written, and returned 35 findings — every one answered in
> `plan.md > Panel response`. This file consolidates that real event into the
> review-gate shape. It does **not** claim a staged gate ran, and it does not
> claim the comprehension check was taken — see `comprehension.md`, where the
> questions are recorded as **not yet answered**.

## Review Scope

`spec.md` (21 acceptance criteria, 11 functional and 7 non-functional
requirements, 6 constraints, 20 test cases) and `plan.md` **revision 2**, with
`intake.md` as context — including the six owner decisions and the
subscription-cancellation scenario S-2. The panel ran read-only over **revision
1**; revision 2 is the artifact its findings produced. The senior lens had to be
re-run after its first attempt died on an API error.

**Branch note carried into `/implement`:** `main` does **not** carry the account
layer of tickets 16–19. The branch is cut from the tip of `ticket/z8pmx9m4nd`,
the only place it exists, and the PR targets that branch rather than `main` — a
deliberate departure from GU-4's "clean `main`", recorded here rather than
discovered later.

## Plan Summary

Three new routes on the existing `/accounts` group, two enriched device reads, and
**one** new column in **one** existing INSERT. No migration, no schema change, no
new table: every column written was created by migrations 51–58 and has been
dormant since ticket 16.

The shape is deliberately asymmetric. **Creation** binds the account at the
storage layer so the account is part of the row that is born — and the account
path *verifies* it, because the upsert it rides on cannot promise it. **Reading**
takes the account from the database on every request, never from a field cached
on the in-memory `DeviceInstance`. **Deletion** reuses `DeviceManager.PurgeDevice`
verbatim, is ordered for resumability, and is bounded so the 45-second request
deadline cannot tear a device in half. A fourth decision gates the *data* rather
than the route: with no `APP_BASIC_AUTH` configured, the three routing fields are
cleared from `GET /devices` and the filter answers `503 ACCOUNTS_AUTH_REQUIRED`.

## Risks

- **The cascade is irreversible and destroys customer data.** It is guarded by an
  explicit opt-in, a required `expected_devices` count, and a WARN log naming the
  actor and every enumerated device id **before** anything is destroyed.
- **The cascade is O(N×D)** — `PurgeDevice → deleteStoreRowsForJID` enumerates
  both whatsmeow containers per device. Bounded per device and resumable rather
  than capped; the bound is recorded so the next reader does not rediscover it.
- **A device missing from the registry is reported purged while its store rows
  and the phone-side link survive.** Pre-existing behaviour of
  `DELETE /devices/:device_id`; carried as a stated limit, not fixed here.
- **Shared media is not reclaimed** (`statics/media` is flat, CON-6). Inherited.
- **Three contract changes ship**, not pure additions: `IDeviceUsecase.ListDevices`
  gains a parameter, `domainDevice.Device` gains three JSON fields consumed by the
  dashboard UI, and `NewAccountService` gains a parameter.
- **AC-18 is production data.** `DELETE FROM accounts` is not undone by reverting
  the commit; its rollback is a `VACUUM INTO` backup taken immediately before, and
  it runs **after** the code is deployed, never before.

## Assumptions

- The account remains an organizational / routing boundary, not an access
  boundary (D1) — no route gains, loses or changes an auth check.
- `GET /devices` is not timer-polled by the dashboard (`useQuery(['devices'])`
  with no `refetchInterval`), so one extra query per call is acceptable.
- The `devices` table holds one row per WhatsApp slot — tens at most — so
  `account_id` needs no index and an in-memory filter is correct.
- Every column this ticket writes already exists; no migration is required.

## Open Questions

- None blocking. Two are deliberately left open as **stated limits** rather than
  resolved: the un-registered-device purge residue, and shared media files.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md`, **against the source** (ADR-010 /
> RP-1). **Advisory only** (RP-2). The finding-by-finding tables are in
> `plan.md > Panel response` and are not duplicated here.

**35 findings, 8 major** — **22 adopted, 3 declined with reasons, 2 corrections
to the panel, 3 claims of revision 1 corrected, 5 recorded with no change.**

**Revision 1 would not have compiled.** `deviceChatStorage` mirrors every account
repository method explicitly, and the new one was not mirrored (A-2). That alone
justifies the round.

Two lenses independently found the **same structural defect from opposite
directions** — security via the UPDATE-first upsert, senior via
`loadFromRegistry`'s deliberate skipping. Revision 1's central claim, *"the
account on the first row is true by construction"*, was **false**: a device id
that exists as a row but not in the registry takes the UPDATE branch, leaving
`account_id` unwritten while the shadowed row's identity is overwritten and a
`200` is returned — and revision 1's own tests ran on an empty table and could
not have caught it. Fixed by two cheap statements on the account path only: a
pre-existing-row check (`409`) before creating, and a read-back verification after
persisting. `spec.md` gained **AC-3a** for it.

The other findings that changed the design materially:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| A-3 | security | `GET /devices` is not behind `RequireBasicAuthConfigured`, so publishing the routing columns there leaks the account topology to anonymous callers | D-D — the REST layer gates the **data**, not the route; `spec.md` gained **AC-15a** |
| A-4 | performance | The 45s request deadline plus `PurgeDevice`'s unconditional row delete leaves half-purged devices the next boot re-adopts as fresh account-less slots | Per-device budget on `context.WithoutCancel` + 15s, a `ctx.Err()` check at the top of the loop, and untried devices reported as not attempted |
| A-5 | security | "Re-read then delete" still has a window for a late attach, and there is no FK | A single conditional `DELETE … WHERE NOT EXISTS` |
| A-6 | security | An irreversible fleet purge behind one boolean; `acc_alpha` and `acc_alpha2` both pass `requireAccount` | `expected_devices` required for the cascade; enumerated ids WARN-logged with the actor before the loop |
| A-7 | sec + senior | Rollback claimed a revert needs no data repair — and a file copy is not a valid backup of a live SQLite database | Rollback rewritten; `VACUUM INTO`; the reset runs **after** deployment |
| A-14 | performance | `GET /devices` would become able to `500` on a transient lock, and the UI refetches it on four websocket events | Unfiltered degrades with empty routing fields; **filtered** fails loudly |
| A-17 | security | `GetDeviceRecord` selects `webhook_secret`, which the new merge would pull into a read path | `applyDeviceRouting` copies exactly three fields and discards the record; stated in the code |
| A-18 | senior | AC-3 as written could only be asserted by reading the source — a tautological test | AC-3 restated in observable terms |

**Three declined**, each with a reason recorded: a hard cap on cascade size (a
limit the operator cannot raise, which would refuse a 40-device account forever —
the per-device budget plus resumability is strictly better); changing
`PurgeDevice` to handle a device missing from the registry (it would change
`DELETE /devices/:device_id` too, in a ticket that promised to reuse the purge
path verbatim); and splitting AC-18 into its own ticket (the owner asked for the
reset as part of this ticket, twice and explicitly).

**Two corrections went back to the panel**, and both matter:

1. The security lens proposed `m.RemoveDevice(id)` to clean up the ghost slot.
   That would **deadlock** — `CreateDevice` holds `m.mu` under `defer` and
   `RemoveDevice` takes the same mutex — and it would delete a storage row that
   was never written. The senior lens caught both. The fix is an inline
   `delete(m.devices, id)`.
2. The security lens asked for a present-but-blank `account_id` to be a `400`.
   Fiber cannot distinguish an absent parameter from a present-but-blank one
   through `c.Query`, and validating unconditionally breaks plain `GET /devices`
   (A-10). A blank value is treated as *no filter*; the underlying worry — that a
   blank could be read as "the un-accounted fleet", which `scope.txt` rule 03
   forbids — is addressed by never letting it reach the filter.

One omission was found by **re-reading the repository, not by the panel**:
`docs/openapi.yaml` was missing from the plan entirely, though it has specified
the account endpoints since ticket 16.

## Decision

`APPROVED`

- Rationale: revision 2 is traceable to all 21 acceptance criteria; it adds no
  migration and no schema change; it reuses `PurgeDevice` verbatim rather than
  reimplementing deletion; and its four contested decisions are each argued
  against a named alternative rather than asserted. The round did real work — it
  caught a plan that **would not have compiled**, a false central claim about
  AC-2, a data-leak path on an unauthenticated deployment, and a rollback story
  that was not a rollback. Two findings became new acceptance criteria (AC-3a,
  AC-15a) rather than silent design changes. The two residues that cannot be
  fixed inside this ticket's scope are carried as **stated limits**, not as
  claims.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-30 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Cut the branch from the tip of `ticket/z8pmx9m4nd`, not `main`, and target the
   PR at that branch. Do not stage ticket `z8pmx9m4nd`'s uncommitted STT work.
2. Mirror any new `IChatStorageRepository` method on `deviceChatStorage` in the
   same edit — it is build-critical, not a follow-up.
3. Measure the test baseline on the untouched tree **before the first edit**, and
   report the post-change figure against it.
4. Break each load-bearing guard deliberately and show the test fails, then
   restore. A green suite over new code proves little on its own.
5. Record the AC-18 database reset with its **exact statements** and the
   **observed** state of the database that was actually inspected — never a
   vacuous success.
6. State the two purge residues (a device the registry never loaded; shared media
   files) as limits in `verify.md` rather than claiming them fixed.
7. Add `docs/openapi.yaml` to the change set alongside `readme.md`.
