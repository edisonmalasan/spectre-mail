/**
 * Press feedback (UI audit D1) in every shipped stylesheet surface.
 *
 * ## What this file is
 *
 * DESIGN.md declares the press form — a one-pixel downward translation on activation,
 * nothing scaling — and the audit ruled that it ship on all three surfaces with the
 * translation suppressed for keyboard activation. A declaration that exists only in a
 * stylesheet nobody re-reads drifts exactly the way the audit found the shadow sheet's
 * accent had: a comment claiming equivalence beside a value nobody checks. So the rule,
 * the guard on it, its reduced-motion removal, and the two things that must not come back
 * with it (a transition, a scale) are asserted here against the shipped text.
 *
 * ## The guard, and its measured limit
 *
 * Every press selector carries `:active:not(:focus-visible):not(:disabled)`.
 * `:not(:disabled)` excludes a control that cannot be pressed. `:not(:focus-visible)` is
 * the separator Chromium offers a stylesheet: a keyboard-focused control matches
 * `:focus-visible`, so a Space press on it gets no translation, while a pointer press on
 * an unfocused control does. Measured in Chromium while this rule was written: a pointer
 * press on a control that still carries keyboard focus keeps `:focus-visible` and is
 * suppressed too. That is a false negative (no move), never motion on a keyboard press,
 * and no selector separates pointer from keyboard in every focus history — the heuristic
 * is the browser's. This file asserts the guard's *presence and shape*; the browser tiers
 * assert what Chromium actually computes while a press is held.
 *
 * ## What this file does not assert
 *
 * How the move feels, or that it renders as one pixel on a real device. No assertion here
 * reads a rendered pixel or a computed style; those belong to the website and extension
 * browser tiers, which hold the pointer down and read the resolved transform.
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

/**
 * Every rule in a comment-stripped stylesheet, found by walking braces.
 *
 * A brace walk rather than a pattern, because the reduced-motion half of this rule lives
 * inside `@media`, and a reader that lost track of nesting would report the removal rule
 * as a second press rule — the direction that lets the preference quietly stop removing
 * anything. A declaration belongs to its innermost block, for the same reason the walk in
 * `apps/web/e2e/motion.spec.ts` tracks a prelude stack.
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

/** The exact suffix every press selector carries: activation, minus keyboard, minus disabled. */
const PRESS_SUFFIX = ":active:not(:focus-visible):not(:disabled)";

/** The guarded press form of one class hook. */
function guarded(base: string): string {
  return `${base}${PRESS_SUFFIX}`;
}

/** Escape a literal selector or value for embedding in a pattern. */
function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The declaration the audit declared, and the only transform a press rule may carry. */
const PRESS_TRANSFORM = "translateY(1px)";

/** The pressable shapes, named per surface so a missing shape is named in the failure. */
const WEBSITE_PRESSABLES: readonly string[] = [
  ".control",
  ".control--primary",
  ".toolbar__button",
  ".domain-picker__option",
  ".domain-picker__cancel",
  ".inbox-row",
  ".address__copy",
];

const EXTENSION_PRESSABLES: readonly string[] = [
  ".control",
  ".control--primary",
  ".panel__held-choice",
];

/** Whether a rule sits inside a reduced-motion block. */
function inReducedMotion(rule: Rule): boolean {
  return rule.atRules.some((atRule) => atRule.includes("prefers-reduced-motion: reduce"));
}

/**
 * Assert one stylesheet's `:active` press rule and its reduced-motion removal.
 *
 * **Exact sets in both directions, and the missing names printed.** A membership check
 * (each expected selector is somewhere in the file) would stay green if a shape lost its
 * press rule while another shape's rule survived in a comment-free corner, and would say
 * which only by omission. Comparing the sorted sets names the missing and the extra side
 * on failure, which is what the falsification of this change relies on: removing one
 * surface's rule must go red naming that surface's shapes.
 */
function expectPressRule(
  surface: string,
  path: string,
  pressables: readonly string[],
): readonly Rule[] {
  const css = stripComments(read(path), path);
  expect(css.length, `${surface}: the stylesheet must be read, not found empty`).toBeGreaterThan(0);
  const rules = rulesOf(css);
  expect(rules.length, `${surface}: the stylesheet must parse to rules`).toBeGreaterThan(10);

  const expected = pressables.map(guarded).sort();
  const pressRules = rules.filter(
    (rule) =>
      !inReducedMotion(rule) && selectorsOf(rule).some((selector) => selector.includes(":active")),
  );
  expect(
    pressRules.length,
    `${surface}: exactly one press rule outside a media query (missing shapes: ${expected.join(", ")})`,
  ).toBe(1);

  const pressRule = pressRules[0] as Rule;
  expect(
    pressRule.declarations.get("transform"),
    `${surface}: the press rule declares the one-pixel translation`,
  ).toBe(PRESS_TRANSFORM);
  const actual = selectorsOf(pressRule).sort();
  const missing = expected.filter((selector) => !actual.includes(selector));
  const extra = actual.filter((selector) => !expected.includes(selector));
  expect(
    missing,
    `${surface}: pressable shapes with no guarded :active rule: ${missing.join(", ") || "(none)"}`,
  ).toEqual([]);
  expect(
    extra,
    `${surface}: :active selectors that are not a declared pressable shape: ${extra.join(", ") || "(none)"}`,
  ).toEqual([]);

  const reducedRules = rules.filter(
    (rule) =>
      inReducedMotion(rule) && selectorsOf(rule).some((selector) => selector.includes(":active")),
  );
  expect(
    reducedRules.length,
    `${surface}: exactly one reduced-motion removal naming the press selectors`,
  ).toBe(1);
  const removal = reducedRules[0] as Rule;
  expect(
    removal.declarations.get("transform"),
    `${surface}: reduced motion removes the press translation whole`,
  ).toBe("none");
  expect(
    [...selectorsOf(removal)].sort(),
    `${surface}: the removal names every press selector at equal specificity`,
  ).toEqual(expected);

  // **Every `:active` selector in the file carries the whole guard.** A press rule added
  // later without `:not(:focus-visible)` would restore motion on keyboard presses while
  // this file's own rule stayed guarded, so the guard is asserted over the file, not only
  // over the one rule above.
  const unguarded = rules
    .flatMap((rule) => selectorsOf(rule))
    .filter((selector) => selector.includes(":active") && !selector.endsWith(PRESS_SUFFIX));
  expect(
    unguarded,
    `${surface}: every :active selector carries :not(:focus-visible):not(:disabled)`,
  ).toEqual([]);

  return rules;
}

describe("press feedback", () => {
  test("the website declares the guarded press rule on every pressable shape, removed under reduced motion", () => {
    expectPressRule("website", "apps/web/src/styles.css", WEBSITE_PRESSABLES);
  });

  test("the extension declares the guarded press rule on every pressable shape, removed under reduced motion", () => {
    expectPressRule("extension", "apps/extension/src/styles.css", EXTENSION_PRESSABLES);
  });

  test("the in-page shadow sheet declares the guarded press rule on its buttons, removed under reduced motion", () => {
    const path = "apps/extension/src/content-script/affordance.ts";
    // Comments stripped as a script: the sheet is a template string in code, so the CSS
    // text survives verbatim while the doc comments that discuss it cannot satisfy a rule.
    const source = stripComments(read(path), path);
    expect(source.length, "shadow sheet: the module must be read, not found empty").toBeGreaterThan(
      0,
    );

    const guardedButton = "button:active:not(:focus-visible):not(:disabled)";
    const press = new RegExp(
      `${escapeRegExp(guardedButton)}\\s*\\{\\s*transform:\\s*${escapeRegExp(PRESS_TRANSFORM)};\\s*\\}`,
    );
    expect(
      press.test(source),
      "shadow sheet: a guarded :active rule declares the one-pixel translation on button",
    ).toBe(true);

    const mediaAt = source.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(mediaAt, "shadow sheet: a reduced-motion block exists").toBeGreaterThan(-1);
    const removal = new RegExp(
      `${escapeRegExp(guardedButton)}\\s*\\{\\s*transform:\\s*none;\\s*\\}`,
    );
    const removalAt = source.search(removal);
    expect(
      removalAt,
      "shadow sheet: reduced motion removes the press translation whole",
    ).toBeGreaterThan(mediaAt);

    // **Every `:active` in the module is the guarded button selector, twice** — once
    // declaring, once removing. An unguarded press added to the dismiss or a choice later
    // would move on a keyboard press while the button rule stayed guarded.
    const actives = source.match(/:active/g) ?? [];
    const guardedOccurrences = source.match(new RegExp(escapeRegExp(guardedButton), "g")) ?? [];
    expect(
      guardedOccurrences.length,
      "shadow sheet: the press move and its removal are the only :active rules",
    ).toBe(2);
    expect(actives.length, "shadow sheet: no unguarded :active survives beside them").toBe(2);

    // **The dismiss and the choices are covered by linkage, and the linkage is asserted.**
    // They are buttons in a root whose sheet is `SHADOW_STYLES + FIELD_CHOICE_STYLES`, so
    // the generic button rule above is their press rule too. If a future change gave the
    // asking control its own sheet, this line is what goes red with it.
    expect(
      source,
      "shadow sheet: the asking control appends its styles to the shared sheet its buttons inherit the press rule from",
    ).toContain("SHADOW_STYLES + FIELD_CHOICE_STYLES");
  });

  test("no shipped stylesheet gained a transition or a scale press form", () => {
    const surfaces: readonly (readonly [string, string])[] = [
      ["website", "apps/web/src/styles.css"],
      ["extension", "apps/extension/src/styles.css"],
      ["shadow sheet", "apps/extension/src/content-script/affordance.ts"],
    ];
    for (const [surface, path] of surfaces) {
      const stripped = stripComments(read(path), path);
      expect(
        stripped.match(/(?<![\w-])transition(?:-[a-z-]+)?\s*:/g) ?? [],
        `${surface}: no transition declaration rides in beside the press move`,
      ).toEqual([]);
      expect(
        stripped.match(/scale\(/g) ?? [],
        `${surface}: nothing scales — the declared press form is the one-pixel translation`,
      ).toEqual([]);
    }
  });
});
