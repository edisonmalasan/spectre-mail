/**
 * The destructive confirm, differentiated and separated from its cancel (UI audit D9(a)).
 *
 * ## What this file holds
 *
 * The side panel's removal confirm used to render as a plain `.control` immediately beside its
 * Keep cancel — identical paint, adjacent, confirm first — so neither colour nor position said
 * which press was irreversible. Ruling D9(a) in `docs/UI-AUDIT.md` lifts the removal region's
 * no-fifth-hook constraint for the confirm alone. This file asserts the three halves of that
 * ruling against shipped text, in the manner of `busy-disabled.test.ts` and
 * `press-feedback.test.ts`:
 *
 * - **Paint.** `.panel__removal-confirm` declares the already-registered danger pair —
 *   `--ink-danger` on `--surface-danger` at the body threshold in `packages/ui/src/pairs.ts`,
 *   measured there in both schemes — with the registered `--line-strong` boundary. No pair is
 *   registered by this change and no token is invented; the pair is looked up in `PAIRS` itself,
 *   so unregistering it or dropping it below its threshold fails here by name. The gated hover
 *   rule redeclares the same pair, because `.control:hover` emptying to `--surface-sunken` under
 *   a danger label would paint a pairing `pairs.ts` does not register.
 * - **Separation.** The confirm carries `margin-top: var(--space-4)` on top of the section's
 *   `--space-3` flex gap — a declared token, no literal — and Keep is rendered before the confirm
 *   in `Panel.tsx`, which for two enabled native buttons is tab order.
 * - **The lift is recorded.** `Panel.tsx`'s removal-region comment states the D9(a) lift and why;
 *   the old *"four hooks and no fifth … cannot be made prettier"* constraint text must not return
 *   beside the new hook, or the next reader inherits two contradictory rules for one region.
 *
 * Kept in the background by rules this file does not restate: the busy paint still outranks this
 * rest paint (`busy-disabled.test.ts`), the press translation still reaches the confirm through
 * `.control:active` (`press-feedback.test.ts` — no new pressable shape is declared), and the
 * hover gate and guard still hold (`hover-gating.test.ts`, whose extension set now names the
 * confirm's hover shape). The rendered DOM order, class and working-state behaviour are
 * `Panel.test.tsx`'s; the computed colours in Chromium are the side-panel browser tier's.
 *
 * ## What this file does not assert
 *
 * Any rendered pixel or computed style, and nothing about the website: its local-data region no
 * longer exists as a two-step pair (the toolbar's single-step Delete replaced it), so there is no
 * website confirm for this ruling to differentiate.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { BODY_TEXT, contrastRatio } from "../../packages/ui/src/contrast";
import { PAIRS } from "../../packages/ui/src/pairs";
import { SCHEMES } from "../../packages/ui/src/tokens";
import { stripComments } from "./comments";
import { CORPUS } from "./scan-corpus";

/** Read one shipped file from the corpus, failing loudly rather than reading an empty sheet. */
function read(path: string): string {
  try {
    return readFileSync(join(CORPUS, path), "utf8").replace(/\r\n/g, "\n");
  } catch {
    throw new Error(`${path} is absent from the corpus at ${join(CORPUS, path)}`);
  }
}

/** One rule the brace walk recovered: its at-rule chain, selector text, and own declarations. */
interface Rule {
  readonly atRules: readonly string[];
  readonly selector: string;
  readonly declarations: ReadonlyMap<string, string>;
}

/** Every rule in a comment-stripped stylesheet, found by walking braces — `press-feedback.test.ts`'s reader. */
function rulesOf(css: string): readonly Rule[] {
  const found: Rule[] = [];
  const stack: { readonly prelude: string; body: string }[] = [];
  let buffer = "";

  const declarationsOf = (body: string): Map<string, string> => {
    const declarations = new Map<string, string>();
    for (const chunk of body.split(";")) {
      const colon = chunk.indexOf(":");
      if (colon === -1) continue;
      const property = chunk.slice(0, colon).trim();
      const value = chunk.slice(colon + 1).trim();
      if (property !== "") declarations.set(property, value);
    }
    return declarations;
  };

  for (const character of css) {
    if (character === "{") {
      stack.push({ prelude: buffer.trim(), body: "" });
      buffer = "";
    } else if (character === "}") {
      const frame = stack.pop();
      if (frame !== undefined) {
        found.push({
          atRules: stack.map((entry) => entry.prelude).filter((entry) => entry.startsWith("@")),
          selector: frame.prelude,
          declarations: declarationsOf(frame.body + buffer),
        });
      }
      buffer = "";
    } else if (character === ";") {
      const top = stack[stack.length - 1];
      if (top !== undefined) top.body += `${buffer};`;
      buffer = "";
    } else {
      buffer += character;
    }
  }
  return found;
}

/** Split a selector list into its selectors, dropping the whitespace between them. */
function selectorsOf(rule: Rule): readonly string[] {
  return rule.selector
    .split(",")
    .map((selector) => selector.trim())
    .filter((selector) => selector !== "");
}

/** The rule carrying one exact selector, or an assertion failure naming the selector. */
function ruleOf(rules: readonly Rule[], surface: string, selector: string): Rule {
  const rule = rules.find((candidate) => selectorsOf(candidate).includes(selector));
  expect(rule, `${surface}: a rule carries ${selector}`).toBeDefined();
  return rule as Rule;
}

/** Count the non-overlapping occurrences of one exact string. */
function occurrencesOf(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

const EXTENSION_CSS = stripComments(
  read("apps/extension/src/styles.css"),
  "apps/extension/src/styles.css",
);
const PANEL_SOURCE = read("apps/extension/src/Panel.tsx");
const PANEL_STRIPPED = stripComments(PANEL_SOURCE, "apps/extension/src/Panel.tsx");

describe("the destructive confirm (D9(a))", () => {
  test("the reader separates the confirm's rest rule from its hover rule before either is trusted", () => {
    const fixture =
      ".probe { background: var(--surface-danger); }\n" +
      "@media (hover: hover) and (pointer: fine) {\n" +
      "  .probe:hover:not(:disabled) { background: var(--surface-sunken); }\n" +
      "}\n";
    const rules = rulesOf(fixture);

    expect(
      ruleOf(rules, "fixture", ".probe").declarations.get("background"),
      "fixture: the rest selector is read whole",
    ).toBe("var(--surface-danger)");

    const hover = ruleOf(rules, "fixture", ".probe:hover:not(:disabled)");
    expect(
      hover.declarations.get("background"),
      "fixture: the hover selector is read whole, guard included",
    ).toBe("var(--surface-sunken)");
    expect(
      hover.atRules.some((atRule) => atRule.includes("(hover: hover)")),
      "fixture: the hover rule's gate is recovered with it",
    ).toBe(true);
  });

  test("the confirm's paint is the danger pair pairs.ts already registers, at its threshold in both schemes", () => {
    // **The pair is looked up, not restated**: a paint that merely spelled the same two tokens
    // would pass a string check while the registration behind it had been dropped or lowered.
    const pair = PAIRS.find(
      (candidate) => candidate.ink === "ink-danger" && candidate.surface === "surface-danger",
    );
    expect(pair, "pairs.ts: ink-danger on surface-danger is a registered pair").toBeDefined();
    expect(
      (pair as (typeof PAIRS)[number]).threshold,
      "pairs.ts: the danger pair is held at the body-text threshold a button label is read at",
    ).toBe(BODY_TEXT);

    for (const scheme of ["light", "dark"] as const) {
      const ratio = contrastRatio(SCHEMES[scheme]["ink-danger"], SCHEMES[scheme]["surface-danger"]);
      expect(
        ratio,
        `pairs.ts: ink-danger on surface-danger meets its body threshold in the ${scheme} scheme (measured ${ratio.toFixed(2)}:1)`,
      ).toBeGreaterThanOrEqual(BODY_TEXT.ratio);
    }

    const boundary = PAIRS.find(
      (candidate) => candidate.ink === "line-strong" && candidate.surface === "surface-danger",
    );
    expect(
      boundary,
      "pairs.ts: line-strong on surface-danger is the registered non-text boundary for this fill",
    ).toBeDefined();

    const rules = rulesOf(EXTENSION_CSS);
    const rest = ruleOf(rules, "extension", ".panel__removal-confirm");
    expect(
      rest.declarations.get("background"),
      "extension: the confirm fills with --surface-danger, the registered pair's surface",
    ).toBe("var(--surface-danger)");
    expect(
      rest.declarations.get("color"),
      "extension: the confirm's label is --ink-danger, the registered pair's ink",
    ).toBe("var(--ink-danger)");
    expect(
      rest.declarations.get("border-color"),
      "extension: the confirm's boundary is --line-strong against its danger fill",
    ).toBe("var(--line-strong)");
    expect(
      rest.declarations.get("margin-top"),
      "extension: the confirm is separated from Keep by a declared --space-4 step over the section gap",
    ).toBe("var(--space-4)");
  });

  test("the confirm's hover redeclares the danger pair inside the gate, after the rule that would empty it", () => {
    const rules = rulesOf(EXTENSION_CSS);

    const hover = ruleOf(rules, "extension", ".panel__removal-confirm:hover:not(:disabled)");
    expect(
      hover.atRules.some(
        (atRule) =>
          atRule.replace(/\s+/g, " ").trim() === "@media (hover: hover) and (pointer: fine)",
      ),
      "extension: the confirm's hover rule sits inside the hover capability gate",
    ).toBe(true);
    expect(
      hover.declarations.get("background"),
      "extension: on hover the confirm keeps --surface-danger rather than emptying to sunken",
    ).toBe("var(--surface-danger)");
    expect(
      hover.declarations.get("color"),
      "extension: on hover the confirm keeps --ink-danger",
    ).toBe("var(--ink-danger)");

    // **Source order is the tie-break, so it is asserted rather than assumed.** Both hover
    // selectors are (0,3,0) and both rest selectors are (0,1,0); the confirm's rules must follow
    // the `.control` rules they override or the quiet paint wins and the differentiation vanishes
    // on hover and at rest alike. The busy rules need no such assertion: at (0,3,0) over a
    // (0,1,0) rest rule they win by specificity in either order, which `busy-disabled.test.ts` holds.
    const controlAt = EXTENSION_CSS.indexOf(".control {");
    const confirmAt = EXTENSION_CSS.indexOf(".panel__removal-confirm {");
    expect(
      confirmAt,
      "extension: the confirm's rest rule follows .control's, so the danger paint wins the (0,1,0) tie",
    ).toBeGreaterThan(controlAt);
    expect(
      controlAt,
      "extension: the .control rest rule is present to be followed",
    ).toBeGreaterThan(-1);

    const controlHoverAt = EXTENSION_CSS.indexOf(".control:hover:not(:disabled)");
    const confirmHoverAt = EXTENSION_CSS.indexOf(".panel__removal-confirm:hover:not(:disabled)");
    expect(
      confirmHoverAt,
      "extension: the confirm's hover rule follows .control:hover's, so the danger fill wins the (0,3,0) tie",
    ).toBeGreaterThan(controlHoverAt);
    expect(
      controlHoverAt,
      "extension: the .control hover rule is present to be followed",
    ).toBeGreaterThan(-1);
  });

  test("Keep renders before the confirm, and only the confirm carries the fifth hook", () => {
    expect(
      occurrencesOf(PANEL_STRIPPED, 'className="control panel__removal-confirm"'),
      "Panel.tsx: exactly one control — the destructive confirm — carries the hook",
    ).toBe(1);

    const keepAt = PANEL_STRIPPED.indexOf('data-testid="panel-removal-keep"');
    const confirmAt = PANEL_STRIPPED.indexOf('data-testid="panel-removal-confirm"');
    expect(keepAt, "Panel.tsx: the Keep control is rendered").toBeGreaterThan(-1);
    expect(confirmAt, "Panel.tsx: the confirm control is rendered").toBeGreaterThan(-1);
    expect(
      keepAt < confirmAt,
      "Panel.tsx: Keep precedes the confirm in source, hence in the DOM and in tab order",
    ).toBe(true);

    const keepElement = PANEL_STRIPPED.slice(
      PANEL_STRIPPED.lastIndexOf("<button", keepAt),
      PANEL_STRIPPED.indexOf(">", keepAt),
    );
    expect(
      keepElement.includes("panel__removal-confirm"),
      "Panel.tsx: Keep keeps the quiet .control form and does not carry the confirm's hook",
    ).toBe(false);
  });

  test("the no-fifth-hook constraint is recorded as lifted, not left standing beside its own breach", () => {
    expect(
      PANEL_SOURCE.includes("ruling D9(a)"),
      "Panel.tsx: the removal-region comment records the D9(a) lift",
    ).toBe(true);
    expect(
      PANEL_SOURCE.includes("a fifth hook here is a declared failure"),
      "Panel.tsx: the old declared-failure wording is gone — a reader must not inherit both rules",
    ).toBe(false);
    expect(
      PANEL_SOURCE.includes("cannot be made prettier"),
      "Panel.tsx: the old unstyleable-region claim is gone with the constraint that imposed it",
    ).toBe(false);
  });
});
