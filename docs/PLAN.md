# Plan: consolidate project instructions

Spec: SPEC.md (whole document) · Updated: 2026-11-30

Each task: what, files, verify step, owner (lead | worker layer).

- [x] 1. Replace the long project instructions with a short rule set of at most twelve rules, including the model override and the provider-terms policy · files: `AGENTS.md` · verify: line count and exact phrases · owner: lead
- [x] 2. Scaffold current state from the template · files: `docs/STATE.md` · verify: read back · owner: lead
- [x] 3. Write the short capability overview with the six privacy-support headings and Given/When/Then criteria · files: `docs/SPEC.md` · verify: heading check · owner: lead
- [x] 4. Scaffold decisions and lessons from the templates · files: `docs/DECISIONS.md`, `docs/LESSONS.md` · verify: read back · owner: lead
- [x] 5. Confirm no owned file refers to the retired requirements tooling · files: all six · verify: case-insensitive text search · owner: lead
- [ ] 6. Coordinate with the other agents' files and finish the parent task · files: none owned here · verify: parent session · owner: lead

Scope note: this plan covers only the six files owned by the instructions agent.
Other agents in the parallel run own the code, tests, workflow and other documents.
