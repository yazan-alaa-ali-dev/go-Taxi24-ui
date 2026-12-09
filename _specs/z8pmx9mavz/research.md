---
ticket: z8pmx9mavz
stage: research
mode: standard
status: complete
owner: ai_agent
updated: 2026-09-08
backfilled: true
backfilled_on: 2026-09-19
links:
  clickup: "https://app.clickup.com/t/z8pmx9mavz"
  github: ""
---

# Research — 27 · Disable a device's webhook without deleting it

> **Backfilled record (2026-09-19).** Reconstructed from `spec.md`, `plan.md` and
> `implement.md`. It does not claim a `/research` command ran.

## Relevant directories  <!-- RS-1 -->

| Path | Why it matters |
|------|----------------|
| `src/infrastructure/whatsapp/webhook_forward.go` | **There is exactly one webhook decision function.** All thirteen event families funnel through `forwardPayloadToConfiguredWebhooks` (`:100`), which resolves the device row at `:108`. `forwardToWebhooks` is called from exactly one place (`:157`) under the allow flag — and the **deployment-wide fallback** (`:136`) sits **inside the same branch**, so one flag stops delivery rather than redirecting it. |
| `src/infrastructure/whatsapp/agent_bridge.go` (`:635`, `:1326`) | `runAgentBridge` resolves the **same row** through the **same helper**, with a comment recording that it deliberately adds no read — so the second gate is free. `agentEndpointFromRecord` is why clearing the URL makes the bridge fall back to the global agent. |
| `src/infrastructure/chatstorage/sqlite_repository.go` (`:1495`, `:1686`) | `deviceRoutingColumns` + the scan helper are shared by five read paths, so one column tail carries the new field everywhere. `SetDeviceWebhookConfig` writes **all four** webhook columns in one update — which is why clearing the URL destroys the secret and the event list. |
| `src/infrastructure/chatstorage/sqlite_repository_account_test.go` | `TestAccountMigrationsApplyToAPreExistingDatabase` builds a pre-ticket-16 database by **dropping every device column added after version 50** and re-running the whole migration list. Any new device column must join that rollback list. |

## Relevant config files  <!-- RS-2 -->

| File | Relevance |
|------|-----------|
| environment | The deployment-wide webhook list and agent URL — the two things an admin cannot reach today. |
| Deployment runtime files | **Read only; never modified** (GU-2). |

## Possibly affected services / layers  <!-- RS-3 -->

- **storage** — one boolean column on the shared routing tail.
- **`infrastructure/whatsapp`** — two gates on rows already in hand.
- **REST** — one route.

## Risks & unknowns  <!-- RS-4 -->

1. **The existing "disable" is three bugs, not one.** It destroys the settings,
   **redirects** the events to a deployment-wide endpoint the admin does not own,
   and leaves the **global** AI agent answering the customer.
2. **A new device column that is not added to the pre-existing-database
   rollback list makes the upgrade fail to boot** — the migration re-applies
   against a table that still has the column.
3. **A gate placed on the wrong side of the branch** would stop the device's own
   webhook and leave the global fallback firing — which is the bug being fixed,
   reproduced.
4. **A second gate that re-reads the row** would add a per-event query to the
   hot path for no gain.
5. **Thirteen event families** means a per-family gate would be thirteen places
   to forget; the single funnel is what makes one gate complete.

## Open questions  <!-- RS-5 -->

> All settled before implementation.

1. **One gate or thirteen?** → **One**, at the single decision function — and the
   global fallback is inside the same branch, so silence is complete.
2. **Does the agent gate cost a read?** → **No** — the bridge already holds the
   same row from the same helper.
3. **Where does the column live?** → On the shared routing column tail, so all
   five read paths carry it without further edits.
4. **Is this a new configuration surface?** → **No** — one column, one route, two
   gates. Deliberately minimal.

## Notes

- Read-only stage: nothing outside the artifacts was modified (GU-1).
- The shape of the existing code is what makes this ticket unusually small, and
  the plan leans on that rather than building anything new.
