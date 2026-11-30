# State
Updated: 2026-11-30 · Branch: main · Last commit: `78cde9b` Merge pull request #274 from edisonmalasan/chore/remove-openspec

## Now

The project has moved off OpenSpec to the Agent-kit workflow. Instructions live in
`AGENTS.md`; behaviour in `docs/SPEC.md`, provider measurements in
`docs/PROVIDERS.md`, privacy facts in `docs/PRIVACY.md`, design decisions in
`DESIGN.md` and `docs/DESIGN_SYSTEM.md`, and the M25 outcome in `docs/HISTORY.md`.

## Done this session

- Merged PR #274 (`chore/remove-openspec`): deleted OpenSpec skills, specs, config
  and CI references, and added an architecture guard test that rejects OpenSpec.
- Replaced the long project instructions with a short 12-rule `AGENTS.md` and the
  Agent-kit state documents (`STATE`, `SPEC`, `PLAN`, `DECISIONS`, `LESSONS`).
- Removed the dated GOAL records after M25, keeping the outcome, drafted inquiry
  and resume conditions in `docs/HISTORY.md`.

## Next

1. Finish the coordinating parent task; `docs/PLAN.md` task 6 remains open.
2. Have a person accept the built website and extension.

## Blockers

- **Provider authorization.** Written permission is still required before any new
  provider is integrated: DropMail's public third-party and competitive-use terms,
  Mail.tm's competitive-use and attribution wording, and Guerrilla Mail's
  redistribution terms. No new provider is advertised as SUPPORTED.
- **Final visual and functional acceptance.** No test reads a rendered pixel; a
  person must accept the built website and extension.

## Open decisions

- Whether the remaining historical documents should be trimmed; not in this slice.

## Related threads

- Parallel consolidation run `2026-11-30`; PR #274 merged the remove-openspec work.
