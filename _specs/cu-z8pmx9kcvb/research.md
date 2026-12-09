---
ticket: cu-z8pmx9kcvb
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-08-18
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9kcvb"
  github: ""
---

# Research — 08 · Add the debug mode toggle proxy endpoint

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`, which carry the findings this investigation produced. It
> documents what the codebase looked like to the work, not a `/research` run that
> happened on 2026-08-18.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/usecase/` | Establishes a grain this ticket must follow: **no file under `src/usecase` makes an external HTTP call**. Verified — the only `net/http` use in `usecase/send.go` is `http.DetectContentType`. Every outbound integration lives under `infrastructure/`. |
| `src/infrastructure/whatsapp/agent_bridge.go` | Ticket 06's client. Its transport block (`:86-101`) is the field-for-field model for a second one, its payload (`:68`) already carries `device_id`, and its `MaxConnsPerHost: 32` is half of the socket-footprint question. `callAgent` itself is unexported and shaped around the bridge's own DTOs. |
| `src/pkg/utils/agent.go` | Ticket 05's `AgentSignatureValue` (`:44-49` — signs the **body only**, no timestamp or nonce), `ErrAgentKeyMissing` (`:62-65` — it can also propagate the digest helper's own error), and `RedactURL` (`:74-95` — which **keeps host and path**). |
| `src/validations/` | `*_validation.go` + ozzo + `pkgError.ValidationError` is the repo's validation grain, documented in `validations/AGENTS.md`. **ozzo v4.3.0's `is.E164` is `^\+?[1-9]\d{1,14}$`** (`is/rules.go:245`) — the plus is *optional*. |
| `src/pkg/error/` | Every type is `type X string` with a **fixed** code. A dynamic code/status struct would be foreign to the package. |
| `src/cmd/rest.go` | The middleware order that AC-2/AC-3 depend on: `BodyLimit` (`:46`, sized for video uploads), `RequestTimeout` (`:64`), basic auth installed **only** `if len(config.AppBasicAuthCredential) > 0` (`:102`, at `:113`), and `registerDeviceScopedRoutes` (`:141-142`) carrying `DeviceMiddleware`. |
| `src/cmd/root.go` | `logAgentConfiguration` — which **returns early when `AGENT_WEBHOOK_URL` is empty** (`:366-371`) — and the URL scheme/https checks (`:380-392`) that live behind that return. |
| `src/ui/rest/chatwoot_config.go` | `:113` — the existing precedent for mapping an upstream error explicitly rather than routing it through `Recovery`. |
| `src/ui/rest/call.go` | `:21-22` — binding a Fiber body straight to the domain DTO, the pattern that removes a duplicated request struct. |
| `src/middleware/timeout.go` | `DefaultRequestTimeout` is **45s** (`:12`), not the 15s an early draft assumed. |
| `src/middleware/recovery.go` | `:24` logs `"Panic recovered in middleware"` — which is what routing routine proxy failures through it would produce. |
| `docs/openapi.yaml`, `readme.md` | The documentation surfaces; IM-4 forbids touching a file not listed in the plan, so an omission here ships the route undocumented. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `src/config/settings.go` | Where `AgentDebugToggleURL` lands, mirroring `AgentWebhookURL`'s empty-is-disabled convention. |
| `.claude/project-config.yaml` | No profile is referenced for this ticket; validation is the explicit command list below. |
| `docker-compose.yml`, `docker/golang.Dockerfile`, `docker/entrypoint.sh`, the three workflow YAMLs | **Deployment runtime files — read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **`domains/agent`** (new) — DTOs and the two interfaces.
- **`validations`** (new file) — the request shape.
- **`infrastructure/agent`** (new package) — the hardened client and the signed
  POST. This is where the HTTP belongs.
- **`usecase/agent.go`** (new) — thin orchestration only.
- **`ui/rest/agent.go`** (new) — binding, envelope, audit line.
- **`cmd/`** — one config binding, one flag, one route registration, and a
  refactor of the startup URL checks.
- **Explicitly not touched:** ticket 05's `utils/agent.go` and ticket 06's
  `agent_bridge.go`, including the two-connection-pool question.

## Available validation commands  <!-- RS-3 -->

Run from `src/`:

```
go build ./...
go vet ./...
go test ./validations/... ./infrastructure/agent/... ./usecase/... ./ui/rest/... ./cmd/... ./pkg/...
```

**Baseline:** 24 tests fail across `infrastructure/whatsapp` and `usecase` on
this machine — whatsmeow `sqlstore` behaviour, and a Windows registry MIME
mapping that answers `application/x-zip-compressed` where the test expects
`application/zip`. They must be confirmed pre-existing by checking the **parent
branch** (`ticket/cu-z8pmx9kcv9`) into a separate worktree and running the same
packages, not by assertion.

## Risks & unknowns  <!-- RS-4 -->

1. **"Admin-only" is an unenforced premise.** Basic auth is installed only when a
   credential is configured, and the default is none — so on a default deployment
   this endpoint would be open to anyone who can reach the port.
2. **`is.E164` alone does not satisfy AC-7.** Its regex makes the leading plus
   optional, so `963938113282` would pass the very check AC-7 exists to fail.
3. **ozzo's `Required` on a `*bool` inspects the pointed-to value**, and `false`
   is a bool's zero value — so the legitimate "turn debug off" request would be
   rejected as blank. The same class of bug from the other side: ozzo **skips
   empty values**, so `Min(1)` silently passes a supplied `ttl_minutes: 0`, which
   is precisely what AC-8 exists to reject.
4. **`logAgentConfiguration` returns early when the bridge URL is empty**, so a
   deployment that sets **only** the toggle URL would get no URL validation and
   no header-name validation at all.
5. **`AgentWebhookSign` defaults to `false`**, so an `http://` toggle URL would
   put the shared secret on the wire — unwarned, since the scheme check lives
   behind that early return.
6. **Device scoping can be decorative.** Requiring `X-Device-Id` and then using
   the resolved id only in a log line satisfies nothing; ticket 06's payload
   already carries `device_id` upstream.
7. **The audit line is a log-injection sink.** It is written on the **failure**
   branch too, where `phone` has failed validation by definition.
8. **`MaxConnsPerHost` is not backpressure.** Go's transport **queues** the
   caller, so a slow upstream accumulates handler goroutines rather than shedding.
9. **`map[string]any` is not "unmodified".** Re-marshalling coerces numbers to
   `float64` and reorders keys; a typed DTO drops unknown fields. Neither
   satisfies AC-6.
10. **`io.ReadAll(io.LimitReader(…))` silently truncates** an over-limit body
    into a bogus *parse* failure, hiding the real cause.
11. **`RedactURL` keeps host and path**, so returning it to the caller would leak
    an internal hostname to everyone who hits the endpoint.
12. **A package `const` budget is unverifiable.** AC-9 cannot be tested against a
    value no test can shorten.
13. **The inbound body is bounded only by the global Fiber `BodyLimit`**, which
    is sized for video uploads.
14. **Two connection pools will target the same omni host** — 32 from the bridge
    plus this one's 8 — so the process's upstream socket footprint becomes 40.
    Unifying them means editing `agent_bridge.go`, which IM-4 puts out of scope.
15. **This adds a second replayable request type.** The signature covers the body
    with no timestamp or nonce, so a captured `#debug on` can be replayed to
    re-enable debug for that number after its TTL lapses. Owned by ticket 05's
    scheme.
16. **The full customer phone number will be written to an `Info` log line** by
    AC-13 — a deliberate PII sink that must be recorded as decided, not silent.
17. **`DeviceMiddleware` adds `DEVICE_NOT_FOUND` and
    `DEVICE_MANAGER_UNAVAILABLE`** to this route, so the toggle fails on a fresh
    install with no devices paired.
18. **A test asserting on a string sink captures the text formatter's output**,
    in which every `%q` is escaped a second time — the assertions would test the
    formatter rather than the handler.

## Open questions  <!-- RS-5 -->

> All settled before implementation; the answers are the ones the delivered
> design embodies.

1. **Where does the outbound HTTP live?** → `infrastructure/agent`, a new
   package. `usecase/agent.go` stays thin orchestration, following the grain.
2. **How is the phone validated?** → ozzo `is.E164` **plus** an explicit
   leading-`+` rule, in `validations/`. A bespoke `utils.IsValidE164` and custom
   error codes are dropped.
3. **How is the "admin-only" premise enforced?** → The handler refuses with 503
   while no basic-auth credential is configured, and startup says so once.
4. **How is concurrency bounded?** → A non-blocking semaphore that **sheds** with
   503 rather than queuing. This also answers the rate-limit concern.
5. **What is the budget, and where does it come from?** → 15s taken as
   `context.WithTimeout(c.Context(), …)`, so it nests inside the server's 45s and
   dies with a cancelled request. It is a **struct field**, overridable in-package
   by tests, not a `const`.
6. **How is AC-6's "unmodified" achieved?** → The body is carried as
   `json.RawMessage` and returned byte-exact, with exactly **one**
   `json.Unmarshal` into a two-field struct for the audit line — which doubles as
   the AC-11 well-formedness check.
7. **Is the phone masked in the audit line?** → **No.** AC-13 requires *the
   target phone*; a masked value would not identify which customer diagnostics
   were enabled for, which is the point. Kept in full, with `%q` removing the
   injection risk — an accepted, deliberate PII sink.
8. **Are errors routed through `PanicIfNeeded` + `Recovery`?** → **No.** An
   upstream 500 or timeout is a routine outcome of a proxy, not a programming
   error; `Recovery` would log every one as a panic and bury the audit line.
9. **Is the usecase layer dropped?** → **No.** Every route in
   `registerDeviceScopedRoutes` takes a usecase interface, and that interface is
   what lets the handler test run without a live upstream.

## Notes

- This stage is **read-only**: no source file, config, or deployment runtime file
  was modified (GU-1).
- Two facts quoted in an early draft were checked and found wrong here: the
  server request timeout is **45s**, not 15s; and `is.E164` makes the plus
  optional. Both were corrected before the design depended on them.
