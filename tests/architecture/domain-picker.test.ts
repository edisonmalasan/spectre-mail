/**
 * The website domain picker as inline expansion (UI audit D4(b)).
 *
 * DESIGN.md's No Overlap Rule admits no popover, and ruling D4(b) restructured the
 * picker from an absolutely-positioned `role="dialog"` panel to the extension
 * chooser's shape: options in normal flow under the Change toggle, which pushes
 * following content down. A stylesheet or source change that restored the popover
 * (a `position` on `.domain-picker`, a dialog role, a dialog `aria-haspopup`) would
 * pass every behavioural test that only clicks buttons, so the declaration shape is
 * asserted here against the shipped text — the instrument `press-feedback.test.ts`
 * uses for the press rule. The browser tier (`domain-picker.spec.ts`) asserts what
 * Chromium computes: static position, following content pushed, focus moves, and
 * the token touch-target height.
 *
 * The minimum block size is asserted as the token itself, `--space-7` (3rem — the
 * step `.address__copy` already uses for its own block size), so the ~44px target
 * is token arithmetic a reader can check, not a literal this file re-states.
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

describe("the domain picker as inline expansion", () => {
  test("the website picker panel declares no position and no z-index, so it cannot overlay", () => {
    const path = "apps/web/src/styles.css";
    const css = stripComments(read(path), path);
    expect(css.length, "website: the stylesheet must be read, not found empty").toBeGreaterThan(0);
    const rules = rulesOf(css);

    const panel = ruleOf(rules, "website", ".domain-picker");
    expect(
      panel.declarations.has("position"),
      "website: .domain-picker declares no position — an absolutely-positioned panel is the popover D4(b) removed",
    ).toBe(false);
    expect(
      panel.declarations.has("z-index"),
      "website: .domain-picker declares no z-index — nothing in flow needs one",
    ).toBe(false);
  });

  test("picker options carry the token minimum block size for a touch target", () => {
    const path = "apps/web/src/styles.css";
    const rules = rulesOf(stripComments(read(path), path));

    for (const selector of [".domain-picker__option", ".domain-picker__cancel"]) {
      const rule = ruleOf(rules, "website", selector);
      expect(
        rule.declarations.get("min-block-size"),
        `website: ${selector} meets its touch target through the declared --space-7 step`,
      ).toBe("var(--space-7)");
    }
  });

  test("neither picker source carries a dialog role or a dialog popup claim", () => {
    for (const path of ["apps/web/src/DomainPicker.tsx", "apps/web/src/ActionToolbar.tsx"]) {
      const source = stripComments(read(path), path);
      expect(source.length, `${path}: the source must be read, not found empty`).toBeGreaterThan(0);
      expect(source, `${path}: no dialog role survives the inline restructure`).not.toContain(
        'role="dialog"',
      );
      expect(source, `${path}: the toggle claims no dialog popup`).not.toContain("aria-haspopup");
    }
  });

  test("the toggle is a disclosure for the picker group, and focus returns to it on close", () => {
    const toolbarPath = "apps/web/src/ActionToolbar.tsx";
    const toolbar = stripComments(read(toolbarPath), toolbarPath);
    expect(toolbar, "the toggle announces its expansion state").toContain(
      "aria-expanded={pickerOpen}",
    );
    expect(toolbar, "the toggle names the region it controls").toContain(
      'aria-controls="domain-picker"',
    );
    expect(toolbar, "closing returns focus to the toggle that never unmounts").toContain(
      "changeToggleRef.current?.focus()",
    );
    expect(toolbar, "Escape closes the expansion").toContain('event.key === "Escape"');

    const pickerPath = "apps/web/src/DomainPicker.tsx";
    const picker = stripComments(read(pickerPath), pickerPath);
    expect(picker, "the expansion is the group the toggle controls").toContain(
      'id="domain-picker"',
    );
    expect(picker, "the expansion is labelled without dialog semantics").toContain('role="group"');
    expect(picker, "opening moves focus to the first option").toContain(
      "firstOptionRef.current?.focus()",
    );
  });
});
