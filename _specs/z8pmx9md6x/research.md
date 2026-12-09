---
ticket: z8pmx9md6x
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6x"
  github: ""
---

# Research — 1 · Route all API traffic through a same-origin proxy path

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/stores/connection.ts` | Holds the backend address, the credentials and an `unconfigured` status, and persists all of it to `localStorage`. Almost everything in this ticket is deleting what existed only to feed the address. |
| `src/lib/http.ts` | The shared client whose base URL is read **out of the store** today. |
| `src/lib/ws.ts` | The WebSocket client — the one consumer that genuinely needs an origin, and after this change the only place `window.location` is read for one. |
| `src/pages/connect.tsx` | The form that submits the address. With nothing configurable, it has nothing to submit. |
| media / QR call sites | Consume absolute URLs the server builds **from its own `Host` header**, which are wrong behind a proxy. |
| the health check | Registered **outside** the configured base path, so it must be requested at the server root, not under the prefix. |
| `vite.config.ts` (dev proxy) | Must keep `npm run dev` working with **no operator input** — and a claim about it was wrong in the first draft (Risk 5). |
| the cURL/export dialog | Builds a copyable absolute URL, which needs an origin the Node test environment does not provide. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| `vite.config.ts` | The dev proxy. Read carefully; a first-draft claim about it would have shipped a broken dev environment. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **one new module** owning the prefix constant and the URL builders.
- **the HTTP and WebSocket clients**, re-pointed.
- **the connection store**, stripped to "did the backend answer".
- **the connect page**, removed.
- **media/QR consumers**, re-rooted.

## Risks & unknowns  <!-- RS-4 -->

1. **The stated security property was overstated.** The prefix hides the address
   from the *bundle*; it does not make the API unreachable to anyone who can
   already reach the origin. The spec gained a **Known limits** section rather
   than letting the overstatement stand.
2. **Absolute URLs from the server are wrong behind a proxy**, because it builds
   them from its own `Host` header — so re-rooting is required, not cosmetic.
3. **The health endpoint lives outside the base path**, so requesting it under
   the prefix would 404 on every deployment that sets one.
4. **The WebSocket needs an origin the prefix deliberately does not carry**, so
   it must derive one from the page — with the scheme mapped, not assumed.
5. **A wrong claim about the dev proxy would ship a broken dev environment** —
   the one place in this ticket where "it works on my machine" is the failure
   mode.
6. **The acceptance rule for the health probe and the WebSocket give-up ceiling
   are the two pieces of genuinely new logic**, invisible to the existing suite —
   so shipping them untested is shipping the riskiest part of the change with
   nothing that can fail.
7. **An origin needed only by a test is a reason to inject it twice** unless the
   injection point is chosen carefully.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the prefix live?** → **One module, one constant**, and it is the
   only place a request URL is built.
2. **Where does the WebSocket origin come from?** → `window.location`, with the
   scheme mapped explicitly.
3. **What happens to the connect form and the persisted store?** → Both go. With
   nothing configurable there is nothing to submit and nothing worth persisting.
4. **How does the cURL builder get an origin under Node?** → The origin is
   injected **once**, defaulting to the page's own, with an optional override
   that exists **only** so the test can run in the Node environment — the
   alternative shape would have made that test impossible.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- One first-draft claim was corrected here before it could ship a broken dev
  environment (Risk 5).
