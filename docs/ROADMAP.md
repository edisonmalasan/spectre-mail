# SpectreMail Development Roadmap

> **Status:** Draft approved for implementation planning  
> **Repository:** `edisonmalasan/spectre-mail`  
> **Architecture:** Monorepo — website + extension + shared packages  
> **Initial delivery strategy:** Website first, extension immediately after the shared core is stable  
> **Initial infrastructure target:** $0 paid backend infrastructure  
> **Website provider:** Guerrilla Mail — the only provider reachable from a browser web page  
> **Extension providers:** Mail.tm (primary) + Guerrilla Mail (fallback) — roles changed by M0, see `Project Status`  
> **Visual direction:** Spectral Swiss Utility  
> **Current public name status:** `SpectreMail` is a project codename until final naming/brand checks are complete

> **How to read this file.** This is the forward-looking ledger: what the program
> has reached, what is still blocked, and the gates a slice must pass. It is not
> the behavioural source of truth — that is `docs/SPEC.md` — and it is not the
> dated per-stage record: those measurements were kept in the milestone sections
> of this file and are recoverable from Git, with a compact summary in
> `docs/HISTORY.md`. A stage's numbers were true on its date; read them there,
> not as claims about the current tree. Reconcile the status below against Git
> and `docs/SPEC.md` before trusting a value from a previous session.

## Project Status

All milestones M0–M25 have reached their in-scope end state. None is an open
implementation milestone; what remains is a set of human and product decisions.

| Milestone | State |
| --- | --- |
| M0 — Provider compatibility spike | complete (gate satisfied — see `docs/PROVIDERS.md`) |
| M1 — Monorepo foundation | complete |
| M2 — Shared domain model | complete |
| M3 — Provider layer | complete |
| M4 — Mail parsing engine | complete |
| M5 — Website core MVP | complete in scope — 4 slices; 3 acceptance lines moved to M6/M10 |
| M6 — Website hardening | complete in scope — 3 slices; a 4th audited, not built |
| M7 — Spectral Swiss visual system | complete in scope — 4 slices |
| M8 — Extension foundation | complete in scope |
| M9 — In-page email integration | complete in scope — 3 slices |
| M10 — Verification workflow | complete in scope — verification actions, in-page fill, notification |
| M11 — Side panel + mailbox choice | complete in scope — panel surface, mailbox choice, verification state |
| M12 — Release hardening | complete in scope — permissions, privacy, security, branding, providers |
| M13 — Public beta | complete in scope — **not released** |
| M14 — Cross-browser expansion | **skipped by decision (2026-10-28)** — Chromium-only product |
| M15 — Post-beta evaluation | **decided (2026-10-28): Outcome A** — remains provider-powered |
| M16 — Reference investigation | complete in scope — public routes, five viewports, measured geometry |
| M17 — Full-page design contract | complete in scope — five product/information regions + truthful footer |
| M18 — Motion parity | complete in scope — measured tooltip fade reproduced with declared tokens |
| M19 — Independent UI comparison | complete in scope — 51/51 website cases and 10 routes × 5 viewports |
| M20 — Objective fixes | complete in scope — canonical article routes, six anchors, Copy feedback |
| M21 — Determinism recheck | complete in scope — extension tier green in repeated runs |
| M22 — Provider catalog foundations | complete — verdict **PARTIALLY MET** (`docs/HISTORY.md`) |
| M23 — Expired mailbox recovery | complete — both gone-screen controls now tell the truth |
| M24 — Automatic address recovery | complete — definitive expiry creates and persists without activation |
| M25 — Authorized free provider expansion | **PARTIALLY MET** (`docs/HISTORY.md`) — no new provider integrated |

### Open blockers (not milestones)

These are decisions and human gates, not implementation work. None is rounded
to a pass by a green test run.

1. **Provider authorization.** Written permission is still required from
   Mail.tm and Guerrilla Mail for a free client that competes with them, plus
   clarification of the "no proxy services" clause and of redistribution and
   competitive-use terms. Attribution wording and UI placement need approval.
   No provider is advertised as SUPPORTED without it. The measured outcome and
   the exact resume conditions are recorded in `docs/HISTORY.md` and `docs/STATE.md`.
2. **Final visual and functional acceptance.** No test in this repository reads
   a rendered pixel's colour or position. A person must look at the built
   website and extension and accept them.
3. **Website hosting and extension listing.** Where the website is hosted and
   whose developer account publishes the extension are decisions this
   repository cannot make for itself. No deployment, hosting, publishing or
   release pipeline exists or is planned for V1; the extension loads unpacked
   from `apps/extension/dist`.
4. **Live external delivery at scale.** One real external message was observed
   at message level on 2026-11-22 on one prepared mailbox (`euploading.com`,
   Mail.tm). It arrived as bare text with no `<a href>`, so no link anchor was
   extracted. Other candidates and other domains are NOT VERIFIED, and no
   live provider has been polled at this project's own cadence.

### How work is now bounded

Agent-kit `feature` slices replace milestone stages. A slice changes one part
of the product, records its acceptance criteria in `docs/SPEC.md`, and records
state in `docs/PLAN.md` and `docs/STATE.md`. The rules a slice must follow are
in `AGENTS.md`; the measured provider evidence is `docs/PROVIDERS.md`; the
compact record of what the milestones were is `docs/HISTORY.md`.

Each slice must:

- keep provider access behind the shared abstraction and never proxy a
  provider (this is product policy, independent of any provider's terms);
- keep all state inside the two declared storage areas and remove the whole
  area on request;
- prove each new assertion can fail, paste the real command output, and report
  what the check does **not** establish;
- leave `pnpm verify` green with no browser installed and run `pnpm test:browser`
  as its own job when a rendered surface changes.

## Privacy refusal

Do not claim:

> Messages never leave your device.

That is false while third-party providers receive the mail. Prefer:

> SpectreMail does not require an account and keeps its own mailbox state
> locally. Incoming mail is processed by the temporary-email provider powering
> the address.

The full account of what is kept, reached and not collected is `docs/PRIVACY.md`.

## Security review

Review:

```text
provider credentials
extension permissions
storage boundaries
message rendering
URL handling
content-script injection
site mapping
notification content
clear-data behavior
```

The nine areas and their instruments are recorded in `docs/SECURITY.md`. The
count is nine; an earlier version of this ledger said eight until the error was
measured and corrected.

## Permissions review

Every extension permission must answer:

> What user-facing feature requires this?

Remove anything unnecessary. The permission → call map is held by the browser
tier, asserted in both directions, so a declared permission with nothing behind
it is reported.

## Provider review

Before release:

- every provider a client names must be one that client can legally and
  technically reach;
- every attribution claim must come from a dated, verbatim source, with
  unmeasured obligations neither assumed nor denied;
- no provider response may be interpreted by presentation code;
- authorisation for competitive use must be written, not inferred.

---

*Earlier dated milestone sections were retired from this file when the project
moved to Agent-kit. They are recoverable from Git history; `docs/HISTORY.md`
keeps the compact milestone-and-PR summary.*
