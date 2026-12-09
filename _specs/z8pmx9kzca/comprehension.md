---
ticket: z8pmx9kzca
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
  clickup: "https://app.clickup.com/t/z8pmx9kzca"
  github: ""
---

# Comprehension — z8pmx9kzca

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
| 1 | Why is `ErrNotConnected` **excluded** from the switch allowlist? (`plan.md > D1`) | (a) Because it is returned before the frame is marshalled, so switching on it would be redundant with the connectivity check; (b) Because `SendMessage` reaches it from **two indistinguishable places** — one before the frame is written, and one *after* it was written and the reconnect found no socket, so **WhatsApp may already hold the message**; (c) Because whatsmeow wraps it differently across versions, so `errors.Is` is unreliable; (d) Because it is always accompanied by `ErrNotLoggedIn`, which is already on the allowlist | | |
| 2 | Where does an **unrecognised** error fall, and why? (`plan.md > D1`) | (a) On the switch side, since an unknown error is more likely a client-side refusal than a server acceptance; (b) On the **no-switch** side — a whatsmeow version that adds an error this function has not been taught about cannot cause a duplicate reply; (c) It panics, so the gap is found in testing rather than production; (d) It is retried once on the same device, then ends the message | | |
| 3 | When is sibling connectivity read, and why not earlier? (`plan.md > D1`) | (a) At the **send instant** — reading it when the agent responds is a prediction up to 90 s early, inside a window where auto-reconnect makes the socket legitimately flap, so one dropped keepalive would switch the reply for a device that recovers in seconds; (b) When the agent responds, so the ordering can be computed once; (c) At candidate-resolution time, since the fleet snapshot is taken there; (d) Never — connectivity is inferred from the previous send's outcome | | |
| 4 | All three lenses rejected narrowing ticket 18's pre-flight refusal. Give **one** of the three reasons. (`plan.md > D0`) | (a) It reinstates an exhaustion case: a device that can never deliver holds one of 32 in-flight slots and up to 90 s per inbound message, on an **unauthenticated** trigger; (b) It requires a migration to add the `meta_cloud` value; (c) It would move the refusal into `auto_reply.go`, which reads no device row; (d) It contradicts CON-6, since refusing early is a form of load balancing | | |
| 5 | On a switch, what deliberately does **not** swap with the device? (`plan.md > D2`) | (a) Nothing — the send target is indivisible precisely so everything swaps together; (b) The storage device and client (so the answer lands in the arrival's partition) **and** the customer's address (a LID is meaningful only inside the arrival device's LID map); (c) Only the storage device id, since the chat key is derived from the message id; (d) Only the account id, which must stay the arrival's for the audit line | | |
| 6 | Why would a resolved LID reaching a sibling be worse than a failed send? (`plan.md > D2`) | (a) Because the sibling would retry indefinitely against an unmapped address; (b) Because at worst it **resolves elsewhere** — the reply reaches the wrong person, which is the failure this ticket exists to prevent, arriving *around* the SQL boundary rather than through it; (c) Because the LID map write would corrupt the arrival device's store; (d) Because whatsmeow panics on an unmapped LID rather than returning an error | | |
| 7 | Marking is deliberately asymmetric with the transport gate. What is the asymmetry and why? (`plan.md > D3`) | (a) The gate fails **closed** because refusing to send is inaction; **marking** is an action that takes a working number out of service and is never lifted automatically, so its default must be "do not" — and the classifier therefore reads the send error, with unknown treated as transient; (b) The gate fails open and marking fails closed, so a misread transport cannot silence a number; (c) Both fail closed, but marking additionally requires an operator confirmation; (d) The gate is per-message and marking is per-account, so they cannot be compared | | |

- Score: **not taken.**

## Verify gate

> Questions derived from `implement.md` + `spec.md` (CG-2).

| # | Question (from the artifact) | Options (alphabetical) | Owner's answer | Correct? |
|---|---|---|---|---|
| 1 | Deviation D-1 added a production seam because a planned test **passed when it should not have**. What was wrong with it? (`implement.md`) | (a) It asserted a **proxy** — that the deadline looked roughly full — and at a 30-second budget with an instant stub, a shared deadline looks identical to an independent one; the fix was to let an attempt actually consume time, which needed a budget seam; (b) It drove the delivery function with a one-entry order, so the second attempt never ran; (c) It used a fake clock that both attempts shared; (d) It asserted on wall-clock duration, which is flaky under load | | |
| 2 | Deviation D-5 changed which value the operator surface judges. What was the drift? (`implement.md`) | (a) `devicesOfAccount` reports an out-of-list transport as `""`, and `""` is the column default the table reads as **whatsmeow** — so a row holding an unknown transport would have been shown as an **allowed** fallback while the reply path refuses it; (b) The surface read the arrival's transport instead of the candidate's; (c) The surface computed eligibility before the switch table was consulted; (d) The surface cached the value across requests, so a change took effect late | | |
| 3 | Deviation D-2 routes sibling connectivity through one seam. What does two seams risk? (`implement.md`) | (a) A data race between the ordering goroutine and the send goroutine; (b) The ordering selecting a candidate the send exit then refuses — with the arrival already excluded and nothing left to try, a fallback that **silently never fires**; (c) Double-counting the fleet snapshot against NFR-1; (d) An inconsistent coded reason in the two log lines | | |

- Score: **not taken.**
