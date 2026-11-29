# Remove OpenSpec, switch to Agent-kit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove OpenSpec from the repository and replace the project workflow with Agent-kit, with a short `AGENTS.md` and a fresh `docs/SPEC.md` baseline.

**Architecture:** Delete `openspec/` and its generated skills, rewrite `AGENTS.md` and the docs that cite OpenSpec paths, scaffold Agent-kit's state files, retire the citation guards tied to deleted specs, and add one small architecture test that keeps `openspec` out. Product code is untouched.

**Tech Stack:** TypeScript 5.9.3, Vitest 3.2.7, Playwright 1.63.0, pnpm 12.6.0, Agent-kit skills and templates.

**Spec:** `docs/superpowers/specs/2026-11-30-remove-openspec-design.md`

## Global Constraints

- Delete all 299 files under `openspec/` (config, 18 specs, 280 archived artifacts) and all six `.agents/skills/openspec-*` directories. No product-code or dependency changes.
- `AGENTS.md` must be <= 200 lines and follow Agent-kit's max-12-rules rule. It must retain the exact phrases "independent of what any provider's terms permit" and "do not rely on them for an architectural decision", plus at least one provider-terms citation (`tests/architecture/provider-terms.test.ts:242,768-773`).
- `docs/ROADMAP.md` must keep §29's refusal sentence and the review heading `security-audit.test.ts` reads.
- `docs/SECURITY.md` keeps its nine-area table, verdicts and instruments; only `openspec/...` citations are dropped.
- `docs/PRIVACY.md` "does not collect" rows must point at headings in a document other than `docs/PRIVACY.md`; new targets are headings in `docs/SPEC.md`.
- No tracked text file outside `docs/superpowers/` (the design/plan record) and the guard's own test file may contain an OpenSpec reference after Task 7. A reference is the case-insensitive **standalone token** `openspec` — as a path (`openspec/`) or a skill name (`openspec-*`) — never a substring of an identifier such as `openSpectreDatabase`. This includes `README.md`, `PRODUCT.md`, `apps/extension/README.md`, and comments in source and test files.
- Ruling (builder check): `docs/ROADMAP.md` stays as the forward-looking milestone ledger with its open blockers (provider authorization, human visual acceptance); completed milestone detail moves to the short `docs/HISTORY.md`. `docs/GOAL.md` keeps the owner's goals and loses only workflow language; `docs/ORCHESTRATION.md` is rewritten for Agent-kit, not deleted.
- Ruling (builder check): `docs/SPEC.md` needs the six headings the privacy rows cite plus a short capability overview in Part A/B; it is not a transcription of ~209 promoted requirements.
- The pending user-requested model-routing override at the top of `AGENTS.md` is committed before Task 4 and carried into the short file; it is never discarded as part of the ledger rewrite.
- Run all gates on a frozen tree: finish every write before the final `pnpm verify` / `pnpm test:browser` block. The `globalSetup` fingerprint guard fails if the tree changes mid-run.
- Every delegated task must pass explicit assignments: provider `opencode` / `providerInstanceId: "opencode"`, model `opencode/hy4-flash-free`, option `variant: "high"`.
- Ask the user before merging to `main`; open a PR and stop at the gate. Use a merge commit, never squash or rebase.

## Review Focus

- **Short `AGENTS.md` dropping the provider-terms disclaimer phrases** — `provider-terms.test.ts` goes red. Task 4 adds a run of that suite as the task's proof.
- **`docs/PRIVACY.md` rows pointing at deleted spec headings** — `privacy-disclosure.test.ts` fails on unresolved supports. Task 5 adds that suite run and repoints every row to `docs/SPEC.md` headings.
- **`security-audit.test.ts` losing cases without updating its declared count** — the suite's own count assertion and other counters drift. Task 6 runs the suite and reconciles the declared number with the actual case count.
- **`docs/ROADMAP.md` headings/§29 sentence removed during prose cleanup** — two architecture suites fail. Task 5 verifies both suites by name.
- **Guard that cannot fire** — a scan matching nothing would pass forever. Task 2 falsifies it by planting a reference into the disposable corpus and requiring the planted file to be named.

---

### Task 1: Branch and measured baseline

**Files:**

- Modify: none (repository state only)
- Test: none

**Interfaces:**

- Consumes: none
- Produces: a pushed remote branch; baseline numbers recorded in the PR description.

- [ ] **Step 1: Verify the tree is clean and start from updated `main`**

Run: `git status --short`, then `git switch main`, `git pull --ff-only origin main`, `git status --short`.
Expected: no output on both status checks.

- [ ] **Step 2: Create and immediately push the branch**

Run: `git switch -c chore/remove-openspec`, then `git push -u origin chore/remove-openspec`.
Expected: upstream tracking set; branch visible on `origin`.

- [ ] **Step 3: Record the baseline**

Run: `(Get-ChildItem openspec -Recurse -File).Count`, `(Get-Content AGENTS.md).Count`, and `pnpm test -- --reporter=json` (save the JSON outside the repo).
Expected: 299 OpenSpec files, 6,746 AGENTS.md lines, and a recorded passing test total grouped by package.

- [ ] **Step 4: Commit nothing yet; report the baseline**

Expected: branch exists, tree still clean.

---

### Task 2: Add the no-OpenSpec guard and falsify it

**Files:**

- Create: `tests/architecture/no-openspec.test.ts`
- Modify: `tests/architecture/scan-corpus.ts` only if no shared corpus root export exists; do not duplicate roots.
- Test: `tests/architecture/no-openspec.test.ts`

**Interfaces:**

- Consumes: the disposable corpus and its roots from `tests/architecture/scan-corpus.ts`.
- Produces: `findOpenSpecReferences(root: string): string[]`, used by its own self-test and the repository guard case.

- [ ] **Step 1: Write the failing test**

Create the file with two cases. Case 1, "no tracked file carries an OpenSpec reference": call `findOpenSpecReferences(CORPUS)` and assert the result equals `[]`. Case 2, "a planted reference is named by the reader": write `<CORPUS>/tests/architecture/__openspec-probe.ts` containing the text `openspec/specs/thing.md`, call the reader, assert the result contains that path, and remove the file in a `finally`. Exempt only the guard's own source file and `docs/superpowers/**` from the scan; derive the exemption from the file's own path and a literal `docs/superpowers/` prefix.

- [ ] **Step 2: Run the test and verify the guard case fails while the plant case passes**

Run: `pnpm test tests/architecture/no-openspec.test.ts`.
Expected: the "no tracked file" case is red, naming real files; the plant case is green.

- [ ] **Step 3: Implement `findOpenSpecReferences(root: string): string[]`**

Walk only the exported corpus roots, read text files as UTF-8, skip the exempt paths, and return the relative paths of files matching `/\bopenspec\b/i`. This matches `openspec/...` and `openspec-*` but not `openSpectreDatabase`. Fail loudly on an unreadable file; do not report an empty result for a scan that read nothing.

- [ ] **Step 4: Run the test and verify both cases pass**

Run: `pnpm test tests/architecture/no-openspec.test.ts`.
Expected: 2 passed; the plant case still fires.

- [ ] **Step 5: Run the reverse falsification**

Temporarily disable the exemption for `docs/superpowers/**` in the disposable copy, rerun, and confirm the guard goes red; restore by rewriting the file byte-for-byte.
Expected: red naming a design/plan file, then green after restore.

- [ ] **Step 6: Commit**

```bash
git add tests/architecture/no-openspec.test.ts
git commit -m "test: guard against OpenSpec references returning"
```

---

### Task 3: Delete OpenSpec and clean structural references

**Files:**

- Delete: `openspec/**` (299 files), `.agents/skills/openspec-apply-change/`, `.agents/skills/openspec-archive-change/`, `.agents/skills/openspec-explore/`, `.agents/skills/openspec-propose/`, `.agents/skills/openspec-sync-specs/`, `.agents/skills/openspec-update-change/`
- Modify: `eslint.config.js`, `apps/web/vite.config.ts`, `.github/workflows/ci.yml` (comments and one ignore entry only)
- Test: `tests/architecture/no-openspec.test.ts`, `pnpm verify`

**Interfaces:**

- Consumes: the guard from Task 2.
- Produces: a repository with no OpenSpec directory or skills.

- [ ] **Step 1: Delete the directory and skills with tracked-file awareness**

Run: `git rm -r openspec .agents/skills/openspec-apply-change .agents/skills/openspec-archive-change .agents/skills/openspec-explore .agents/skills/openspec-propose .agents/skills/openspec-sync-specs .agents/skills/openspec-update-change`.
Expected: 299 files plus the six skill directories staged for deletion; no product source staged.

- [ ] **Step 2: Remove the three structural references**

In `eslint.config.js` delete the `"openspec/changes/archive/**"` ignore entry; in `apps/web/vite.config.ts` rewrite the comment naming an archived design to name the current design record; in `.github/workflows/ci.yml` rewrite the two comments that cite `openspec/specs/build-and-verification/spec.md` so they cite the new `docs/SPEC.md`. No behaviour or permission changes.

- [ ] **Step 3: Run the guard and record what it still reports**

Run: `pnpm test tests/architecture/no-openspec.test.ts`.
Expected: the guard case remains red because docs still carry references; remaining paths are recorded for Task 5.

- [ ] **Step 4: Commit**

```bash
git add -u eslint.config.js apps/web/vite.config.ts .github/workflows/ci.yml
git commit -m "chore: remove OpenSpec directory and skills"
```

---

### Task 4: Rewrite `AGENTS.md` and scaffold Agent-kit state files

**Files:**

- Modify: `AGENTS.md` (replace entire content)
- Create: `docs/STATE.md`, `docs/PLAN.md`, `docs/DECISIONS.md`, `docs/LESSONS.md`, `docs/SPEC.md`
- Test: `pnpm test tests/architecture/provider-terms.test.ts`, `pnpm test tests/architecture/no-openspec.test.ts`

**Interfaces:**

- Consumes: kit templates at `~/Desktop/Agent-kit/templates/project/`; the two disclaimers from Task 1's global constraints.
- Produces: `docs/SPEC.md` headings that Task 5's PRIVACY rows point to; a short `AGENTS.md` the provider-terms suite accepts.

- [ ] **Step 1: Write the failing shape check**

Add to Task 2's test file one case, "AGENTS.md stays short and keeps the two disclaimers": read `AGENTS.md`, assert its line count is <= 200, and assert it contains both exact phrases from the global constraints.

- [ ] **Step 2: Run it and verify it fails**

Run: `pnpm test tests/architecture/no-openspec.test.ts`.
Expected: red on the 6,746-line `AGENTS.md`.

- [ ] **Step 3: Replace `AGENTS.md` with a short durable rules file**

Write <= 200 lines: project purpose; Agent-kit workflow (`boot`/`save`, `feature`, `docs/SPEC.md`, `PLAN.md`, `STATE.md`, `DECISIONS.md`, `LESSONS.md`); provider constraints including both exact disclaimer phrases and one terms citation; protected paths; verified gates; design authority (`PRODUCT.md`, `DESIGN.md`); and the explicit delegation routing from the project's model override. No milestone ledger.

- [ ] **Step 4: Scaffold the five Agent-kit docs**

Create `docs/STATE.md`, `docs/PLAN.md`, `docs/DECISIONS.md`, `docs/LESSONS.md` from the kit templates, and `docs/SPEC.md` with Part A (plain-language current behaviour and Given/When/Then acceptance criteria) plus Part B (technical notes), seeded from the product's current behaviour. Include headings named by the "does not collect" claims: one each for proxying, accounts, third-party assets, page data, message bodies, and persisted state.

- [ ] **Step 5: Run both suites**

Run: `pnpm test tests/architecture/no-openspec.test.ts` and `pnpm test tests/architecture/provider-terms.test.ts`.
Expected: both green; provider-terms finds its citations in `AGENTS.md`.

- [ ] **Step 6: Commit**

```bash
git add AGENTS.md docs/STATE.md docs/PLAN.md docs/DECISIONS.md docs/LESSONS.md docs/SPEC.md tests/architecture/no-openspec.test.ts
git commit -m "docs: switch project instructions to Agent-kit workflow"
```

---

### Task 5: Rewrite docs and preserve the guarded headings

**Files:**

- Modify: every tracked text file outside `docs/superpowers/` that matches `/\bopenspec\b/i`, including `README.md`, `PRODUCT.md`, `apps/extension/README.md`, `docs/ARCHITECTURE.md`, `docs/ORCHESTRATION.md`, `docs/GOAL.md`, `docs/GOAL-REPORT.md`, `docs/GOAL-REPORT-M25.md`, `docs/DESIGN_SYSTEM.md`, `docs/PROVIDERS.md`, `docs/BRANDING.md`, `docs/PRIVACY.md`, `docs/SECURITY.md`, `docs/ROADMAP.md`, `docs/provider-research/**`, `docs/ux-reference/objective-mismatch-fixes.md`, and comments in source/test files.
- Create: `docs/HISTORY.md`
- Test: `tests/architecture/no-openspec.test.ts`, `privacy-disclosure.test.ts`, `security-audit.test.ts`, `branding-audit.test.ts`, `accent-inventory.test.ts`

**Interfaces:**

- Consumes: `docs/SPEC.md` headings from Task 4.
- Produces: docs with no OpenSpec references outside the design/plan record, and a short history summary.

- [ ] **Step 1: Rewrite prose, keeping measurements**

In every listed file, remove OpenSpec lifecycle language and dead `openspec/...` links; replace them with references to `docs/SPEC.md`, `docs/PLAN.md` or `docs/HISTORY.md` where a pointer is still needed. Preserve every measured figure, provider quote, table row and verdict; do not restyle or reformat unrelated paragraphs.

- [ ] **Step 2: Repoint the privacy supports**

In `docs/PRIVACY.md`, change each "does not collect" support from `openspec/specs/<cap>/spec.md#requirement-...` to `docs/SPEC.md#<heading-slug>` using the headings created in Task 4. Keep the table's row order and wording.

- [ ] **Step 3: Drop SECURITY citations, keep the table**

In `docs/SECURITY.md`, remove the citation column/cell links to `openspec/...`; keep the requirement names as plain text. Leave the nine-area table, verdicts, instruments and prose otherwise intact.

- [ ] **Step 4: Preserve the roadmap's guarded content**

In `docs/ROADMAP.md`, keep §29's refusal sentence and the heading `security-audit.test.ts` reads; remove only OpenSpec lifecycle status language. Create `docs/HISTORY.md` with a compact milestone-and-PR summary (<= 120 lines) drawn from the old `AGENTS.md` ledger, not a copy of it.

- [ ] **Step 5: Run the five suites by name**

Run: `pnpm test tests/architecture/no-openspec.test.ts`, `pnpm test tests/architecture/privacy-disclosure.test.ts`, `pnpm test tests/architecture/security-audit.test.ts`, `pnpm test tests/architecture/branding-audit.test.ts`, `pnpm test tests/architecture/accent-inventory.test.ts`.
Expected: the no-OpenSpec suite green. `security-audit.test.ts` may be red on citation non-vacuity because this task removed its citations; that red is expected and is retired in Task 6, not repaired here. Any other red names a heading or support that must be restored before continuing.

- [ ] **Step 6: Commit**

```bash
git add docs
git commit -m "docs: remove OpenSpec citations and add Agent-kit baseline"
```

---

### Task 6: Retire the OpenSpec citation guards

**Files:**

- Modify: `tests/architecture/security-audit.test.ts`
- Test: `tests/architecture/security-audit.test.ts`

**Interfaces:**

- Consumes: the rewritten `docs/SECURITY.md` from Task 5.
- Produces: a green audit suite with an honest declared case count.

- [ ] **Step 1: Remove the citation-dependent material**

Delete the citation reader, `KNOWN_CITATION`, the `unresolvedCitation` helper and the cases "the citation reader reads a known-resolving citation, and reports one that resolves to nothing", "every citation the audit makes resolves, and each is reported by name when it does not", and "a planted unresolvable citation is reported by the reader the case above uses". Keep every other case, including the table, area, instrument, token-total and credential cases. Remove OpenSpec wording from the file's doc block and comments.

- [ ] **Step 2: Update the declared count**

Count `test(` calls in `tests/architecture/security-audit.test.ts` from source, set the suite's own declared assertion count to that number, and correct any other file that repeats it. Use the file's own count assertion as the check, not a figure carried from the old suite.
Expected: declared count equals actual count when counted from source.

- [ ] **Step 3: Run the suite and verify it is green**

Run: `pnpm test tests/architecture/security-audit.test.ts`.
Expected: all remaining cases pass; no red named after a deleted citation case.

- [ ] **Step 4: Commit**

```bash
git add tests/architecture/security-audit.test.ts
git commit -m "test: retire OpenSpec citation guards"
```

---

### Task 7: Verify on a frozen tree and open the PR

**Files:**

- Modify: none
- Test: all gates

**Interfaces:**

- Consumes: the complete tree after Tasks 1–6.
- Produces: recorded gate output and a PR; merge waits for user approval.

- [ ] **Step 1: Confirm the tree is frozen**

Run: `git status --short` and record timestamps of all files under `apps/`, `packages/`, `tests/`, `docs/` and root configs. Expected: no writes during the verification block.

- [ ] **Step 2: Run the unit and static gates**

Run: `pnpm verify`.
Expected: exit 0; paste the real output including typecheck, lint, format check, test count and build.

- [ ] **Step 3: Run the browser tier**

Run: `pnpm test:browser`.
Expected: exit 0; record website and extension case counts.

- [ ] **Step 4: Prove the guard still fires**

Repeat Task 2's plant in the disposable corpus and confirm the guard names the planted path; restore and rerun green. Expected: one red with the planted name, then green.

- [ ] **Step 5: Confirm no OpenSpec references remain**

Run: `pnpm test tests/architecture/no-openspec.test.ts` and a repository-wide case-insensitive search for `openspec`. Expected: zero matches outside `docs/superpowers/` and the guard's own source.

- [ ] **Step 6: Push and open the PR**

Run: `git push`, then `gh pr create --base main --head chore/remove-openspec --title "chore: remove OpenSpec and switch to Agent-kit" --fill`.
Expected: PR opened; report its URL, head SHA and check state. Stop here and ask the user before merging.
