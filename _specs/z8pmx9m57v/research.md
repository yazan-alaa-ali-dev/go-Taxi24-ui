---
ticket: z8pmx9m57v
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-30
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m57v"
  github: "https://github.com/yazan-alaa-ali-dev/go-whatsapp-web-multidevice/pull/20"
---

# Research — 21 · Make the account a real owner of devices

> **Backfilled record (2026-09-19).** Reconstructed from `intake.md`, `spec.md`
> and `plan.md`, which carry the findings this investigation produced. The
> ClickUp task for this ticket was itself authored from a read-only investigation
> of the account layer that located **six gaps (G1–G6) by symbol** — that
> investigation is what this file records. It does not claim that a `/research`
> command ran on 2026-08-30.

## Anchors, not line numbers

Every location below is named by **symbol**. The line anchors quoted in earlier
tickets of this series were already stale by the time they were read.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/chatstorage/sqlite_repository.go` | `SaveDeviceRecord` — an "UPDATE, else INSERT" upsert. Its **UPDATE branch is a pinned invariant**: it writes `display_name`, `jid`, `ad_jid`, `updated_at` and nothing else, because it runs on every reconnect. Widening it would zero the routing columns of every device overnight. The INSERT branch is where an account can be bound. |
| `src/infrastructure/chatstorage/account_repository.go` | Home of the account rows written by tickets 16–19, and therefore where an account delete belongs. |
| `src/domains/chatstorage/interfaces.go` | `IChatStorageRepository` and the account error sentinels. Anything declared here has two obligatory mirrors (see the anti-pattern below). |
| `src/infrastructure/whatsapp/chatstorage_wrapper.go` | `deviceChatStorage` mirrors **every** account repository method explicitly. A method added to the interface without a mirror here is a **compile error**, not a runtime gap. |
| `src/infrastructure/whatsapp/device_manager.go` | `CreateDevice`, `loadFromRegistry`, `PurgeDevice`, `RemoveDevice`, and the `m.mu` mutex. Two behaviours here dominate the whole design: `CreateDevice` checks only the in-memory map, and `loadFromRegistry` **deliberately skips** records without deleting them. |
| `src/usecase/device.go` | `ListDevices` → `convertInstance`, built from the in-memory registry, which has no account. Also the `DEVICE_LOGGED_OUT` broadcast, which re-implements the device list. |
| `src/usecase/account.go` | `AttachDeviceToAccount`, `SetAccountDeviceOrder`, `SetAccountDeviceSendState` — all three write the routing columns **straight to SQL without touching the registry**. |
| `src/usecase/send.go` | Carries the `context.WithoutCancel` + timeout idiom already in use for detached work — the precedent the cascade's per-device budget follows. |
| `src/ui/rest/device.go` | `GET /devices`, `GET /devices/:device_id`. Registered on `apiGroup`. |
| `src/ui/rest/account.go` | The `/accounts` group and `RequireBasicAuthConfigured`, which answers `503 ACCOUNTS_AUTH_REQUIRED` when `APP_BASIC_AUTH` is unset — precisely so the account topology is not served anonymously. |
| `src/cmd/rest.go`, `src/cmd/root.go` | Middleware order, `middleware.RequestTimeout` (**45 seconds**), basic-auth mounting, and the service wiring. `root.go` carries a rationale comment — "the account layer holds no device manager" — that a cascade would make false. |
| `src/domains/device/`, `src/domains/account/` | The DTOs (`Device`, the account request/response shapes) and the usecase interfaces the REST layer codes against. |
| `readme.md` | Documents the endpoint table — and, decisively, a **`purego`** build tag providing a pure-Go SQLite for hosts with no C toolchain. |
| `docs/openapi.yaml` | Has specified the account endpoints since ticket 16. Any new account route or device field leaves it stale if unedited. |
| `scope.txt` | Rule 03 forbids a shared default account — which is why a blank `account_id` may never be read as "the un-accounted fleet". |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | `AppBasicAuthCredential` — the value that decides whether the account layer is reachable at all (and therefore whether it may be visible). |
| `src/.env.example` | `APP_BASIC_AUTH`. No new setting is required. |
| `.claude/project-config.yaml` | `validation_checks` / `validation_profiles` — the `go-source` profile applies. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the three workflows | **Deployment runtime files — read only; never modified** (GU-2, CON-1). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — one existing INSERT gains one existing column; one new
  conditional delete. **No migration, no schema change** (CON-2): every column
  this ticket writes was created by migrations 51–58 and has been dormant since
  ticket 16.
- **device manager** — a new account-scoped creation path, with the legacy
  `CreateDevice` becoming a wrapper over the same body (REQ-4).
- **device usecase** — a routing merge on both read paths, and a filtered list.
- **account usecase** — create-in-account, list-in-order, delete/cascade.
- **REST** — three new routes on the `/accounts` group, one new query parameter,
  and a visibility gate on `GET /devices`.
- **documentation** — `readme.md` **and** `docs/openapi.yaml`.
- **Not affected:** the reply path, fallback order and transport rules of tickets
  18/19 (CON-4); `PurgeDevice` itself; authentication (NFR-7).

## Available validation commands  <!-- RS-3 -->

| Check | Command |
|-------|---------|
| go-build | `go build -C src ./...` |
| go-vet | `go vet -C src ./...` |
| go-test | `go test -C src ./...` |

**Baseline, measured on the untouched tree:** build clean, vet clean, and
`go test` reporting **132 distinct failing tests** — every one of them
`Binary was compiled with 'CGO_ENABLED=0', go-sqlite3 requires cgo to work`.
There is no gcc on this host.

That baseline is what makes the `purego` build tag documented in `readme.md` the
single most valuable thing this investigation found: under
`go test -C src -tags purego ./...` the sqlite-backed tests run against a **real
database** on this host, and the 132 "failures" are not failures at all. Earlier
tickets in this series recorded their storage assertions as unverifiable without
needing to.

## Risks & unknowns  <!-- RS-4 -->

1. **The upsert is UPDATE-first, and the registry does not see every row.**
   `CreateDevice` checks only `m.devices`, while `loadFromRegistry` deliberately
   skips records without deleting them. A `device_id` that exists **as a row but
   not in the registry** therefore passes the uniqueness check, takes the UPDATE
   branch, leaves `account_id` unwritten, overwrites the shadowed row's
   `display_name`/`jid`/`ad_jid` with the empty values of a fresh instance — and
   answers `200`. Any claim that "the account on the first row is true by
   construction" is **false**, and a test running on an empty table cannot catch
   it.
2. **Adding a method to `IChatStorageRepository` without mirroring it on
   `deviceChatStorage` does not fail at runtime — it fails to compile.**
3. **The 45-second request deadline can tear a device in half.** `PurgeDevice`
   deletes the device row **even when its context is dead**, which would leave
   rows deleted while live whatsmeow store rows survive — re-adopted at the next
   boot as fresh account-less slots.
4. **`GET /devices` is not covered by `RequireBasicAuthConfigured`.** Publishing
   `account_id`/`priority`/`send_state` there would hand the account topology —
   which number belongs to which customer, which is blocked — to anonymous
   callers in an unauthenticated deployment.
5. **"Re-read, then delete" leaves a window** in which `AttachDeviceToAccount`
   can land, and there is **no foreign key** to catch it.
6. **Two correctly-shaped account ids differ only by their contents.**
   `acc_alpha` and `acc_alpha2` both pass `requireAccount`; a one-boolean
   irreversible fleet purge has nothing to tell them apart.
7. **A cached account on `DeviceInstance` would be wrong immediately.** The three
   attach/order/state routes that already ship write those columns straight to
   SQL without touching the registry — and wrong in the direction that matters,
   showing a device as unattached while the reply path treats it as a sibling
   (NFR-2).
8. **`GET /devices` must not become fallible.** The UI refetches this list on
   four websocket events; a transient SQLite lock turning into a 500 is worse
   than a degraded answer. The **filtered** call is the opposite case: answering
   "no devices in that account" when the truth is "the query failed" is worse
   than failing.
9. **Two different answers to "the devices of account X" will exist** — a
   registry-sourced filter (a shadowed row is invisible) and a storage-sourced
   list. One of them must be declared authoritative.
10. **`ValidateAccountID` rejects `""`**, so validating the filter
    unconditionally would turn plain `GET /devices` into a `400`.
11. **`GetDeviceRecord` selects `webhook_secret`**, so a naive merge would pull a
    secret into a read path that never carried one.
12. **Returning a persist error leaves a ghost slot in `m.devices`** — and the
    obvious cleanup, `RemoveDevice`, would **deadlock**: `CreateDevice` holds
    `m.mu` under `defer` and `RemoveDevice` takes the same mutex.
13. **The cascade is O(N×D).** `PurgeDevice → deleteStoreRowsForJID` enumerates
    **both** whatsmeow containers per device; that, not the account query, is
    what would exhaust the request budget.
14. **A device missing from the registry is reported purged while its store rows
    and the phone-side link survive** — a pre-existing property of
    `DELETE /devices/:device_id`, not introduced here.
15. **Extracted media lives in one flat shared folder** (`statics/media`) with no
    per-device partition, so neither the existing purge nor a cascade can delete
    a device's media (CON-6, inherited).
16. **`docs/openapi.yaml` is easy to miss.** It has specified the account
    endpoints since ticket 16; documenting only `readme.md` leaves the
    machine-readable spec stale.
17. **The local database predates the account layer.** Whether the AC-18 reset
    has anything to act on cannot be assumed — it must be inspected and the
    observed state reported.
18. **`main` does not carry the account layer.** It exists only on the tip of
    `ticket/z8pmx9m4nd`, so the branch must be cut from there and the PR must
    target that branch — a deliberate departure from GU-4's "clean `main`".

## Open questions  <!-- RS-5 -->

> Settled by the owner's six decisions (`ticket.md > Owner decisions`) and by
> `intake.md > Scenario S-2`. None remained open.

1. **Does the account become an access boundary?** → No. It stays an
   organizational / routing layer; tenancy is a later ticket (D1, NFR-7).
2. **Is `POST /devices` modified to take an account?** → No, not even optionally.
   A **new** route is added and the two paths coexist deliberately; a later
   ticket retires one (D2, CON-5).
3. **Are existing account-less devices backfilled?** → No. They stay as they are
   and the owner attaches them manually; `scope.txt` rule 03 forbids a shared
   default account (D4, CON-3).
4. **What happens when a customer cancels their subscription?** → The account is
   deleted **together with** its devices — the S-2 scenario — but only when the
   caller asks for the cascade explicitly (D5, NFR-5).
5. **How is the cascade ordered so nothing is left inconsistent?** → Devices are
   selected **by `account_id`** and the account row goes **last** (D6, NFR-6).
6. **What is documented?** → `readme.md`, and `docs/openapi.yaml` as well — the
   latter found during planning rather than at intake (D3, AC-17).

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1). The six gaps G1–G6 were located by symbol.
- The baseline figures above were measured on the untouched tree before any edit,
  so the post-change comparison is meaningful.
