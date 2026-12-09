---
ticket: z8pmx9md6z
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-12
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9md6z"
  github: ""
---

# Research — 3 · JWT login, logout and a route guard

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/stores/auth.ts` | Ticket 2's single session owner. It can **rehydrate** a session but cannot create one — the gap this ticket closes. Its store action is where a teardown belongs. |
| `src/lib/cookies.ts` | The only door to cookie storage. |
| `src/lib/http.ts` | The bearer interceptor, and the exemption that keeps the auth endpoints bearer-free. |
| `src/lib/ws.ts` | Its reconciler already syncs from store subscriptions — so making the auth store one of its inputs closes the socket without a procedural step. |
| `src/App.tsx` | Where an **edge-triggered** effect can cancel and then empty the query cache on a session end. |
| `src/pages/connect.tsx` | Asks for a server URL, a username and a password and validates them by probing a device listing — **none of which exists any more**. |
| the route tree | Where the guard sits, and where the refused destination must be remembered. |
| the reference contract | Marks the principal **optional** on the token pair — which is what makes a pair-only sign-in insufficient on some deployments. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| — | No configuration change. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **a new login page and route**, plus the removal of the obsolete connect page.
- **the route guard** and the refused-destination memory.
- **the store action** that ends a session, and the three reactions to it.

## Risks & unknowns  <!-- RS-4 -->

1. **A user-initiated sign-out and a server-refused token are not the same
   event.** Tearing them down identically was the decisive defect of the first
   design: they share an outcome, not a cause, and conflating them loses the
   ability to tell the user which one happened.
2. **A teardown written as a procedure has to be invoked from every trigger** —
   and the one that gets forgotten is the failure. Written as a **state change**,
   the reactions follow from the status.
3. **A sign-out that throws before returning a promise skips the teardown
   entirely** — the one thing the acceptance criteria forbid.
4. **The principal is optional on the token pair.** A deployment that omits it
   would leave the user in a loop: signed in, then refused by the guard, because
   the store only marks a session authenticated when a principal is present.
5. **The login request must carry no bearer**, or a stale token participates in
   its own replacement.
6. **The query cache must be cancelled before it is emptied**, or an in-flight
   request repopulates it after the session is gone.
7. **The obsolete connect page validates against an endpoint that no longer
   exists**, so leaving it in place is not neutral.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **Where does the teardown live?** → **In the store action**, with the query
   cache, the socket and the routing all **reacting** to the status change rather
   than being called.
2. **How is the socket closed?** → It is not closed procedurally — the
   reconciler already syncs from store subscriptions, so the auth store simply
   becomes one of its inputs.
3. **What if the pair carries no principal?** → Fall back to a principal read, so
   a deployment that omits it does not trap the user in a sign-in loop.
4. **What if the sign-out call throws synchronously?** → The teardown still
   runs — the call is wrapped so that neither a synchronous throw nor a
   non-promise return can skip it.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The organising insight is architectural rather than a defect: **ending a
  session is a state change, not a procedure.**
