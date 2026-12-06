# State

Updated: 2026-12-06 · Branch: main · Last commit: `59d7489`

## Now

Agent-kit workflow: instructions in `AGENTS.md`, behaviour in `docs/SPEC.md`,
provider measurements in `docs/PROVIDERS.md`, privacy facts in `docs/PRIVACY.md`,
design decisions in `DESIGN.md` and `docs/DESIGN_SYSTEM.md`, milestone outcomes
in `docs/HISTORY.md`. Interface skills were swapped this session (see Done).

## Done this session

- Set Tinsel Alpha for every role: Agent-kit `local/MODELS.md` and
  `local/routing.json` now route advisor, lead, implementation, bulk,
  researcher, auditor, designer and image to `opencode/tinsel-alpha-free`,
  variant `max`; installer run applied (2 changes), both validators ok.
  SpectreMail `AGENTS.md` project override updated to the same model.
- Removed the four project taste skills (`design-taste-frontend`,
  `industrial-brutalist-ui`, `minimalist-ui`, `full-output-enforcement`) with
  the skills CLI; `skills-lock.json` updated to match.
- Installed the six screenshot interface skills from `emilkowalski/skills` at
  project scope: `emil-design-eng`, `animate`, `choreograph`, `apple-design`,
  `gestures`, `mobile-native`. Verified: skills list is exactly those six and
  no tracked file outside `.agents/skills` references the removed ids.
- Rewrote this file from scratch; the retired-tooling guard passes again (the
  previous local state refresh had reintroduced the retired name).

## Next

1. Commit the skills change, lockfile and `AGENTS.md` routing edit, which are
   currently uncommitted, once approved.
2. Finish the coordinating parent task; `docs/PLAN.md` task 6 remains open.
3. Have a person accept the built website and extension.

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

- Setup change 2026-12-06 (this session); PR #274 merged the retired-tooling removal.
