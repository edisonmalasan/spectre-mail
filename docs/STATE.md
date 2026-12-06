# State

Updated: 2026-12-06 · Branch: main · Last commit: `3221ffd` Merge pull request #284 from edisonmalasan/fix/picker-and-design-restyle

## Now

Agent-kit workflow: instructions in `AGENTS.md`, behaviour in `docs/SPEC.md`,
provider measurements in `docs/PROVIDERS.md`, privacy facts in `docs/PRIVACY.md`,
design decisions in `DESIGN.md` and `docs/DESIGN_SYSTEM.md`, milestone outcomes
in `docs/HISTORY.md`. Project routing lives in `.agent-kit/local/` (see Done).

## Done this session

- Skills swap merged (PR #275): four taste skills removed, six
  `emilkowalski/skills` interface skills installed at project scope.
- Project-level routing set: `.agent-kit/local/MODELS.md` + `routing.json` put
  every layer on `opencode/tinsel-alpha-free` variant `max`, with `AGENTS.md`
  as the authoritative override. The main kit was restored by the user and is
  untouched by this setup.
- UI audit merged (PR #276, `docs/UI-AUDIT.md`): advisor ruled D1-D9; direction
  in `docs/DECISIONS.md`.
- Fix stages 1-3 merged (PRs #277-279): press feedback, extension focus +
  radiogroup, shadow sheet generated from tokens.
- Fix stages 4-6 merged (PRs #280-282): hover gating + D3, operability fixes,
  busy/quiet separation + declared danger-on-console pair (6.88:1 both schemes).
- Fix stages 7-8 merged (PRs #283-284): destructive-confirm differentiation,
  inline domain picker with focus return, CSS restyled back to DESIGN.md.

## Next

1. Commit the `.agent-kit` project settings and the `AGENTS.md` routing edit,
   currently uncommitted, once approved.
2. Clear the remaining audit leftover: opacity-dimmed text (R9) to declared
   ink pairs, if measured pairs support it.
3. Finish the coordinating parent task; `docs/PLAN.md` task 6 remains open.
4. Have a person accept the built website and extension.

## Blockers

- **Provider authorization.** Written permission is still required before any new
  provider is integrated (DropMail, Mail.tm, Guerrilla terms). No new provider
  is advertised as SUPPORTED.
- **Final visual and functional acceptance.** No test reads a rendered pixel.

## Open decisions

- Whether the remaining historical documents should be trimmed; not in this slice.

## Related threads

- PR #275 skills swap, PR #276 UI audit, PRs #277-284 fix stages 1-8.
