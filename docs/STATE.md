# State

Updated: 2026-12-06 · Branch: main · Last commit: `244ed02` Merge pull request #275 from edisonmalasan/chore/interface-skills-and-routing

## Now

Agent-kit workflow: instructions in `AGENTS.md`, behaviour in `docs/SPEC.md`,
provider measurements in `docs/PROVIDERS.md`, privacy facts in `docs/PRIVACY.md`,
design decisions in `DESIGN.md` and `docs/DESIGN_SYSTEM.md`, milestone outcomes
in `docs/HISTORY.md`. Project model routing lives in `.agent-kit/local/` (see
Done); the main kit's global routing is unchanged by this project.

## Done this session

- Merged PR #275: removed the four taste skills and the stale `.agents` marker
  file, installed the six `emilkowalski/skills` interface skills at project
  scope (`emil-design-eng`, `animate`, `choreograph`, `apple-design`,
  `gestures`, `mobile-native`), and saved state. CI green on all three jobs.
- Set Tinsel Alpha for every layer at project level only: `.agent-kit/local/MODELS.md`
  and `.agent-kit/local/routing.json` route advisor, lead, implementation, bulk,
  researcher, auditor, verifier, designer and image to
  `opencode/tinsel-alpha-free`, variant `max`; `AGENTS.md` is the authoritative
  override pointing at them. Validated against the kit schema by explicit path.
- An earlier same-day setup had edited the main kit's global routing instead;
  the user restored the main kit. Verified read-only: no Tinsel in the main
  kit's local files, and this setup made no edits there.
- Audited the UI on Emil Kowalski criteria across website, popup/panel and the
  in-page control (`docs/UI-AUDIT.md`); advisor ruled on nine decisions, fix
  order and direction recorded there and in `docs/DECISIONS.md`.
- Fix stage 1 (audit D1) merged in PR #277: guarded `:active` one-pixel press
  on website, extension and in-page shadow controls, keyboard-suppressed, no
  transitions added; architecture assertions plus held-press browser cases on
  all three surfaces, falsified per surface with byte-identical restore.
- Fix stage 2 (audit D8) merged in PR #278: extension focus never drops to the
  body on unmount/open/close/removal, and the held-mailbox radiogroup has
  roving tabindex with arrow/Home/End focus movement (selection stays on
  Enter/Space/click, since a check fires a provider restore request).
- Fix stage 3 (audit D2) merged in PR #279: the in-page shadow sheet is
  generated from `tokens.ts` (media-query scheme for the accent only), the
  drifted literal accent is gone, and the focus ring gained a neutral outer
  band; a drift guard pins every sheet colour to a declared token or an
  explicit uncovered allowlist.
- Fix stage 4 (audit D3) merged in PR #280: every hover rule on all surfaces
  sits inside the hover/pointer gate with `:not(:disabled)`, and web primary
  and quiet controls use the declared empty-on-hover form. Lead rulings: the
  toolbar/picker accent tint and the shadow hover grey stay (no declared
  equivalent paint there yet; revisited at the D6 restyle).
- Fix stage 5 (operability) merged in PR #281: extension rows/links carry
  distinguishing accessible names, the checked chooser entry no longer shares
  the hover fill, chooser and sender addresses break after `@`, the dead
  domain-list rule is gone, domain rows disable while creating, and code/link
  lists are styled with declared tokens.
- Fix stage 6 (audit D7 + danger pair) merged in PR #282: busy and quiet
  disabled are separated by `aria-busy` on every surface, failure-region
  headings use declared type steps, and failure copy on the console band uses
  the new declared `ink-danger-on-console` pair (6.88:1 both schemes; the old
  ink measured 2.16:1 in light).
- Fix stage 7 (audit D9) merged in PR #283: the panel removal confirm carries
  the registered danger pair and sits after Keep with token separation; the
  no-fifth-hook constraint is lifted for that one control. Website Delete is
  single-step by documented design and was left as-is.
- Fix stage 8 (audit D4 + D6) merged in PR #284: the website domain picker is
  inline expansion with focus-in and focus-return to the toggle, options meet
  the token touch target, and shipped CSS is restyled back to DESIGN.md
  (radii, mono-means-data, one-breakpoint behaviour, 2px row edge, hero
  border). Audit stages 1-8 are complete; opacity-dimmed text (R9) remains.

## Next

1. Commit the `.agent-kit` project settings and the `AGENTS.md` routing edit,
   which are currently uncommitted, once approved.
2. Clear the remaining audit leftover: opacity-dimmed text (R9) to declared
   ink pairs, if measured pairs support it.
3. Finish the coordinating parent task; `docs/PLAN.md` task 6 remains open.
4. Have a person accept the built website and extension.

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

- PR #275 merged the interface-skills swap; PR #274 merged the retired-tooling removal.
