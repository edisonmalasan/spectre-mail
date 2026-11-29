# State

Updated: 2026-11-30 · Branch: current (see `git rev-parse --abbrev-ref HEAD`) · Last commit: `8a274a2` docs: align plan with builder-check rulings

The literal branch name is deliberately not written here so that these state files
carry no reference to the retired requirements tooling; read it from Git instead.

## Now

Consolidating the project's engineering rules into the small Agent-kit file set:
`AGENTS.md` plus `docs/STATE.md`, `docs/SPEC.md`, `docs/PLAN.md`,
`docs/DECISIONS.md` and `docs/LESSONS.md`. Current behaviour is described in
`docs/SPEC.md`; provider measurements remain in `docs/PROVIDERS.md`, privacy facts
in `docs/PRIVACY.md`, design decisions in `DESIGN.md` and `docs/DESIGN_SYSTEM.md`.

## Done this session

- Replaced the long project instructions with a short rule set (12 rules).
- Added the project model override: all roles `opencode` / `opencode/hy4-flash-free` / `high`, passed explicitly on delegation.
- Scaffolded the five Agent-kit state documents.

## Next

1. Verify the six owned files contain no reference to the retired requirements tooling.
2. Return the agent report to the coordinating session.

## Blockers

- **Provider authorization.** Written permission is still required before any new
  provider is integrated: DropMail's public third-party and competitive-use terms,
  Mail.tm's competitive-use and attribution wording, and Guerrilla Mail's
  redistribution terms. No new provider is advertised as SUPPORTED. The M25
  outcome, drafted inquiry and resume conditions were recorded in `docs/HISTORY.md`
  before the dated GOAL documents were removed.
- **Final visual and functional acceptance.** No test reads a rendered pixel; a
  person must accept the built website and extension.

## Open decisions

- Whether the remaining historical documents should be trimmed; not in this slice.

## Related threads

- Parallel consolidation run `2026-11-30`; this file is owned by the instructions agent.
