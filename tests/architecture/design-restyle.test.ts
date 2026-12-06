/**
 * The shipped stylesheets restyled back to DESIGN.md (UI audit D6(b)).
 *
 * Ruling D6(b) refused to let undeclared reference geometry silently become spec:
 * where the shipped CSS contradicted DESIGN.md, the CSS returns to the declared
 * values. Each item below names the DESIGN.md rule that governs it, and asserts the
 * declaration shape against the shipped text — the instrument
 * `press-feedback.test.ts` uses — because a value-level change like a radius or a
 * font face passes every behavioural test that only clicks controls.
 *
 * 1. **Radii** (DESIGN.md Shapes / Small Radius Rule): nothing in use is rounder
 *    than 6px, and 4px is the working radius. Every shipped pill radius returns to
 *    the declared working step; no rule in either client may name the pill step.
 * 2. **Mono means data** (DESIGN.md Mono Means Data Rule): monospace marks a value
 *    a person may copy, compare or retype — never a sentence the product wrote
 *    about itself. Product prose and control labels return to the sans face;
 *    monospace remains exactly on the declared data selectors.
 * 3. **One breakpoint** (DESIGN.md One Breakpoint Rule): at or below 34rem the
 *    grids collapse and nothing else changes — no element is hidden and the type
 *    scale does not shrink. The website's breakpoint block therefore contains no
 *    `display: none` and no `font-size`; the extension declares no breakpoint.
 * 4. **Row marking** (DESIGN.md "The Inbox Row"): a row carrying a verification is
 *    marked by a 2px accent rule on its leading edge, never by a tint.
 * 5. **Hero edge** (DESIGN.md Semantic Thickness Rule): 1px everywhere, 2px only
 *    for the focus ring and the verification rule — so the hero panel's edge is
 *    the declared hairline in solid form, never a dashed 2px.
 * 6. **Declared pairs, not raw opacity** (UI audit R9, advisor ruling B): no
 *    text rule dims its words with an `opacity` declaration. The header pill,
 *    hero lede and footer note take `--ink-secondary-on-console` on
 *    `--surface-console` (the pair `pairs.ts` holds at the body threshold in
 *    both schemes, 7.28:1) — the dimming tokenized into a scheme-invariant ink
 *    rather than the 0.85/0.7/0.8 opacities that sat outside the measured
 *    regimen. Keyframe frames are entrances, not resting text, and the toast's
 *    resting `opacity: 0.9` is the measured tooltip fade's settles-at value —
 *    the one non-keyframe opacity the sweep allowlists by name.
 *
 * The extension stylesheet is held to the same five items. Four of them were
 * already absent there (no pill radius, no breakpoint, no row tint, no dashed
 * edge), and those absences are asserted rather than assumed; the fifth — a
 * product-written truth sentence set in monospace — was present in
 * `.popup__truth` and is fixed beside the website's own mono conversions.
 *
 * What this file does not assert: any rendered pixel. That the stacked header
 * fits a 360px viewport and the three column names stack visibly at that width
 * belongs to the website browser tier, which reads the built page.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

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

/** Every rule in a comment-stripped stylesheet, found by walking braces. */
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

/** Every selector whose own rule declares the monospace face, in file order. */
function monoSelectorsOf(rules: readonly Rule[]): readonly string[] {
  return rules
    .filter((rule) => rule.declarations.get("font-family") === "var(--font-mono)")
    .flatMap((rule) => selectorsOf(rule));
}

/** Read and parse one shipped stylesheet, refusing an empty read. */
function stylesheetOf(
  surface: string,
  path: string,
): { readonly css: string; readonly rules: readonly Rule[] } {
  const css = stripComments(read(path), path);
  expect(css.length, `${surface}: the stylesheet must be read, not found empty`).toBeGreaterThan(0);
  const rules = rulesOf(css);
  expect(rules.length, `${surface}: the stylesheet must parse to rules`).toBeGreaterThan(10);
  return { css, rules };
}

/** The selectors whose pill radius returned to the declared working step (4px). */
const WORKING_RADIUS_SELECTORS: readonly string[] = [
  ".app-header__pill",
  ".hero__loading",
  ".hero__address",
  ".address__copy",
  ".toast",
  ".toolbar__button",
];

/** Product prose and control labels that return to the sans face (Mono Means Data). */
const SANS_LABEL_SELECTORS: readonly string[] = [
  ".app-header__pill",
  ".hero__title",
  ".hero__lede",
  ".hero__loading",
  ".toolbar__button",
  ".inbox-table-head",
  ".inbox-empty__title",
  ".inbox-empty__hint",
];

/** The website selectors where monospace remains declared data, sorted. */
const WEBSITE_MONO_DATA: readonly string[] = [".address", ".code", ".mono", "code"];

/** The extension selectors where monospace remains declared data, sorted. */
const EXTENSION_MONO_DATA: readonly string[] = [
  ".code-list code",
  ".message__body",
  ".message__from",
  ".message__link-host",
  ".message__time",
  ".panel__address",
  ".panel__held-choice",
  ".popup__address",
];

describe("the D6(b) restyle back to DESIGN.md", () => {
  test("no shipped radius names the pill step, and the former pills sit at the working step", () => {
    for (const [surface, path] of [
      ["website", "apps/web/src/styles.css"],
      ["extension", "apps/extension/src/styles.css"],
    ] as const) {
      const { rules } = stylesheetOf(surface, path);
      const radii = rules
        .map((rule) => rule.declarations.get("border-radius"))
        .filter((value): value is string => value !== undefined);
      expect(radii.length, `${surface}: radii must be read, not found absent`).toBeGreaterThan(0);
      expect(
        radii.filter((value) => value.includes("radius-pill")),
        `${surface}: no border-radius names the pill step — nothing in use is rounder than 6px`,
      ).toEqual([]);
    }

    const { rules } = stylesheetOf("website", "apps/web/src/styles.css");
    for (const selector of WORKING_RADIUS_SELECTORS) {
      expect(
        ruleOf(rules, "website", selector).declarations.get("border-radius"),
        `website: ${selector} returned from the pill step to the declared 4px working radius`,
      ).toBe("var(--radius-md)");
    }

    const declaredSteps = new Set(["var(--radius-sm)", "var(--radius-md)", "var(--radius-lg)"]);
    const undeclared = rules
      .map((rule) => rule.declarations.get("border-radius"))
      .filter((value): value is string => value !== undefined && !declaredSteps.has(value));
    expect(
      undeclared,
      "website: every radius in use is a declared step at or below the 6px maximum",
    ).toEqual([]);
  });

  test("monospace remains only on declared data, on both clients", () => {
    const website = stylesheetOf("website", "apps/web/src/styles.css");
    expect(
      [...monoSelectorsOf(website.rules)].sort(),
      "website: monospace survives only on the address, codes and the arrival-time hook",
    ).toEqual(WEBSITE_MONO_DATA);
    for (const selector of SANS_LABEL_SELECTORS) {
      expect(
        ruleOf(website.rules, "website", selector).declarations.get("font-family"),
        `website: ${selector} is product prose or a control label and takes the sans face`,
      ).toBe("var(--font-sans)");
    }

    const extension = stylesheetOf("extension", "apps/extension/src/styles.css");
    expect(
      [...monoSelectorsOf(extension.rules)].sort(),
      "extension: monospace survives only on addresses, codes, times, hosts and the provider body",
    ).toEqual(EXTENSION_MONO_DATA);
    // **The one identical drift found in the extension (D6 item 2, same shape):**
    // `.popup__truth` set the product's own delivery sentence in monospace.
    expect(
      ruleOf(extension.rules, "extension", ".popup__truth").declarations.get("font-family"),
      "extension: .popup__truth is a product-written sentence and takes the sans face",
    ).toBe("var(--font-sans)");
  });

  test("the one breakpoint collapses grids only: nothing hidden, no type shrink", () => {
    const { rules } = stylesheetOf("website", "apps/web/src/styles.css");
    const breakpoint = rules.filter((rule) =>
      rule.atRules.some(
        (atRule) => atRule.replace(/\s+/g, " ").trim() === "@media (max-width: 34rem)",
      ),
    );
    expect(
      breakpoint.length,
      "website: the 34rem breakpoint block must be found before its contents are judged",
    ).toBeGreaterThan(0);

    const hidden = breakpoint
      .filter((rule) => rule.declarations.get("display") === "none")
      .flatMap((rule) => selectorsOf(rule));
    expect(
      hidden,
      "website: the breakpoint block hides nothing — header pills and column names stack instead",
    ).toEqual([]);

    const shrunk = breakpoint
      .filter((rule) => rule.declarations.has("font-size"))
      .flatMap((rule) => selectorsOf(rule));
    expect(
      shrunk,
      "website: the breakpoint block declares no font-size — the type scale does not shrink",
    ).toEqual([]);

    expect(
      ruleOf(breakpoint, "website", ".app-header").declarations.get("grid-template-columns"),
      "website: the header is one of the grids that collapses, to a single stacking column",
    ).toBe("1fr");
  });

  test("the extension declares no breakpoint at all", () => {
    const { rules } = stylesheetOf("extension", "apps/extension/src/styles.css");
    const widthMedia = rules.flatMap((rule) =>
      rule.atRules.filter((atRule) => atRule.includes("max-width")),
    );
    expect(
      widthMedia,
      "extension: no max-width media query — a popup is a fixed-width surface with no breakpoint",
    ).toEqual([]);
  });

  test("a row carrying a verification is marked by the 2px accent edge, never by a tint", () => {
    const { rules } = stylesheetOf("website", "apps/web/src/styles.css");
    const carries = ruleOf(rules, "website", ".inbox-row--carries");
    expect(
      carries.declarations.get("border-inline-start"),
      "website: the carries row bears the declared 2px accent rule on its leading edge",
    ).toBe("var(--width-focus) solid var(--accent)");
    expect(
      carries.declarations.get("background-color"),
      "website: the carries row's fill is transparent — the tint fill is gone",
    ).toBe("transparent");
    expect(
      [...carries.declarations.values()].filter((value) => value.includes("surface-accent")),
      "website: no declaration on the carries row names the accent tint surface",
    ).toEqual([]);

    const extension = stylesheetOf("extension", "apps/extension/src/styles.css");
    expect(
      extension.rules.some((rule) => selectorsOf(rule).includes(".inbox-row--carries")),
      "extension: the website's carries hook does not exist here — no tinted row class to restyle",
    ).toBe(false);
    const verdict = ruleOf(extension.rules, "extension", ".message__verdict");
    expect(
      verdict.declarations.has("background") || verdict.declarations.has("background-color"),
      "extension: the verdict marking declares no fill — words only, as it already shipped",
    ).toBe(false);
  });

  test("the hero panel edge is the declared hairline in solid form, and no edge is dashed", () => {
    for (const [surface, path] of [
      ["website", "apps/web/src/styles.css"],
      ["extension", "apps/extension/src/styles.css"],
    ] as const) {
      const { css } = stylesheetOf(surface, path);
      expect(css.includes("dashed"), `${surface}: no dashed edge survives either stylesheet`).toBe(
        false,
      );
    }

    const { rules } = stylesheetOf("website", "apps/web/src/styles.css");
    expect(
      ruleOf(rules, "website", ".hero__panel").declarations.get("border"),
      "website: the hero panel takes the declared 1px hairline in solid form (Semantic Thickness)",
    ).toBe("var(--width-hairline) solid var(--line-strong)");
  });

  test("no text rule dims its words with raw opacity (UI audit R9)", () => {
    const outsideKeyframes = (rule: Rule): boolean =>
      !rule.atRules.some((atRule) => atRule.startsWith("@keyframes"));

    const website = stylesheetOf("website", "apps/web/src/styles.css");
    for (const selector of [".app-header__pill", ".hero__lede", ".page-footer__note"]) {
      const rule = ruleOf(website.rules, "website", selector);
      expect(
        rule.declarations.has("opacity"),
        `website: ${selector} declares no opacity — its words are the declared console pair, not a dim`,
      ).toBe(false);
      expect(
        rule.declarations.get("color"),
        `website: ${selector} takes the declared supporting console ink on the console surface`,
      ).toBe("var(--ink-secondary-on-console)");
    }

    const dimmed = website.rules
      .filter(outsideKeyframes)
      .filter((rule) => rule.declarations.has("opacity"))
      .flatMap((rule) => selectorsOf(rule));
    expect(
      dimmed,
      "website: the only non-keyframe opacity is .toast, the measured tooltip fade's resting value",
    ).toEqual([".toast"]);

    const extension = stylesheetOf("extension", "apps/extension/src/styles.css");
    const extensionDimmed = extension.rules
      .filter((rule) => rule.declarations.has("opacity"))
      .flatMap((rule) => selectorsOf(rule));
    expect(extensionDimmed, "extension: no rule dims text with opacity").toEqual([]);
  });
});
