---
ticket: z8pmx9md6x
stage: intake
mode: standard
status: complete
owner: developer
updated: 2026-09-11
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6x"
  github: ""
---

# Intake — 1 · Route all API traffic through a same-origin proxy path

> **Backfilled record (2026-09-19).** Delivered directly rather than through the
> seven staged commands. Reconstructed from `spec.md` and `plan.md`; it does
> **not** claim an `/intake` stage ran.

## Ticket Reference

| Field | Value |
| --- | --- |
| Slug | `z8pmx9md6x` |
| Title | 1 · Route all API traffic through a same-origin proxy path |
| Owner | developer |
| ClickUp | https://app.clickup.com/t/z8pmx9md6x |

> **Blocks:** `z8pmx9md6y` and the rest of the dashboard auth chain

## Goal

Today the dashboard asks the operator to type a **Server URL**, persists it in
`localStorage`, and feeds it into the HTTP client's base URL. **The backend
address therefore lives in the browser** — readable in devtools, in the persisted
store, and in every request line. Anyone who can open the dashboard learns where
the API actually is, and can then talk to it **directly — outside the proxy, and
outside whatever that proxy enforces**.

Remove that for good: all HTTP and WebSocket traffic leaves through a single
**relative same-origin prefix**, so the reverse proxy — or the server when it
serves this bundle — becomes the only party that knows the real address.

**Scope is transport only.** Nothing here changes what authenticates a request.

## User story

> As **a System Admin**, I want the dashboard to talk to the backend **only
> through a same-origin proxy path**, so that **the real backend URL never
> reaches the browser and cannot be read, scraped, or abused from the client
> bundle**.

## Readiness checks

- [x] Single focused outcome.
- [x] Goal stated in one or two sentences.
- [x] Success describable in observable, testable terms.
- [x] No hard-stop condition applies.
- [x] Deployment runtime impact known and called out below.

## Deployment runtime impact

**No source change to a deployment runtime file.** The dev proxy must keep
working with **no operator input**.

## Open questions

Recorded with the answers the delivered design embodies.

1. **Is the backend address a value or a constant?**
   **Answer: it stops being an address at all.** It becomes a **relative path
   prefix that only means something to the origin already serving the page** —
   and that single move collapses the rest: the HTTP client no longer needs the
   store, the WebSocket URL must come from `window.location` (the only place left
   that knows an origin), and the connect form, the `unconfigured` status and the
   persisted store all have nothing left to describe.

2. **What about absolute URLs the server returns?**
   **Answer: re-rooted onto the same prefix.** The server builds them from its
   own `Host` header, so they are **wrong behind a proxy** (REQ-5).

3. **Does the health check go under the prefix?**
   **Answer: no — at the server root**, because it is registered outside the
   configured base path (REQ-6).

4. **What is left of the connection store?**
   **Answer: no address, no username, no password — and no `unconfigured`
   status.** Connection state describes only whether the backend **answered**,
   never whether it was configured (REQ-8, REQ-9).

5. **What does an unreachable backend say?**
   **Answer: that the network failed** — and it never asks the operator to
   correct a URL, because there is no URL to correct (REQ-10).

6. **Is the central security property absolute?**
   **Answer: no — and the spec says so.** A *Known limits* section was added
   because the property as first stated was **overstated**.

## Readiness Status

`READY`
