/**
 * Busy versus quiet disabled, and the failure regions' heading type (UI audit D7/R7).
 *
 * ## The classification this file holds
 *
 * A control disabled because a request it started is still outstanding is **busy**:
 * the progress cursor, and `aria-busy` carrying the same state to assistive
 * technology. A control disabled because it is simply not actionable right now is
 * **quiet**: the declared disabled paint under the `not-allowed` cursor, and no
 * `aria-busy`. One `:disabled` rule serving both states conflated them — in the
 * extension every in-flight control (creating, changing, sending, copying,
 * removing) wore the quiet cursor, and on the website `.control:disabled` filled
 * sunken where DESIGN.md's declared disabled form fills raised.
 *
 * The separation is by state, carried on the control itself: the busy rules below
 * select `:disabled[aria-busy="true"]`, so the attribute and the treatment cannot
 * disagree about which one a control is in. The busy sites asserted in source are
 * the website toolbar's Change (already carrying `aria-busy`), the extension
 * popup's create control and domain rows, the panel's create control and its two
 * removal controls, and the message surface's fill and clipboard controls. The
 * one quiet site — the popup's inbox check, disabled with no mailbox to check —
 * carries no `aria-busy`. Controls that are never disabled in any state (the
 * website's picker options and copy controls, the extension's domain toggles,
 * which stage 5 deliberately left operable while busy) have no site here to hold.
 *
 * The paint both rules redeclare is the declared disabled pair — `--ink-muted` on
 * `--surface-raised` for `.control`, held at the body threshold in `pairs.ts` —
 * because a rule that declared only a cursor would let a primary variant's accent
 * fill survive underneath it, the defect `boundaries.test.ts` already holds for
 * the quiet rule. The website toolbar keeps its own resting paint (muted ink on
 * the sunken fill, also a declared pair) because that strip sits on the raised
 * surface a raised fill would vanish into; its separation is the cursor and the
 * attribute, like the controls'.
 *
 * ## Failure-region headings, and the danger ink split by surface
 *
 * `.region--alert`'s h2s and the message findings' h4s rendered at UA-default size
 * and weight (700, outside the declared 400/500/600 scale). They now declare a
 * token step and the 600 heading weight (`--weight-bold` is 600 in `tokens.ts`).
 *
 * The heading rules declare **no colour** — the ink is inherited from the region,
 * and which failure ink the region carries depends on the surface it renders on,
 * asserted below in both directions. The hero failure regions render on
 * `--surface-console`, where `--ink-danger` measures 2.16:1 in the light scheme
 * (below even the large-text threshold, measured with this package's own contrast
 * function, 2026-12-06); they therefore take `--ink-danger-on-console`, declared
 * in both schemes at the dark scheme's `--ink-danger` value and registered in
 * `pairs.ts` at the body threshold (6.88:1 in both). The inbox's failure region
 * renders on `--surface-raised`, where `--ink-danger` already passes and is
 * unchanged. A mistake in either direction — console ink on the raised panel, or
 * light-surface ink on the console — is a red case here.
 *
 * ## The shadow sheet is a gate only
 *
 * The in-page control's one disabled state is its pending create, already styled
 * `cursor: progress` and already carrying `aria-busy` from `setPending` — the
 * busy form, shipped before this change. This file asserts that rule survives;
 * it does not touch the sheet's generated colours.
 *
 * ## What this file does not assert
 *
 * Any rendered pixel or computed style: that a busy control in Chromium actually
 * resolves the progress cursor belongs to the browser tiers. This file asserts
 * the declaration shape and the attribute pairing, in the manner of
 * `hover-gating.test.ts`.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { SHADOW_STYLES } from "../../apps/extension/src/content-script/affordance";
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

/** One rule the brace walk recovered: its selector text and own declarations. */
interface Rule {
  readonly selector: string;
  readonly declarations: ReadonlyMap<string, string>;
}

/** Every rule in a comment-stripped stylesheet, found by walking braces — `hover-gating.test.ts`'s reader. */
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

/** The sheets under test, comment-stripped once for every case to read. */
const WEBSITE_CSS = stripComments(read("apps/web/src/styles.css"), "apps/web/src/styles.css");
const EXTENSION_CSS = stripComments(
  read("apps/extension/src/styles.css"),
  "apps/extension/src/styles.css",
);

/** Count the non-overlapping occurrences of one exact string. */
function occurrencesOf(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe("busy versus quiet disabled", () => {
  test("the reader separates a busy rule from a quiet one before either is trusted", () => {
    const fixture =
      ".quiet:disabled { cursor: not-allowed; }\n" +
      '.busy:disabled[aria-busy="true"] { cursor: progress; }\n';
    const rules = rulesOf(fixture);

    expect(
      selectorsOf(ruleOf(rules, "fixture", ".quiet:disabled")).length,
      "fixture: the quiet selector is read whole",
    ).toBe(1);
    expect(
      ruleOf(rules, "fixture", '.busy:disabled[aria-busy="true"]').declarations.get("cursor"),
      "fixture: the busy selector is read whole, attribute included",
    ).toBe("progress");
  });

  test("the website's .control carries the quiet declared paint and the busy progress cursor", () => {
    const rules = rulesOf(WEBSITE_CSS);

    const quiet = ruleOf(rules, "website", ".control:disabled");
    expect(quiet.declarations.get("cursor"), "website: quiet .control shows not-allowed").toBe(
      "not-allowed",
    );
    expect(
      quiet.declarations.get("background-color"),
      "website: quiet .control fills to the declared --surface-raised, not sunken",
    ).toBe("var(--surface-raised)");
    expect(quiet.declarations.get("color"), "website: quiet .control label is --ink-muted").toBe(
      "var(--ink-muted)",
    );
    expect(
      quiet.declarations.get("border-color"),
      "website: quiet .control boundary is --line-subtle, whatever the variant",
    ).toBe("var(--line-subtle)");

    const busy = ruleOf(rules, "website", '.control:disabled[aria-busy="true"]');
    expect(busy.declarations.get("cursor"), "website: busy .control shows progress").toBe(
      "progress",
    );
    expect(
      busy.declarations.get("background-color"),
      "website: busy .control redeclares the measured fill rather than inheriting a variant's",
    ).toBe("var(--surface-raised)");
    expect(busy.declarations.get("color"), "website: busy .control redeclares its ink").toBe(
      "var(--ink-muted)",
    );
  });

  test("the website's toolbar button separates busy from quiet by state", () => {
    const rules = rulesOf(WEBSITE_CSS);

    const quiet = ruleOf(rules, "website", ".toolbar__button:disabled");
    expect(
      quiet.declarations.get("cursor"),
      "website: a merely-disabled toolbar button shows not-allowed",
    ).toBe("not-allowed");

    const busy = ruleOf(rules, "website", '.toolbar__button:disabled[aria-busy="true"]');
    expect(busy.declarations.get("cursor"), "website: the busy toolbar button shows progress").toBe(
      "progress",
    );
    expect(
      busy.declarations.get("background-color"),
      "website: the busy toolbar button keeps its declared muted-on-sunken pair",
    ).toBe("var(--surface-sunken)");
    expect(busy.declarations.get("color"), "website: the busy toolbar label is --ink-muted").toBe(
      "var(--ink-muted)",
    );
  });

  test("the extension's .control carries the quiet declared paint and the busy progress cursor", () => {
    const rules = rulesOf(EXTENSION_CSS);

    const quiet = ruleOf(rules, "extension", ".control:disabled");
    expect(quiet.declarations.get("cursor"), "extension: quiet .control shows not-allowed").toBe(
      "not-allowed",
    );
    expect(
      quiet.declarations.get("background"),
      "extension: quiet .control fills to --surface-raised",
    ).toBe("var(--surface-raised)");

    const busy = ruleOf(rules, "extension", '.control:disabled[aria-busy="true"]');
    expect(busy.declarations.get("cursor"), "extension: busy .control shows progress").toBe(
      "progress",
    );
    expect(
      busy.declarations.get("color"),
      "extension: busy .control redeclares its ink rather than inheriting the primary's",
    ).toBe("var(--ink-muted)");
    expect(
      busy.declarations.get("background"),
      "extension: busy .control redeclares the measured fill",
    ).toBe("var(--surface-raised)");
    expect(
      busy.declarations.get("border-color"),
      "extension: busy .control boundary is --line-subtle, not the accent",
    ).toBe("var(--line-subtle)");
  });

  test("the shadow sheet's one disabled state is already the busy form", () => {
    const rules = rulesOf(SHADOW_STYLES);
    const disabled = ruleOf(rules, "shadow sheet", "button[disabled]");
    expect(
      disabled.declarations.get("cursor"),
      "shadow sheet: the pending control shows the progress cursor",
    ).toBe("progress");
  });

  test("every busy site carries aria-busy bound to the state that disables it, and the quiet site carries none", () => {
    const sources: readonly (readonly [string, string, number])[] = [
      ["apps/web/src/ActionToolbar.tsx", "apps/web/src/ActionToolbar.tsx", 1],
      ["apps/extension/src/Popup.tsx", "apps/extension/src/Popup.tsx", 3],
      ["apps/extension/src/Panel.tsx", "apps/extension/src/Panel.tsx", 3],
      ["apps/extension/src/MessageSurface.tsx", "apps/extension/src/MessageSurface.tsx", 3],
    ];

    for (const [path, label, expected] of sources) {
      const source = stripComments(read(path), path);
      expect(
        occurrencesOf(source, "aria-busy={"),
        `${label}: ${expected} busy site(s) carry aria-busy bound to their state — a busy control without it, or a quiet one with it, changes this count. The boot screens' string form on <main> is a region's busy state, not a control's, and is not counted here`,
      ).toBe(expected);
    }

    // The pairing, not only the count: each busy `disabled` is followed immediately
    // by `aria-busy` bound to the same expression, so the attribute cannot name a
    // different state from the one that disabled the control.
    const pairings: readonly (readonly [string, string])[] = [
      ["apps/web/src/ActionToolbar.tsx", "disabled={changing}\n          aria-busy={changing}"],
      [
        "apps/extension/src/Popup.tsx",
        'disabled={state.kind === "creating"}\n            aria-busy={state.kind === "creating"}',
      ],
      ["apps/extension/src/Popup.tsx", "disabled={disabled}\n        aria-busy={disabled}"],
      ["apps/extension/src/Panel.tsx", "disabled={creating}\n          aria-busy={creating}"],
      [
        "apps/extension/src/Panel.tsx",
        'disabled={removal.kind === "working"}\n                aria-busy={removal.kind === "working"}',
      ],
      [
        "apps/extension/src/MessageSurface.tsx",
        'disabled={fill.kind === "sending"}\n              aria-busy={fill.kind === "sending"}',
      ],
      [
        "apps/extension/src/MessageSurface.tsx",
        "disabled={clipboard.busyOf(code.value)}\n                aria-busy={clipboard.busyOf(code.value)}",
      ],
      [
        "apps/extension/src/MessageSurface.tsx",
        "disabled={labels.busyOf(link.url)}\n                aria-busy={labels.busyOf(link.url)}",
      ],
    ];

    for (const [path, pairing] of pairings) {
      const source = stripComments(read(path), path);
      expect(
        occurrencesOf(source, pairing),
        `${path}: the busy pairing ${JSON.stringify(pairing)} is present`,
      ).toBeGreaterThan(0);
    }

    // The quiet site: the popup's inbox check, disabled when there is no mailbox
    // to check. No `aria-busy` may appear on that element — it is not actionable,
    // and calling it busy would claim a request is outstanding.
    const popup = stripComments(
      read("apps/extension/src/Popup.tsx"),
      "apps/extension/src/Popup.tsx",
    );
    const quietAt = popup.indexOf("disabled={mailbox === null}");
    expect(quietAt, "popup: the quiet inbox-check site is present").toBeGreaterThan(-1);
    const element = popup.slice(quietAt, popup.indexOf(">", quietAt));
    expect(
      element.includes("aria-busy"),
      "popup: the merely-disabled inbox check carries no aria-busy",
    ).toBe(false);
  });
});

describe("failure-region heading type", () => {
  test("the website's failure headings declare a token step and the 600 heading weight", () => {
    const rules = rulesOf(WEBSITE_CSS);

    const alert = ruleOf(rules, "website", ".region--alert > h2");
    expect(
      alert.declarations.get("font-size"),
      "website: a failure heading takes the declared --type-xl step, not the UA default",
    ).toBe("var(--type-xl)");
    expect(
      alert.declarations.get("font-weight"),
      "website: a failure heading takes --weight-bold (600), not the UA 700",
    ).toBe("var(--weight-bold)");
    expect(
      alert.declarations.get("color"),
      "website: the failure heading itself declares no colour — the ink is inherited from its region, so the surface decides it",
    ).toBeUndefined();

    // **The surface decides the failure ink, in both directions.** A hero region
    // wearing `--ink-danger` would be 2.16:1 in the light scheme; the inbox region
    // wearing the console ink on its raised panel would fail the other way.
    const heroAlert = ruleOf(rules, "website", ".hero .region--alert");
    expect(
      heroAlert.declarations.get("color"),
      "website: a failure region on the console takes --ink-danger-on-console, the registered pair",
    ).toBe("var(--ink-danger-on-console)");

    const inboxAlert = ruleOf(rules, "website", ".region--alert");
    expect(
      inboxAlert.declarations.get("color"),
      "website: a failure region off the console keeps --ink-danger, unchanged",
    ).toBe("var(--ink-danger)");

    const warning = ruleOf(rules, "website", ".hero__warning");
    expect(
      warning.declarations.get("color"),
      "website: the hero warning, also failure text on the console, takes --ink-danger-on-console",
    ).toBe("var(--ink-danger-on-console)");

    const finding = ruleOf(rules, "website", ".finding > h4");
    expect(
      finding.declarations.get("font-size"),
      "website: a finding heading takes the declared --type-base step, not the UA default",
    ).toBe("var(--type-base)");
    expect(
      finding.declarations.get("font-weight"),
      "website: a finding heading takes --weight-bold (600), not the UA 700",
    ).toBe("var(--weight-bold)");
  });
});
