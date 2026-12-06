/**
 * The domain picker in a built page: inline expansion, measured (UI audit D4(b)).
 *
 * ## What this file establishes
 *
 * - the picker is **in flow**: its computed position is `static`, there is no
 *   `role="dialog"`, and the inbox section below the toolbar moves down by the
 *   picker's own height when it opens — following content pushed, never overlaid;
 * - **focus**: opening puts focus on the first option (Automatic), Tab reaches the
 *   next control in DOM order, and Escape, Cancel, and pressing the toggle again
 *   each close the picker with focus back on the Change toggle;
 * - **touch target**: the first option's rendered height meets the minimum the
 *   stylesheet declares through `--space-7`, read from the box Chromium lays out.
 *
 * Choosing an option is asserted in `surface-hierarchy.spec.ts` (it reaches the
 * provider) and in `DomainPicker.test.tsx` (focus returns to the toggle). It is
 * deliberately not focus-asserted here: a real choose starts a replace, which
 * disables the toggle while busy (the preserved D7 treatment), and a browser drops
 * focus from a control that becomes disabled — no focus call can land on a disabled
 * toggle, so that arm belongs to the unit tier where the toggle stays enabled.
 *
 * @module
 */

import { expect, test } from "@playwright/test";

import { openFreshMailbox } from "./open-mailbox";

/** The element holding DOM focus, as its test id or its visible text. */
async function focusedName(page: import("@playwright/test").Page): Promise<string> {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (active === null) return "(none)";
    return active.getAttribute("data-testid") ?? active.textContent?.trim() ?? active.tagName;
  });
}

test.describe("the domain picker as inline expansion", () => {
  test("opens in flow, pushes the inbox down, focuses its first option, and meets its target height", async ({
    page,
  }) => {
    await openFreshMailbox(page);
    const toggle = page.getByTestId("toolbar-change");
    await expect(toggle).toBeVisible();

    const inbox = page.locator(".inbox-section");
    const inboxBefore = await inbox.boundingBox();
    expect(inboxBefore, "the inbox section below the toolbar must be measurable").not.toBeNull();

    await toggle.click();

    const picker = page.locator(".domain-picker");
    await expect(picker).toBeVisible();
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveAttribute("aria-controls", "domain-picker");
    expect(await toggle.getAttribute("aria-haspopup")).toBeNull();

    const reading = await picker.evaluate((element) => ({
      position: getComputedStyle(element).position,
    }));
    expect(reading.position, "the picker is in normal flow, not positioned over the page").toBe(
      "static",
    );

    // **Following content is pushed, measured against the picker's own height.**
    // An absolutely-positioned panel would leave the inbox where it was.
    const pickerBox = await picker.boundingBox();
    const inboxAfter = await inbox.boundingBox();
    expect(pickerBox, "the open picker must have a box").not.toBeNull();
    expect(inboxAfter?.y, "opening the picker pushed the following content down").toBeGreaterThan(
      (inboxBefore?.y ?? 0) + (pickerBox?.height ?? 0) / 2,
    );

    // **Focus lands on the first option.** Automatic is first in every shape of
    // this list, and it is the only option this browser can serve.
    await expect
      .poll(() => focusedName(page), { message: "opening must focus the first option" })
      .toMatch(/Automatic/);

    // **The touch target.** Read off the laid-out box, against the 44px floor the
    // declared `--space-7` step (3rem) exists to reach.
    const automatic = page.getByRole("button", { name: /Automatic/i });
    const box = await automatic.boundingBox();
    expect(box, "the first option must have a box").not.toBeNull();
    expect(
      box?.height,
      "the first option meets the token minimum block size (at least 44px)",
    ).toBeGreaterThanOrEqual(44);

    // **Tab walks in DOM order.** With no catalog domains to serve, the next
    // focusable control after Automatic is Cancel.
    await page.keyboard.press("Tab");
    await expect
      .poll(() => focusedName(page), { message: "Tab must reach the next control in DOM order" })
      .toBe("Cancel");
  });

  test("Escape, Cancel, and the toggle again each close it with focus back on the toggle", async ({
    page,
  }) => {
    await openFreshMailbox(page);
    const toggle = page.getByTestId("toolbar-change");
    // **The toggle is named once, by test id.** The button's accessible name is
    // `Change`/`Changing…`, and the focus reader below reports the test id, so
    // the return is asserted on identity rather than on a name that changes.
    const toggleName = "toolbar-change";

    const reopen = async (): Promise<void> => {
      await toggle.click();
      await expect(page.locator(".domain-picker")).toBeVisible();
      await expect
        .poll(() => focusedName(page), { message: "reopening must focus the first option" })
        .toMatch(/Automatic/);
    };

    await reopen();
    await page.keyboard.press("Escape");
    await expect(page.locator(".domain-picker")).toHaveCount(0);
    await expect
      .poll(() => focusedName(page), { message: "Escape must return focus to the toggle" })
      .toBe(toggleName);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await reopen();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator(".domain-picker")).toHaveCount(0);
    await expect
      .poll(() => focusedName(page), { message: "Cancel must return focus to the toggle" })
      .toBe(toggleName);

    await reopen();
    await toggle.click();
    await expect(page.locator(".domain-picker")).toHaveCount(0);
    await expect
      .poll(() => focusedName(page), { message: "toggling closed must leave focus on the toggle" })
      .toBe(toggleName);
  });
});
