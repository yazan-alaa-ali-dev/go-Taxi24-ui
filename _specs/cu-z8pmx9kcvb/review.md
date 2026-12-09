---
ticket: cu-z8pmx9kcvb
stage: review
mode: standard
status: complete
owner: reviewer
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvb"
  github: ""
---

# Review — cu-z8pmx9kcvb

> **Backfilled record (2026-09-19).** The `/review` command was not run for this
> ticket. What **did** happen, and what this file records, is the advisory panel
> review: the three lenses reviewed the first draft of the plan **before any code
> was written**, and every finding is answered in `plan.md > Panel response`.
> This file consolidates that real event into the review-gate shape. It does
> **not** claim a staged gate ran, and it does not claim the comprehension check
> was taken — see `comprehension.md`, where the questions are recorded as **not
> yet answered**.

## Review Scope

`spec.md` (15 acceptance criteria, 8 functional and 4 non-functional
requirements) and `plan.md` **revision 2**, plus the source files named in "Files
to change". The advisory panel ran read-only over **revision 1**; revision 2 is
the artifact its findings produced.

**Dependency status at the gate:** ticket 05's signing helper and ticket 06's
agent conventions are hard dependencies not on `main`. The branch is cut from
`ticket/cu-z8pmx9kcv9` (ticket 06, PR #5) and the PR targets that branch; the
regression baseline is measured against that parent, not `main`.

## Plan Summary

A **thin, stateless proxy**: one request in, one signed request out, the upstream
body handed back byte for byte. It owns no state, caches nothing and retries
nothing — the omni API owns the TTL, so a local copy would diverge the moment it
expired.

Five decisions shape it. **Layering follows the repo's actual grain** —
`domains/agent` → `infrastructure/agent` → `usecase` → `validations` → `ui/rest`,
with the outbound HTTP under `infrastructure/` because that is where every other
outbound integration lives. **`utils.AgentSignatureValue` is reused verbatim**;
calling it is the whole of REQ-4. **The upstream body is `json.RawMessage`,
returned byte-exact**, with one `Unmarshal` into a small struct that doubles as
the AC-11 well-formedness check. **A tighter budget than the bridge's**, taken
from the request context so it nests inside the server's 45s and dies with a
cancelled request. And **shed, don't queue**: a non-blocking semaphore answers
503 beyond four concurrent toggles.

## Risks

- **Two connection pools now target the same omni host** — ticket 06's 32 plus
  this one's 8 — so the process's upstream socket footprint is 40, not 8.
  Unifying them means editing `agent_bridge.go`, which IM-4 puts out of scope;
  left for whichever ticket next opens that file.
- **A second replayable request type.** The signature covers the body with no
  timestamp or nonce, so a captured `#debug on` can be replayed to re-enable
  debug for that number after its TTL lapses. Owned by ticket 05's scheme, not
  fixable here.
- **The full customer phone number is written to an `Info` log line** by AC-13 —
  a deliberate, accepted PII sink, recorded rather than discovered.
- **`DeviceMiddleware` adds `DEVICE_NOT_FOUND` and `DEVICE_MANAGER_UNAVAILABLE`**
  to this route, so the toggle fails on a fresh install with no devices paired —
  the accepted consequence of REQ-2.

## Assumptions

- The omni API is the single source of truth for debug state; GOWA storing a copy
  would be wrong, not merely redundant.
- The upstream toggle endpoint answers from a database, not a model, so a
  control-plane budget (15s) is right where the bridge needs 90s.
- Basic auth, where configured, is the admin boundary; this ticket enforces its
  presence rather than inventing a second authorization scheme.

## Open Questions

- None blocking. Rate limiting per actor or per phone is deliberately out of
  scope — concurrency is bounded, rate is not, and that is stated rather than
  implied.

## Panel Findings (advisory)

> Read-only lenses over `plan.md` + `spec.md` (ADR-010 / RP-1). **Advisory only**
> (RP-2). The finding-by-finding list is in `plan.md > Panel response`.

**Ten majors adopted, fifteen minors adopted, three declined with reasons.**

Two findings are worth naming first, because each invalidated a premise rather
than a detail:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-5]` | security | **The "admin-only" premise was unenforced.** Basic auth is installed only `if len(config.AppBasicAuthCredential) > 0`, and the default is none — so on a default deployment the endpoint would be open to anyone who could reach the port | The handler refuses with 503 `AGENT_DEBUG_DISABLED` while no credential is configured, and startup says so once |
| `[P-2]` | senior | The repo's own validation grain was the right home — **but the suggested `is.E164` is not sufficient**: ozzo v4.3.0's rule is `^\+?[1-9]\d{1,14}$`, so the plus is *optional* and `963938113282` would pass the very check AC-7 exists to fail | `is.E164` **plus** an explicit leading-`+` rule, in `validations/`; the bespoke helper and custom codes are dropped |

The second is the round's most instructive moment: the panel's recommendation was
adopted, and its *mechanism* was checked against the library source and found
wrong. Adopting the direction without verifying the detail would have shipped a
failing acceptance criterion.

The other majors:

| Ref | Lens | Finding | What changed |
|---|---|---|---|
| `[P-1]` | senior | The outbound HTTP sat in `usecase`, but **no file under `src/usecase` makes an external HTTP call** — verified against the one apparent counter-example | The signed POST moves to a new `infrastructure/agent` package |
| `[P-4]` | senior | `logAgentConfiguration` returns early when the bridge URL is empty, so a deployment setting **only** the toggle URL would get no URL and no header-name validation | The checks are factored into a helper run per configured URL, outside that early return |
| `[P-8]` | security | The new URL got none of the scheme/https validation the bridge URL gets, and signing defaults to off — so an `http://` toggle URL would put the shared secret on the wire **unwarned** | Fixed by the same helper as `[P-4]` |
| `[P-6]` | security | Device scoping was **decorative** — the resolved id only reached a log line | `device_id` now goes in the upstream body, as ticket 06's payload already does |
| `[P-7]` | security | Log injection through `phone` — the audit line is written on the failure branch too, where `phone` has failed validation **by definition** | Every operator-controlled value goes through `%q` |
| `[P-9]` | performance | `MaxConnsPerHost` is not backpressure — Go's transport **queues** the caller | A non-blocking semaphore that sheds with 503. This also answers the security lens's rate-limit finding |
| `[P-10]` | performance | The 15s rationale was **factually wrong** — the server timeout is 45s, not 15s | The budget is taken from the request context so it nests inside the 45s and dies with a cancelled request |
| `[P-3]` | senior | A dynamic code/status struct was foreign to a package where every type is `type X string` with a fixed code | Four fixed-code string types in that exact shape |

Among the minors, three closed correctness gaps rather than tidying: `[P-11]`
established that `map[string]any` is **not** "unmodified" for AC-6 (it coerces
numbers to `float64` and reorders keys), so the body is carried raw; `[P-16]`
caught that `io.ReadAll(io.LimitReader(…))` truncates an over-limit body into a
**bogus parse failure**, hiding the real cause; and `[P-21]` found
`docs/openapi.yaml` missing from "Files to change" — under IM-4 the route would
have shipped undocumented.

**Three declined**, each argued:

1. **Log a masked or hashed phone** (security). AC-13 requires *the target
   phone*; a masked value would not identify which customer diagnostics were
   enabled for, which is the point of the audit line. Kept in full, with `[P-7]`
   removing the injection risk.
2. **Route errors through `PanicIfNeeded` + `Recovery`** (senior). An upstream
   500 or timeout is a routine outcome of a proxy, not a programming error;
   `Recovery` would log every one as a panic and bury the audit line. The
   finding's substance is adopted in `[P-3]` instead.
3. **Drop the usecase layer** (senior). Every route in
   `registerDeviceScopedRoutes` takes a usecase interface, and that interface is
   what lets the handler test run without a live upstream. The lens's *primary*
   recommendation — move the HTTP out of `usecase` — is adopted in `[P-1]`.

## Decision

`APPROVED`

- Rationale: the plan is traceable to all 15 acceptance criteria and is the
  smallest change that satisfies them — a proxy that stores nothing, caches
  nothing and retries nothing, following the repo's existing layering rather
  than inventing one. It reuses the signing helper verbatim, which is what keeps
  raw-key and HMAC one decision in one place, and it explicitly declines to
  widen ticket 06's `callAgent` — a coupling that would have forced another
  ticket's file open. The panel round closed an unenforced authorization premise,
  an unvalidated `http://` path for the shared secret, a decorative device scope,
  a log-injection sink, and a backpressure mechanism that provided none; and it
  corrected two factual claims the plan had relied on. The three declines are
  each argued against an acceptance criterion or an existing precedent.
- The advisory panel informed this decision; it did not make it (RP-2).
- **Gate integrity caveat (backfill):** the comprehension check (CG-1..CG-4) was
  not taken. Under the workflow as written this decision would not have been
  recordable until it passed at 100%. The questions are prepared in
  `comprehension.md > Review gate` and remain unanswered.

## Approvals

> Single self-approval by the ticket owner (no distinct reviewer, no second
> approver).

- Approver (owner): `developer` (self-review; ADR-009 / RA-1), 2026-08-18 —
  recorded retroactively on 2026-09-19, **without** a completed comprehension
  check (see the caveat above).

## ADR reference

- ADR: none

## Required Follow-up Actions

Carried into `/implement` and `/verify`:

1. Verify the ozzo rules against the library's actual behaviour, not its name —
   both for the phone (the optional plus) and for the pointer fields. A rule that
   reads correct and skips empty values is the failure mode here.
2. Make the client's budget a struct field, overridable in-package, or AC-9 is
   unverifiable.
3. Assert the pass-through on the **raw response bytes**; decoding into
   `utils.ResponseData` produces a `map[string]any` and re-marshalling the test's
   own copy would reorder keys and round large integers — failing a correct
   handler.
4. Assert the audit line through logrus's own test hook, not a string sink; a
   sink captures the text formatter's output where every `%q` is escaped twice.
5. Confirm the 24 pre-existing failures on the **parent branch** in a separate
   worktree before calling them pre-existing.
6. Record the two-pool socket footprint and the replay window in the artifacts
   rather than leaving them to be discovered.
