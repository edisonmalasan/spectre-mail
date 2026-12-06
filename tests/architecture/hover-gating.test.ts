/**
 * Hover gating and the empty-on-hover form (UI audit D3) on every shipped surface.
 *
 * ## What this file is
 *
 * DESIGN.md declares the hover form — the fill empties to the sunken surface, the label
 * carries the primary ink, and a primary control keeps its accent boundary — and the audit
 * ruled that it ship behind the capability gate `@media (hover: hover) and
 * (pointer: fine)` on every surface: web stylesheet, extension stylesheet, and the
 * generated in-page shadow sheet. An ungated `:hover` repaints after a touch tap and
 * stays until the next tap elsewhere, and a hover rule without `:not(:disabled)` paints
 * a control that cannot be pressed. Both halves are asserted here against the shipped
 * text, the way `press-feedback.test.ts` holds the press rule: every `:hover` selector in
 * every surface sits inside the gate and carries the guard, named on failure.
 *
 * ## The sunken/ink pair, and where it is asserted
 *
 * The declared empty-on-hover pair is asserted where D3 declares it: the website's quiet
 * `.control` and its `.control--primary` (which restated the accent fill under the pointer
 * until this change), the website's inbox row, whose hover already emptied to the sunken
 * surface, and the extension's two rules, which already shipped the form split across
 * `.control:hover` (the fill) and `.control--primary:hover` (the label). The toolbar and
 * domain-picker tint and the shadow sheet's hover grey are **not** pinned here: whether
 * those fills join the sunken form is a separate decision, and pinning either answer in
 * this file would foreclose it. Their gate and guard are asserted like every other rule.
 *
 * ## What this file does not assert
 *
 * Any rendered pixel or computed style. That a gate matches in a given browser context —
 * and that no repaint sticks after a touch tap on a real device — belongs to the browser
 * tiers, which drive Chromium with a pointer. This file asserts the declaration shape:
 * gate present, guard present, pair declared where D3 declares it.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import {
  FIELD_CHOICE_STYLES,
  SHADOW_STYLES,
} from "../../apps/extension/src/content-script/affordance";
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

/**
 * Every rule in a comment-stripped stylesheet, found by walking braces — the reader
 * `press-feedback.test.ts` uses, because a hover rule inside `@media` must be reported
 * with the chain that gates it, and a line-oriented reader loses the chain.
 */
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

/** The capability gate every hover rule sits inside, whitespace collapsed for comparison. */
const HOVER_GATE = "@media (hover: hover) and (pointer: fine)";

/** The guard every hover selector carries, so a disabled control never paints hover. */
const HOVER_GUARD = ":hover:not(:disabled)";

/** Whether a rule sits inside the hover-capability gate. */
function inHoverGate(rule: Rule): boolean {
  return rule.atRules.some((atRule) => atRule.replace(/\s+/g, " ").trim() === HOVER_GATE);
}

/** Every `:hover` selector in a set of rules, in file order. */
function hoverSelectorsOf(rules: readonly Rule[]): readonly string[] {
  return rules.flatMap((rule) =>
    selectorsOf(rule).filter((selector) => selector.includes(":hover")),
  );
}

/** The rule carrying one exact selector, or an assertion failure naming the selector. */
function ruleOf(rules: readonly Rule[], surface: string, selector: string): Rule {
  const rule = rules.find((candidate) => selectorsOf(candidate).includes(selector));
  expect(rule, `${surface}: a rule carries ${selector}`).toBeDefined();
  return rule as Rule;
}

/**
 * Assert one surface's hover rules: the exact selector set in both directions, the guard
 * on every selector, and the gate around every rule.
 *
 * **Exact sets, with the missing and extra sides named.** A membership check would stay
 * green if a shape lost its hover rule while another survived, and would say which only
 * by omission — the failure shape `press-feedback.test.ts` records for the press rule.
 */
function expectHoverGating(
  surface: string,
  css: string,
  expected: readonly string[],
  minRules: number,
): readonly Rule[] {
  expect(css.length, `${surface}: the stylesheet must be read, not found empty`).toBeGreaterThan(0);
  const rules = rulesOf(css);
  expect(rules.length, `${surface}: the stylesheet must parse to rules`).toBeGreaterThan(minRules);

  const actual = [...hoverSelectorsOf(rules)].sort();
  const wanted = [...expected].sort();
  const missing = wanted.filter((selector) => !actual.includes(selector));
  const extra = actual.filter((selector) => !wanted.includes(selector));
  expect(
    missing,
    `${surface}: hover shapes with no rule: ${missing.join(", ") || "(none)"}`,
  ).toEqual([]);
  expect(
    extra,
    `${surface}: :hover selectors that are not a declared hover shape: ${extra.join(", ") || "(none)"}`,
  ).toEqual([]);

  const unguarded = hoverSelectorsOf(rules).filter((selector) => !selector.includes(HOVER_GUARD));
  expect(
    unguarded,
    `${surface}: every :hover selector carries :not(:disabled) — unguarded: ${unguarded.join(", ") || "(none)"}`,
  ).toEqual([]);

  const ungated = rules
    .filter((rule) => !inHoverGate(rule))
    .flatMap((rule) => selectorsOf(rule))
    .filter((selector) => selector.includes(":hover"));
  expect(
    ungated,
    `${surface}: every :hover rule sits inside ${HOVER_GATE} — ungated: ${ungated.join(", ") || "(none)"}`,
  ).toEqual([]);

  return rules;
}

/** The website's hover shapes: picker, toolbar, row, and the two controls D3 names. */
const WEBSITE_HOVER: readonly string[] = [
  ".domain-picker__option:hover:not(:disabled)",
  ".domain-picker__cancel:hover:not(:disabled)",
  ".toolbar__button:hover:not(:disabled)",
  ".inbox-row:hover:not(:disabled)",
  ".control:hover:not(:disabled)",
  ".control--primary:hover:not(:disabled)",
];

/**
 * The extension's hover shapes, already guarded and already in the declared form.
 *
 * The removal confirm joins this set with D9(a): its hover redeclares the danger pair rather than
 * emptying to the sunken surface under a danger label, so the shape is declared here exactly as
 * the primary's is — an exact set both ways, so dropping its rule goes red naming it.
 */
const EXTENSION_HOVER: readonly string[] = [
  ".control:hover:not(:disabled)",
  ".control--primary:hover:not(:disabled)",
  ".panel__removal-confirm:hover:not(:disabled)",
];

/** The shadow sheet's hover shapes, on the generic button and on the dismiss. */
const SHADOW_HOVER: readonly string[] = [
  "button:hover:not(:disabled)",
  ".dismiss:hover:not(:disabled)",
];

describe("hover gating", () => {
  test("the reader separates a gated hover rule from a bare one before either is trusted", () => {
    const fixture =
      "@media (hover: hover) and (pointer: fine) {\n" +
      "  .gated:hover:not(:disabled) { color: red; }\n" +
      "}\n" +
      ".bare:hover { color: blue; }\n";
    const rules = rulesOf(fixture);

    expect(hoverSelectorsOf(rules).sort(), "the reader sees both fixture hovers").toEqual([
      ".bare:hover",
      ".gated:hover:not(:disabled)",
    ]);

    const ungated = rules
      .filter((rule) => !inHoverGate(rule))
      .flatMap((rule) => selectorsOf(rule))
      .filter((selector) => selector.includes(":hover"));
    expect(
      ungated,
      "the reader reports the bare fixture hover as ungated, so an ungated rule cannot pass as gated",
    ).toEqual([".bare:hover"]);
  });

  test("the website gates every hover rule and guards every hover selector", () => {
    const path = "apps/web/src/styles.css";
    expectHoverGating("website", stripComments(read(path), path), WEBSITE_HOVER, 10);
  });

  test("the extension gates every hover rule and guards every hover selector", () => {
    const path = "apps/extension/src/styles.css";
    expectHoverGating("extension", stripComments(read(path), path), EXTENSION_HOVER, 10);
  });

  test("the in-page shadow sheet gates every hover rule and guards every hover selector", () => {
    // The generated strings the control actually installs, as `shadow-sheet.test.ts`
    // reads them — a copy of the sheet text here would be a second spelling to drift.
    const sheet = SHADOW_STYLES + FIELD_CHOICE_STYLES;
    expectHoverGating("shadow sheet", sheet, SHADOW_HOVER, 5);
  });

  test("the website's quiet and primary controls empty to the sunken surface with the primary ink", () => {
    const path = "apps/web/src/styles.css";
    const rules = rulesOf(stripComments(read(path), path));

    for (const selector of [
      ".control:hover:not(:disabled)",
      ".control--primary:hover:not(:disabled)",
    ]) {
      const rule = ruleOf(rules, "website", selector);
      expect(
        rule.declarations.get("background-color"),
        `website: ${selector} empties the fill to the sunken surface`,
      ).toBe("var(--surface-sunken)");
      expect(
        rule.declarations.get("color"),
        `website: ${selector} carries the label in the primary ink`,
      ).toBe("var(--ink-primary)");
    }

    const row = ruleOf(rules, "website", ".inbox-row:hover:not(:disabled)");
    expect(
      row.declarations.get("background-color"),
      "website: the inbox row's hover already empties to the sunken surface",
    ).toBe("var(--surface-sunken)");
  });

  test("the extension's controls keep the declared form split across its two hover rules", () => {
    const path = "apps/extension/src/styles.css";
    const rules = rulesOf(stripComments(read(path), path));

    const quiet = ruleOf(rules, "extension", ".control:hover:not(:disabled)");
    expect(
      quiet.declarations.get("background"),
      "extension: .control:hover empties the fill to the sunken surface",
    ).toBe("var(--surface-sunken)");

    const primary = ruleOf(rules, "extension", ".control--primary:hover:not(:disabled)");
    expect(
      primary.declarations.get("color"),
      "extension: .control--primary:hover returns the label to the primary ink",
    ).toBe("var(--ink-primary)");

    // **The removal confirm does not empty on hover (D9(a))**: `.control:hover` above would paint
    // the sunken fill under its danger label, a pair `pairs.ts` does not register, so its own
    // gated rule redeclares the registered danger pair whole.
    const confirm = ruleOf(rules, "extension", ".panel__removal-confirm:hover:not(:disabled)");
    expect(
      confirm.declarations.get("background"),
      "extension: .panel__removal-confirm:hover keeps the --surface-danger fill",
    ).toBe("var(--surface-danger)");
    expect(
      confirm.declarations.get("color"),
      "extension: .panel__removal-confirm:hover keeps the --ink-danger label",
    ).toBe("var(--ink-danger)");
  });
});
