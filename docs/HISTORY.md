# SpectreMail milestone history

A compact record of what the milestones reached and the PRs that carried them.
This is a summary, not a transcription of the dated stage records: before the
Agent-kit switch, `docs/ROADMAP.md` carried thousands of lines of per-stage
measurements, and those remain available in Git history. Behaviour now lives in
`docs/SPEC.md`; the forward ledger and its open blockers live in
`docs/ROADMAP.md`.

The dated `docs/GOAL.md`, `docs/GOAL-REPORT.md` and `docs/GOAL-REPORT-M25.md`
records were removed after M25 reached its terminal verdict. Their conclusions,
counts and human gates are summarised below and in `docs/STATE.md`; the full
original text remains in Git history for any dated research record that cites it.

| Milestone                          | Outcome                                                       | PRs / record        |
| ---------------------------------- | ------------------------------------------------------------- | ------------------- |
| M0 — Provider compatibility spike  | measured both live APIs; no push transport, no proxy          | `docs/PROVIDERS.md` |
| M1 — Monorepo foundation           | pnpm workspace, shared strict TypeScript, boundary rules      | #1–#12              |
| M2 — Shared domain model           | normalized model, no wire format                              | #13–#20             |
| M3 — Provider layer                | one contract, two recorded adapters                           | #21–#30             |
| M4 — Mail parsing engine           | pure text → codes and links, authored corpus                  | #31–#41             |
| M5 — Website core MVP              | create, address, inbox, message view; polling                 | #42–#55             |
| M6 — Website hardening             | storage contract, persistence, removal                        | #56–#61             |
| M7 — Spectral Swiss visual system  | tokens, focus, motion, page sections                          | #62–#74             |
| M8 — Extension foundation          | MV3 manifest, worker, popup, browser tier                     | #75–#83             |
| M9 — In-page email integration     | address insertion, creation delegation, site mapping          | #84–#95             |
| M10 — Verification workflow        | code copy/fill, notification                                  | #96–#109            |
| M11 — Side panel + mailbox choice  | panel surface, recent mailboxes, verification state           | #111–#128           |
| M12 — Release hardening            | permissions, privacy, security, branding, provider terms      | #134–#152           |
| M13 — Public beta                  | mailbox history, beta diagnostics; **not released**           | #154–#161           |
| M14 — Cross-browser expansion      | skipped by decision; Chromium only                            | decision 2026-10-28 |
| M15 — Post-beta evaluation         | decided Outcome A; remains provider-powered                   | decision 2026-10-28 |
| M16 — Reference investigation      | full public free route set, five viewports, measured geometry | 'ux-reference'      |
| M17 — Full-page design contract    | product + information regions, truthful footer                | #201–#208 area      |
| M18 — Motion parity                | Tooltip fade measured at 150 ms linear and reproduced         | PR #189 area        |
| M19 — Independent UI comparison    | 51/51 website cases, 10 routes × 5 viewports                  | #231–#234           |
| M20 — Objective fixes              | canonical article routes, six anchors, Copy feedback          | #234                |
| M21 — Determinism recheck          | repeated extension-tier runs green                            | #232                |
| M22 — Provider catalog foundations | verdict PARTIALLY MET; no candidate passed GOAL §4            | #245, #248–#254     |
| M23 — Expired mailbox recovery     | both gone-screen controls corrected                           | #258, #259, #261    |
| M24 — Automatic address recovery   | definitive expiry creates and persists without activation     | #263, #264          |
| M25 — Free provider expansion      | PARTIALLY MET; no new provider integrated                     | #268–#272           |

## Corrections worth carrying

- **browser-verification** found that the page wrote its stored mailbox but
  never offered the removal control. 152 unit tests had passed against that
  page; a real Chromium run named the defect.
- **load-independent-results** found an accessible-name query costing 170–430 ms
  inside a 1000 ms wait. The heading was never late; the wait was spent on the
  query. Preconditions, not assertions, were the defect.
- **surface-hierarchy** found that the address was treated as a datum but
  rendered below the brand wordmark, and that a 32-character Guerrilla address
  split its domain in the popup's 304 px content box.
- **guerrilla-liveness-detection** found that `email_addr` appears only on
  creation, not on a listing; every live mailbox was being reported expired.
  The fixtures carried the same wrong shape as the adapter, so the suite was
  green over the defect.
- **release-packaging** shipped the icon family and a store-acceptable archive;
  an uploadable archive is not a publication.
- **provider expansion** found no authorized, credential-free sender and no
  candidate passing the integration gate. One real incoming message was
  observed on one prepared mailbox on 2026-11-22; it arrived as bare text with
  no link anchor.

## What was retired with the switch

The promoted capability specifications and archived change artifacts were
deleted, not moved. Git retains them. The Agent-kit baseline in `docs/SPEC.md`
is a short statement of current behaviour and acceptance criteria, not a
translation of the old requirement tree. The measured evidence in
`docs/PROVIDERS.md`, `docs/DESIGN_SYSTEM.md`, `docs/BRANDING.md` and
`docs/PRIVACY.md` was kept.
