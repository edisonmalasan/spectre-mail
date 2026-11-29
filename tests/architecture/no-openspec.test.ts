/**
 * The guard that keeps the OpenSpec workflow out of the repository.
 *
 * The project moved to Agent-kit. `openspec/`, the generated `openspec-*` skills
 * and every tracked citation of a promoted specification were deleted. **A guard
 * whose absence is only prose is a guard nobody can rely on**, so this file walks
 * the disposable corpus the architecture suites already read and fails if the
 * standalone token reappears in a shipped file.
 *
 * The token is a **word**, not a substring: `openSpectreDatabase` is a legitimate
 * identifier and must not fail the guard. Three paths are exempt, and only three:
 * this file's own source (which has to name the token to look for it), the
 * design/plan record under `docs/superpowers/` that records the removal itself,
 * and the git-ignored `.superpowers/` SDD scratch directory (which is not a
 * shipped file and holds the briefs and reports that necessarily name the token).
 *
 * The reader is self-tested by planting a reference into the corpus, so a scan
 * that matched nothing cannot satisfy the repository case.
 */

import { readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { expect, test } from "vitest";

import { CORPUS, SKIP_DIRECTORIES, corpusPathOf } from "./scan-corpus";

/** The standalone token, deliberately case-insensitive and deliberately word-bounded. */
const OPEN_SPEC_TOKEN = /\bopenspec\b/i;

/** Exemptions are literal prefixes, not guesses at intent. */
const EXEMPT_PREFIXES = ["docs/superpowers/", ".superpowers/"] as const;

/** This file's own path inside any corpus, derived from the path the runtime gave us. */
const OWN_RELATIVE_PATH = relative(CORPUS, corpusPathOf(__filename)).split(sep).join("/");

/** A path relative to a scan root, with POSIX separators so a plant is named the same way. */
function relativeTo(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

/**
 * Relative paths of files under `root` that carry the standalone OpenSpec token.
 *
 * Reads every file as UTF-8 and lets an unreadable file throw: **a reader that
 * silently skipped a file would report the absence of a reference it never
 * looked for**, which is the vacuous direction this guard exists to prevent.
 * A scan that read nothing throws rather than reporting an empty result.
 */
export function findOpenSpecReferences(root: string): string[] {
  const found: string[] = [];
  let readCount = 0;

  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;

      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(absolute);
        continue;
      }
      if (!entry.isFile()) continue;

      const path = relativeTo(root, absolute);
      if (path === OWN_RELATIVE_PATH) continue;
      if (EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix))) continue;

      const text = readFileSync(absolute, "utf8");
      readCount += 1;
      if (OPEN_SPEC_TOKEN.test(text)) found.push(path);
    }
  };

  walk(root);

  if (readCount === 0) {
    throw new Error(`findOpenSpecReferences read no files under ${root}`);
  }

  return found.sort();
}

// The corpus holds ~770 files on a freshly copied temp tree; two full reads cost
// well over Vitest's 5 s default on Windows, so the budget is stated rather than
// letting a scan that finished read as a test that hung.
const SCAN_TIMEOUT_MS = 30_000;

test(
  "no tracked file carries an OpenSpec reference",
  () => {
    expect(findOpenSpecReferences(CORPUS), "files in the corpus that still name OpenSpec").toEqual(
      [],
    );
  },
  SCAN_TIMEOUT_MS,
);

test(
  "a planted reference is named by the reader",
  () => {
    const planted = join(CORPUS, "tests", "architecture", "__openspec-probe.ts");
    try {
      writeFileSync(planted, "const note = 'openspec/specs/thing.md';\n", "utf8");
      expect(
        findOpenSpecReferences(CORPUS),
        "the planted reference was not named by the reader the case above uses",
      ).toContain("tests/architecture/__openspec-probe.ts");
    } finally {
      rmSync(planted, { force: true });
    }
  },
  SCAN_TIMEOUT_MS,
);

test("AGENTS.md stays short and keeps the two disclaimers", () => {
  const lines = readFileSync(join(CORPUS, "AGENTS.md"), "utf8").split(/\r?\n/);

  expect(lines.length, "AGENTS.md must stay short enough to read").toBeLessThanOrEqual(200);
  expect(lines.join("\n")).toContain("independent of what any provider's terms permit");
  expect(lines.join("\n")).toContain("do not rely on them for an architectural decision");
});
