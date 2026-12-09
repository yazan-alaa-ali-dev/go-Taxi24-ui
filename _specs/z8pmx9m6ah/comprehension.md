---
ticket: z8pmx9m6ah
stage: verify
mode: standard
status: in_progress
owner: developer
updated: 2026-09-19
result: not_taken
score: 0/8
decision: none
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9m6ah"
  github: ""
---

# Comprehension — z8pmx9m6ah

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
| 1 | Why does the WebSocket half ship in the same ticket as the REST scoping? (`spec.md > Business goal`) | (a) Because the socket shares the device middleware and the change is mechanical; (b) Because a REST layer that claimed isolation while the socket broadcast everything would make the claim **false**; (c) Because the handshake is the only place a principal can be established; (d) Because ticket 26 depends on the socket payload shape | | |
| 2 | The planned unicast reply was rejected as a **process-killer**. Why? (`plan.md`) | (a) It allocated a new connection per reply, exhausting file descriptors under load; (b) Every write today happens on the single hub goroutine; a write from the per-connection reader races the broadcast, and gorilla's concurrent-write **panic lands in a goroutine with no recover** — the whole process goes down; (c) It held the hub mutex while serialising the device list, deadlocking the event loop; (d) It wrote before the handshake completed, which gorilla treats as fatal | | |
| 3 | What would shipping revision 1 have done to an ordinary user's device creation? (`plan.md`) | (a) Nothing — creation is guarded by a permission the role does not hold; (b) Device creation hard-codes an **empty account** while the seeded role holds create and pair — so the user creates a device they can then **never list, pair, or delete**; (c) It would have assigned the device to the first account alphabetically; (d) It would have 403'd, because the ownership rule runs before the handler | | |
| 4 | One lens found a leak in this ticket's own AC-4. What was it? (`plan.md`) | (a) The refusal used 403 for a foreign device and 404 for a missing one; (b) The 404 body echoes the **resolved** device id, and resolution falls back to a JID lookup returning the instance's own id — so probing with a JID answers with **another account's device name**, while a missing device echoes the submitted string; (c) The refusal included a `WWW-Authenticate` header naming the required permission; (d) The elapsed time differed, because a foreign device was loaded before being refused | | |
| 5 | Why must the redacted fields be **skipped** rather than fetched and dropped? (`spec.md > REQ-6`) | (a) Because the storage layer caches what it reads, so the payload would persist in memory; (b) Because fetching and discarding satisfies the letter of redaction and none of its cost or exposure intent; (c) Because the fetch would fail for a caller with no account; (d) Because the wire format would otherwise change, breaking NFR-3 | | |
| 6 | Why does the non-HTTP entry point need an explicit system identity? (`spec.md > REQ-8`) | (a) Because it has no HTTP principal to stamp, and **fail-closed** redaction would otherwise silently strip fields from that surface; (b) Because its callers hold no token and must be rate-limited separately; (c) Because it bypasses the device middleware and needs its own ownership check; (d) Because the boot assertion counts its routes and would refuse to start | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation 1 moved the system principal out of the leaf package. What was the objection? (`implement.md`) | (a) The leaf may not import the permission catalogue it would need; (b) An all-permissions principal in a package **every file imports** is a loaded gun — one accidental REST call would be a **total authorization bypass no test would notice**; defining it in the MCP package means misuse from a REST file requires importing that package, which is visible in review; (c) It created an import cycle with the middleware registries; (d) It would have been initialised before configuration, holding an empty permission set | | |
| 2 | Deviation 3 **exempts** an account-scoped administration route from the boot assertion instead of guarding it. Why is guarding it the wrong answer? (`implement.md`) | (a) Because it would be a strict no-op and, more importantly, the **wrong question**: that route's scope is "does this device belong to `:account_id`", which the repository already enforces, whereas the ownership rule asks about the **caller's** account — mounting it there would look like a scope check while checking something else; (b) Because the route is public and the guard would 401 legitimate callers; (c) Because the guard needs a device instance and this route resolves a row; (d) Because the assertion flagged it incorrectly and the exemption suppresses a false positive | | |
| 3 | Deviation 4 extracted the fan-out filter because a mutation **survived**. What was the mutation, and why did it survive? (`implement.md`) | (a) Dropping the account comparison entirely — it survived because no test exercised a second account; (b) Comparing the message's account **with itself** — delivering everything to everyone while still reading like a filter — and it survived because the broadcast function cannot be unit-tested, since it needs a live connection; (c) Inverting the comparison — it survived because the test asserted only on the delivered count; (d) Returning early on an empty account — it survived because every fixture had one | | |

- Score: **not taken.**
