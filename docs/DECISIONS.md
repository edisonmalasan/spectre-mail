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

## 2026-11-30 Provider terms are not an authority

Kind: Locked by user
Context: No Mail.tm terms document was located at any route tried (`https://mail.tm/terms` returned 404 on 2026-10-02 and again on 2026-10-16); Guerrilla Mail's Terms of Service at `https://www.guerrillamail.com/tos` were read on 2026-10-16 and carry no attribution clause.
Decision: The no-proxy rule is a product policy, independent of what any provider's terms permit, and the project does not rely on them for an architectural decision. A 404 on a guessed path is evidence only about that path.
Consequences: No provider decision cites terms, and an unmeasured obligation is never written as a measured absence.
What would change it: A located terms document with an explicit clause, recorded with its URL and date in `docs/PROVIDERS.md`.
