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

- none

## Open decisions

- Whether the remaining historical documents should be trimmed; not in this slice.

## Related threads

- Parallel consolidation run `2026-11-30`; this file is owned by the instructions agent.
