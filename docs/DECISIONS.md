# Decisions

Kinds (GLOBAL §9): **Locked by user** (never change; if you think it is wrong, say so and wait) · **Decided on delegation** (working answer; propose changes with a reason, never silently) · **Open** (no answer yet; give options, cost and a recommendation).

## 2026-11-30 Short instruction file

Kind: Locked by user
Context: The project instructions had grown past five thousand lines and carried a per-milestone ledger that no gate checked. The brief required a file of at most 200 lines, at most twelve rules, and no milestone history.
Decision: Replace the file wholesale with a template-shaped `AGENTS.md`: one-line purpose, model override, stack, commands, layout, twelve rules and a short `Never` list. Historical narrative is not carried forward.
Consequences: Durable engineering rules survive; the record of what each past change measured lives in the change archives and in `docs/PROVIDERS.md`, not in the instruction file.
What would change it: A user decision to restore a detailed ledger or to add a rule beyond twelve; that requires retiring one first.

## 2026-11-30 Model routing

Kind: Locked by user
Context: The brief specified one model for every role, including the auditor, with explicit delegation assignments.
Decision: All roles use provider `opencode`, model `opencode/hy4-flash-free`, variant `high`; every delegated or child task passes those values explicitly and does not inherit global routing.
Consequences: The kit's global `MODELS.md`, `PREFS.md` and `routing.json` are untouched; already-running threads may keep old habits until told.
What would change it: A user request for different routing for this project.
Superseded 2026-12-06: the user asked for different routing; see the Tinsel Alpha entry below.

## 2026-11-30 Provider terms are not an authority

Kind: Locked by user
Context: No Mail.tm terms document was located at any route tried (`https://mail.tm/terms` returned 404 on 2026-10-02 and again on 2026-10-16); Guerrilla Mail's Terms of Service at `https://www.guerrillamail.com/tos` were read on 2026-10-16 and carry no attribution clause.
Decision: The no-proxy rule is a product policy, independent of what any provider's terms permit, and the project does not rely on them for an architectural decision. A 404 on a guessed path is evidence only about that path.
Consequences: No provider decision cites terms, and an unmeasured obligation is never written as a measured absence.
What would change it: A located terms document with an explicit clause, recorded with its URL and date in `docs/PROVIDERS.md`.

## 2026-12-06 Model routing changed to Tinsel Alpha

Kind: Locked by user
Context: The user ran setup and asked for Tinsel Alpha for all roles, globally and in this project.
Decision: Every role — advisor, lead, implementation, bulk, researcher, auditor, verifier, designer and image — uses provider `opencode`, model `opencode/tinsel-alpha-free`, variant `max`, passed explicitly on every delegated or child task. The kit's global `local/MODELS.md` and `local/routing.json` were rewritten to the same routing (one account, preset A, no pool and no fallback row) and the installer re-run; both kit validators pass.
Consequences: The project override and the global routing now agree. Already-running threads keep old habits until told. This supersedes the 2026-11-30 Model routing entry above.
What would change it: Another user request for different routing, via setup.

## 2026-12-06 Interface skills from emilkowalski/skills

Kind: Locked by user
Context: The user asked to remove `design-taste-frontend`, `industrial-brutalist-ui`, `minimalist-ui` and `full-output-enforcement`, then install every skill shown in the "Building the interface" screenshot from `emilkowalski/skills` with the skills CLI.
Decision: The four taste skills were removed from the project's `.agents/skills` with `npx skills remove`, and exactly six skills were installed at project scope: `emil-design-eng` (Design Engineering), `animate`, `choreograph`, `apple-design`, `gestures` and `mobile-native`. The other fifteen skills in that repository were not installed.
Consequences: The taste-skill set is no longer available in this project; `emil-design-eng` is the main design-engineering skill. At install time the CLI reported Snyk medium-risk warnings for `animate` and `emil-design-eng` and low risk for the rest.
What would change it: A user request to add other skills from that repository or restore a removed one.

## 2026-12-06 Routing is project-level in .agent-kit

Kind: Locked by user
Context: The previous entry's global rewrite was the wrong scope: it edited the main kit repo's `local/` files and re-ran the installer, changing global routing for every project. The user restored the main kit and asked for setup again at project level only, with no mistakes this time.
Decision: SpectreMail routing lives in this repo: `AGENTS.md` is the authoritative override and `.agent-kit/local/MODELS.md` plus `.agent-kit/local/routing.json` mirror it — every layer (advisor, lead, implementation, bulk, researcher, auditor, verifier, designer and image) on `opencode/tinsel-alpha-free`, variant `max`, passed explicitly on delegation. The main kit at `~/Desktop/Agent-kit` is read-only for this setup: no edits to its `local/` files, no installer run for project routing.
Consequences: The earlier global-routing sentence in the Tinsel Alpha entry above is superseded by this entry; other projects keep their own global routing. Already-running threads keep old habits until told.
What would change it: A user request to move routing back to global, via setup.

## 2026-12-06 UI audit direction

Kind: Decided on delegation (lead, advisor consulted)
Context: A three-leg audit against the installed Emil Kowalski design-engineering criteria found no press feedback anywhere, ungated hover everywhere, and a drifted literal accent in the in-page shadow sheet; the shipped stylesheet also contradicts DESIGN.md on radii, mono labels, breakpoint behaviour, row marking and hero border. The advisor ruled on nine open decisions (D1-D9 in `docs/UI-AUDIT.md`).
Decision: Project form governs over Emil defaults where they conflict. Press feedback is the declared `translateY(1px)`, keyboard-suppressed; hover is gate-kept and empties to sunken on both clients; the shadow sheet is generated from `tokens.ts`; the domain picker becomes inline expansion; instant exits and simultaneous entrances stay declared; shipped CSS is restyled back to DESIGN.md as its own staged change; in-flight controls use busy treatment; focus handling and radiogroup arrows are baseline, not polish; the destructive confirm is differentiated by lifting the no-fifth-hook constraint.
Consequences: Fix order is press feedback, then focus/radiogroup, then shadow generation, then hover/names/chooser fixes, then the two larger visual changes (picker restructure, restyle-back). Declared tokens govern every value; no literal durations, easings or colours are introduced by audit fixes.
What would change it: A user decision to overtune DESIGN.md toward the shipped reference geometry, or advisor/lead review of the staged fixes showing a ruling does not hold.

## 2026-12-06 Parent coordination closed

Kind: Decided on delegation (lead, advisor consulted throughout)
Context: The consolidation plan's task 6 (coordinate with the other agents' files and finish the parent task) stayed open while the lead ran the audit programme. That programme is now merged end to end: audit PR #276, fix stages 1-8 plus R9 in PRs #277-285, and the project-level routing settings in PR #286.
Decision: Close task 6. The lead reconciled STATE, DECISIONS, PLAN and ROADMAP against the merged record (one stale Next line, now corrected; no contradictions between STATE and DECISIONS). Direction going forward is headline-only in STATE: the audit direction above is executed; remaining work is gated on humans, not on further autonomous implementation.
Consequences: STATE Next lists only human gates - final visual acceptance of the built surfaces, and provider authorization replies. No new provider is integrated or advertised until written permission exists; no visual claim is made from tests.
What would change it: A user direction to open a new programme, or a provider reply arriving that reopens integration work.
