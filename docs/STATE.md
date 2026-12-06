# State

Updated: 2026-12-06 · Branch: main · Last commit: `be7d4e0` docs: close parent coordination and refresh state

## Now

Agent-kit workflow: instructions in `AGENTS.md`, behaviour in `docs/SPEC.md`,
provider measurements in `docs/PROVIDERS.md`, privacy facts in `docs/PRIVACY.md`,
design decisions in `DESIGN.md` and `docs/DESIGN_SYSTEM.md`, milestone outcomes
in `docs/HISTORY.md`. Project routing lives in `.agent-kit/local/` (see Done).
The lead orchestration parent task is closed: audit stages 1-8 plus R9 are
merged, and only the human gates under Blockers remain open.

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
- Audit leftover R9 merged (PR #285): opacity-dimmed console text now uses the
  declared `ink-secondary-on-console` pair (7.28:1 both schemes, advisor
  ruling B), preserving supporting-text hierarchy inside the pair regimen.
- Final verification on current main (2026-12-07): web tier 75 and extension
  tier 117 passed; unit suite 1561/1561 on rerun (local verify exit 1 both
  runs on the known worker timeout flake, disclosed in the close-out report).
- Project routing settings committed (PR #286) and parent coordination closed:
  `docs/PLAN.md` task 6 ticked by the lead after reconciling STATE, DECISIONS
  and PLAN against the merged record (no contradictions found).

## Next

1. Have a person accept the built website and extension (visual acceptance).
2. Provider authorization replies arrive; sending the drafted inquiries and
   answering them is human work, prepared in the provider research records.

## Blockers

- **Provider authorization.** Written permission is still required before any new
  provider is integrated (DropMail, Mail.tm, Guerrilla terms). No new provider
  is advertised as SUPPORTED.
- **Final visual and functional acceptance.** No test reads a rendered pixel.

## Open decisions

- Whether the remaining historical documents should be trimmed; not in this slice.

## Related threads

- PR #275 skills swap, PR #276 UI audit, PRs #277-285 fix stages 1-8 + R9.
