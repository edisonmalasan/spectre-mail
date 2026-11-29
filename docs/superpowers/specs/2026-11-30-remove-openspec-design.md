# Remove OpenSpec, switch to Agent-kit — design

Date: 2026-11-30. Chosen approach: **C (clean slate), hardened**.

## Intent and why

The project has been run for ~25 milestones through an OpenSpec lifecycle
(Explore → Propose → Apply → Verify → Sync → Archive). The user wants to stop
using that workflow and use Agent-kit (`feature`, `docs/SPEC.md`, `PLAN.md`,
`STATE.md`, `DECISIONS.md`, `LESSONS.md`, boot/save) instead. The repository
should contain no OpenSpec tooling, specs, or workflow instructions, and
`AGENTS.md` should be short enough to read.

## Goals

- Delete `openspec/` (299 files: `config.yaml`, 18 promoted specs, 280 archived
  change artifacts) and the six generated `.agents/skills/openspec-*` skills.
- Rewrite `AGENTS.md` from 6,746 lines to a short durable rules file (~150–200
  lines) that follows Agent-kit's max-12-rules rule and points at the Agent-kit
  state files.
- Seed `docs/SPEC.md` from the current product behaviour so Agent-kit's `feature`
  skill has a baseline; scaffold `docs/STATE.md`, `PLAN.md`, `DECISIONS.md`,
  `LESSONS.md` from the kit templates; keep `docs/ROADMAP.md` plus a short
  `docs/HISTORY.md`.
- Remove every OpenSpec path, citation and workflow claim from tracked files.
- Repair the architecture gates that currently read OpenSpec paths, and add one
  guard that keeps `openspec` out of tracked files going forward.
- Run the full gates: `pnpm verify`, `pnpm test:browser`, `openspec`-free checks.

## Non-goals

- No product behaviour change, no dependency changes, no CI behaviour change.
- The globally installed OpenSpec CLI (outside the repo) is left alone; this is
  a repository change only.
- Not a rewrite of the measured provider research in `docs/PROVIDERS.md`.

## Constraints found by reading the tree

- `tests/architecture/provider-terms.test.ts` requires `AGENTS.md` to contain
  the phrases "independent of what any provider's terms permit" and "do not
  rely on them for an architectural decision", and at least one provider-terms
  citation. The short `AGENTS.md` must keep them.
- `tests/architecture/privacy-disclosure.test.ts` requires `docs/ROADMAP.md` to
  carry §29's refusal sentence, and requires the "does not collect" rows in
  `docs/PRIVACY.md` to point at a heading in another document. Those rows must
  be repointed to headings in the new `docs/SPEC.md`.
- `tests/architecture/security-audit.test.ts` resolves `docs/SECURITY.md`
  citations of the form `openspec/specs/<cap>/spec.md:line` and also reads a
  `docs/ROADMAP.md` review heading. The citation-dependent cases are retired
  with the workflow; the other cases and the roadmap heading stay.
- `tests/architecture/accent-inventory.test.ts`, `design-record.test.ts`,
  `branding-audit.test.ts`, `release-record.test.ts`, `beta-diagnostics.test.ts`
  read `docs/DESIGN_SYSTEM.md`, `DESIGN.md`, `docs/BRANDING.md`,
  `docs/RELEASE.md` and `docs/PRIVACY.md`. Those documents keep their measured
  content; only OpenSpec references are removed.
- `eslint.config.js` ignores `openspec/changes/archive/**`;
  `apps/web/vite.config.ts` and `.github/workflows/ci.yml` mention OpenSpec
  paths in comments. All three need comment/config cleanup only.
- No `package.json` script or CI job invokes the `openspec` CLI.

## Approaches considered

- **A, workflow only** — keep the folder and citations, rewrite instructions.
  Rejected: leaves the thing the user asked removed.
- **B, full removal but move the record** — migrate 18 specs and 280 archived
  files into `docs/`. Rejected by the user as too heavy for a clean slate.
- **C, clean slate** — delete everything OpenSpec, seed a fresh `docs/SPEC.md`,
  keep a short `docs/HISTORY.md`. Chosen, at hardened size.

## Design decisions

1. **Deletion is intentional and recoverable only from Git history.** All 299
   files under `openspec/` and the six skills are deleted, not moved. Git
   retains the old tree; `docs/HISTORY.md` keeps a compact milestone-and-PR
   summary so the record is not entirely lost.
2. **`docs/SPEC.md` is the new behavioural baseline.** It contains Part A
   (plain-language current behaviour, Given/When/Then criteria) and Part B
   (technical notes), written from the current specs and code, not a copy of
   18 spec files. Future Agent-kit features append to it.
3. **Citation guards tied to OpenSpec are retired, other guards stay.**
   `security-audit.test.ts` keeps its table, area, instrument and credential
   cases; the citation-resolution cases and reader are removed. `docs/SECURITY.md`
   keeps its nine-area table and instruments but drops `openspec/...` links.
4. **One new guard, not a framework.** A single small architecture test scans
   tracked text files and fails if an `openspec` path or `openspec-*` skill name
   reappears. It self-tests by planting a reference into the disposable corpus,
   which `globalSetup` already isolates from the shipped tree.
5. **Short `AGENTS.md`.** Durable rules only: workflow pointer, provider and
   privacy constraints (including the two required disclaimer phrases),
   protected paths, verified gates, design authority, delegation routing. All
   milestone history moves to `docs/HISTORY.md` or is deleted.
6. **Docs keep their measurements.** `PROVIDERS.md` measurements, the design
   system tables, branding review, privacy claims and roadmap refusal sentence
   survive; only workflow language and dead citations are removed.
7. **Verification is measured.** Falsify the new guard, re-run `pnpm verify`
   and `pnpm test:browser`, and report exact counts and exit codes. Remaining
   limits (e.g. no rendered-pixel checks) stay stated.

## Left to the builder

- Exact new text of `AGENTS.md`, `docs/SPEC.md`, `docs/HISTORY.md` and the
  Agent-kit state files; done during apply, checked with `pnpm verify`.
- Which `docs/SECURITY.md` rows lose their citation column; preserve every
  non-citation fact.
- Exact test-case removals in `security-audit.test.ts`; keep the file's declared
  case count honest (`tests/architecture/security-audit.test.ts` is read by its
  own suite and by other counters).
- Branch/PR mechanics follow the existing repository rules: a feature branch
  pushed before edits, conventional commits, merge commit into `main`.
