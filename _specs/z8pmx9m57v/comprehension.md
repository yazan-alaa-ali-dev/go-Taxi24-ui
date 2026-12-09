---
ticket: z8pmx9m57v
stage: verify          # the gate this record was last prepared for
mode: standard         # single workflow form — no other modes (ADR-009)
status: in_progress    # not_started | in_progress | complete
owner: developer       # the ticket owner (self-review)
updated: 2026-09-19
result: not_taken      # quiz outcome — not answered; see the note below (CG-4)
score: 0/7             # correct / total — no answer has been recorded
decision: none         # no gate decision is carried by this record
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m57v"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/20"
---

# Comprehension — z8pmx9m57v

> Single-owner gate control (ADR-009 / CG-1..CG-4). At each gate the owner answers
> multiple-choice questions (**≥4 options each**) generated **from the artifact
> under review**. The gate records its decision **only if 100% of answers are
> correct** (CG-4). Each question's options are listed **alphabetically** — the
> correct answer's position must carry no signal.
>
> **Backfilled record (2026-09-19).** This ticket was delivered without the
> staged gate commands, so the comprehension check was never taken. The questions
> below are generated from the real artifacts (`plan.md` + `spec.md` for the
> review gate; `implement.md` + `spec.md` for the verify gate), exactly as CG-2
> requires — but the **Owner's answer** column is deliberately empty, and the
> correct option is not marked. An answer written by anyone other than the owner
> is not a comprehension check; it is the thing the check exists to prevent.

## Review gate

> Questions derived from `plan.md` (revision 2) + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | Revision 1 claimed AC-2 was "true by construction". Why was that false? (`plan.md > D-A`; AC-2/AC-3a) | (a) Because `SaveDeviceRecord` runs inside a transaction that the account write is outside of; (b) Because `CreateDevice` checks only the in-memory map while `loadFromRegistry` deliberately skips records — so a device id existing as a row but not in the registry takes the **UPDATE** branch, leaving `account_id` unwritten while the shadowed row's identity is overwritten and a `200` is returned; (c) Because the INSERT branch reads `account_id` from the registry entry, which is populated after the insert; (d) Because the column default is `''` and SQLite ignores a bound empty string on INSERT | | |
| 2 | Why is the UPDATE branch of `SaveDeviceRecord` left untouched, when widening it would be the simpler fix? (`plan.md > D-A`; AC-14/NFR-4) | (a) Because the UPDATE branch is generated code and cannot be edited by hand; (b) Because it runs on every reconnect, so widening it would zero the routing columns of every device overnight — the invariant pinned by `TestSaveDeviceRecordPreservesRouting`; (c) Because CON-2 forbids changing any statement that touches a column added by migrations 51–58; (d) Because the legacy `POST /devices` path depends on the UPDATE branch never writing an account | | |
| 3 | Why is the account merged from the database on each read rather than cached on `DeviceInstance`? (`plan.md > D-B`; NFR-2) | (a) Because `AttachDeviceToAccount`, `SetAccountDeviceOrder` and `SetAccountDeviceSendState` write those columns straight to SQL without touching the registry — a cached field would be wrong immediately, and wrong in the direction that shows a device as unattached while the reply path treats it as a sibling; (b) Because `DeviceInstance` is recreated per request, so a cache would never survive; (c) Because caching would cost one query per device, violating NFR-3; (d) Because the registry is rebuilt on every websocket event, discarding any cached field | | |
| 4 | `GET /devices` and `GET /devices?account_id=X` behave differently when the storage read fails. How, and why? (`plan.md > D-B`) | (a) Both return `503`, matching the `/accounts` group's behaviour; (b) Both log and degrade, because the UI refetches this list on four websocket events; (c) The unfiltered call logs and serves the list with empty routing fields; the **filtered** call returns the error — answering "no devices in that account" when the truth is "the query failed" is worse than failing; (d) The unfiltered call returns the error and the filtered call degrades, since a filtered result is advisory | | |
| 5 | Why is `expected_devices` **required** for the cascade, on top of the explicit `purge_devices=true`? (`plan.md > D-C`; AC-11) | (a) Because the count is needed to size the per-device budget against the 45-second deadline; (b) Because `acc_alpha` and `acc_alpha2` are both correctly shaped and both pass `requireAccount` — only the count tells them apart before anything is destroyed; (c) Because the conditional `DELETE … WHERE NOT EXISTS` needs the count in its predicate; (d) Because a resumable cascade must know how many devices remain in order to report progress | | |
| 6 | Why does `GET /devices` hide the routing fields when `APP_BASIC_AUTH` is unset? (`plan.md > D-D`; AC-15a) | (a) Because `GET /devices` is registered on `apiGroup` and is **not** covered by the guard that makes `/accounts` answer `503` — publishing the routing columns there would hand the account topology to anonymous callers; (b) Because the fields are only populated once an authenticated actor has attached a device; (c) Because NFR-7 forbids any route from carrying account data; (d) Because the dashboard hides them client-side and the server mirrors that for consistency | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|------------------------------|------------------------|----------------|----------|
| 1 | The measured baseline was **132 failing tests**. What did that turn out to mean, and what made the validation real? (`implement.md > The discovery that made validation real`) | (a) 132 tests were genuinely broken on the tip branch and were fixed as part of this ticket; (b) Every one was the cgo stub (`go-sqlite3 requires cgo`) — and `readme.md` documents a **`purego`** build tag giving a pure-Go SQLite, under which the whole suite runs against a real database on this host; (c) The failures came from the missing `accounts` table and disappeared once the migrations were applied locally; (d) The baseline was measured after the first edit, so it included this ticket's own new tests | | |
| 2 | Why was the repository method named `DeleteAccountIfEmpty` rather than the planned `DeleteAccount`? (`implement.md > D-2`) | (a) Because `DeleteAccount` already existed on the usecase and the names would have collided; (b) Because it is named for its guard, so no caller can hold it as an unconditional delete — the property the whole cascade ordering depends on; (c) Because the interface forbids a verb-only method name; (d) Because it deletes only when `expected_devices` matches, which the original name did not convey | | |
| 3 | AC-18 (the database reset) is recorded as passing with a stated limit. What was actually found, and what was done? (`implement.md > The database reset`) | (a) The accounts rows were deleted and a `VACUUM INTO` backup was taken immediately before; (b) The reset was deferred to the deployment team and is recorded as not attempted; (c) The database holds 11 tables, **no `accounts` table, no `devices.account_id` column and zero device rows** — it predates migrations 51+, so nothing was deleted, no statement was run, no backup was needed, and the script refused to touch it rather than "succeeding" vacuously; (d) The reset ran and cleared `account_id`, `priority` and `send_state` in one transaction across 40 device rows | | |

- Score: **not taken.**
