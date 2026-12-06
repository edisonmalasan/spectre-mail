/**
 * The domain picker's inline-expansion behaviour (UI audit D4(b)).
 *
 * ## What this file holds
 *
 * The picker is no longer a `role="dialog"` popover: it expands in flow under the
 * Change toggle, opening moves focus to its first option (Automatic), and every
 * close — choosing, Cancel, Escape, or pressing the toggle again — returns focus
 * to the toggle that never unmounts. These are jsdom assertions about focus and
 * roles; layout (computed position, the push on following content, the touch-target
 * height) belongs to `apps/web/e2e/domain-picker.spec.ts`, which reads a built page.
 *
 * The option order and copy asserted here are the picker's existing copy, unchanged
 * by the restructure: Automatic first, then one `@domain` row per catalog entry.
 *
 * @module
 */

// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UNREPORTED_DOMAIN_PROVENANCE } from "@spectre-mail/core";
import type { Domain } from "@spectre-mail/core";

import { ActionToolbar } from "./ActionToolbar";
import { applyJsdomSuiteBudget } from "./jsdom-suite-budget";

applyJsdomSuiteBudget();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const DOMAIN: Domain = {
  id: "example-1",
  name: "example.org",
  provider: "guerrilla",
  active: true,
  expiresAt: null,
  provenance: UNREPORTED_DOMAIN_PROVENANCE,
};

/** Render the toolbar with recording handlers; `changing` stays off unless asked. */
function renderToolbar(over: { readonly changing?: boolean } = {}): {
  readonly onChange: ReturnType<typeof vi.fn>;
} {
  const onChange = vi.fn();
  render(
    <ActionToolbar
      onCopy={vi.fn()}
      onRefresh={vi.fn()}
      onChange={onChange}
      onDelete={vi.fn()}
      changing={over.changing ?? false}
      domains={[DOMAIN]}
    />,
  );
  return { onChange };
}

/** The Change toggle, by the test id the page already exposes. */
function toggle(): HTMLElement {
  return screen.getByTestId("toolbar-change");
}

/** Open the picker the way a person does: press the toggle. */
function openPicker(): void {
  fireEvent.click(toggle());
}

describe("the domain picker as inline expansion", () => {
  it("starts closed, announces a disclosure toggle, and carries no dialog", () => {
    renderToolbar();

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(toggle().getAttribute("aria-haspopup")).toBeNull();
    expect(toggle().getAttribute("aria-controls")).toBe("domain-picker");
  });

  it("opens in flow as a labelled group with Automatic first, and focuses it", () => {
    renderToolbar();
    openPicker();

    const group = screen.getByRole("group", { name: "Choose an address domain" });
    expect(group.id).toBe("domain-picker");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");

    // Automatic is the first option and takes focus on open; the catalog row follows.
    const automatic = screen.getByRole("button", { name: /Automatic/i });
    expect(document.activeElement).toBe(automatic);
    expect(screen.getByRole("button", { name: "@example.org" })).toBeTruthy();

    // **The negative control for the focus claim.** Focus sitting on the toggle
    // before opening is what makes "moved to the first option" a move at all.
    expect(document.activeElement).not.toBe(toggle());
  });

  it("Escape closes the picker and returns focus to the toggle", () => {
    const { onChange } = renderToolbar();
    openPicker();
    const automatic = screen.getByRole("button", { name: /Automatic/i });
    expect(document.activeElement).toBe(automatic);

    fireEvent.keyDown(automatic, { key: "Escape" });

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("choosing Automatic closes, returns focus to the toggle, and changes once", () => {
    const { onChange } = renderToolbar();
    openPicker();

    fireEvent.click(screen.getByRole("button", { name: /Automatic/i }));

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(document.activeElement).toBe(toggle());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]).toEqual([]);
  });

  it("choosing a domain closes, returns focus to the toggle, and passes that domain", () => {
    const { onChange } = renderToolbar();
    openPicker();

    fireEvent.click(screen.getByRole("button", { name: "@example.org" }));

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(document.activeElement).toBe(toggle());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toBe(DOMAIN);
  });

  it("Cancel closes and returns focus to the toggle without changing", () => {
    const { onChange } = renderToolbar();
    openPicker();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(document.activeElement).toBe(toggle());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("pressing the toggle again closes and leaves focus on the toggle", () => {
    const { onChange } = renderToolbar();
    openPicker();
    // Focus is on the first option after opening; a second press of the toggle
    // (a click, or Tab back then Enter) closes and focus ends on the toggle.
    expect(document.activeElement).not.toBe(toggle());

    fireEvent.click(toggle());

    expect(screen.queryByRole("button", { name: /Automatic/i })).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the busy behaviour: while changing, the toggle is disabled and busy", () => {
    renderToolbar({ changing: true });

    expect(toggle()).toHaveProperty("disabled", true);
    expect(toggle().getAttribute("aria-busy")).toBe("true");
  });
});
