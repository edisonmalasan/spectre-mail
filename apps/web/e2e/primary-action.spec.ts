/**
 * The one filled control on the page, in every state it has.
 *
 * ## What this is the only instrument for
 *
 * `Copy address` is the website's **primary action** and the only control that takes the
 * accent fill. `surface-hierarchy` moved it here from `Replace address` (task 2.4): the page
 * exists to hand a person an address, and the control that completes that job is the one
 * that puts the address where they need it. Until this file, nothing in the repository read
 * that control's colour in a state other than rest — and the gap was not theoretical.
 *
 * **The hover state painted `--ink-on-accent` on `--surface-sunken`**: white on near-white,
 * measured with `packages/ui`'s own contrast function at **1.22:1 in the light scheme and
 * 1.04:1 in the dark one**. A label at 1.22:1 is not dim, it is gone — on the control the
 * page offers as the way forward, at the moment a person is about to press it. Every gate
 * in the repository was green.
 *
 * **Why no gate could have failed.** `pairs.test.ts` holds every pair *declared* in
 * `pairs.ts` to its threshold, and a hover pair was not declared there; the browser tier's
 * sweeps read the served stylesheet and the rest-state DOM. So the arithmetic that would
 * have said `1.22:1` was never asked to run, which is why the repair is this file rather
 * than only the two properties it asserts.
 *
 * ## Why the number is computed rather than written down
 *
 * The assertion calls `meets` and `contrastRatio` from `@spectre-mail/ui` — the same
 * functions `pairs.test.ts` uses — over the colours **Chromium resolved**, converted from
 * `rgb()` to the hex form those functions take. So the figure in a failure message is
 * WCAG's arithmetic over what the browser painted, not a value typed here, and a colour the
 * conversion cannot read throws rather than being compared as though it had been read.
 *
 * ## What it does not establish
 *
 * - **Nothing about how the control looks.** A ratio is not a judgement about emphasis;
 *   no assertion here reads a rendered pixel's colour or position.
 * - **Nothing about a state this page does not have.** The website's primary action has
 *   rest, hover and active, and **no disabled state** — so the label is checked where it
 *   can be reached and nowhere else. The extension's filled control has a `:disabled` state
 *   that `apps/extension/src/styles.css` paints; it is not driven here and not claimed.
 * - **Nothing about the provider.** Every response is a recorded one, served by
 *   `open-mailbox.ts`; only the mailbox's presence matters to this file.
 */

import { expect, test } from "@playwright/test";
import { BODY_TEXT, contrastRatio, meets } from "@spectre-mail/ui";

import { openFreshMailbox } from "./open-mailbox";

/** The filled control's accessible name, which is what a person reads on it. */
const PRIMARY_ACTION_NAME = "Copy address";

/** A foreground/background pair as the browser resolved it, still in `rgb()` form. */
interface ResolvedPair {
  readonly ink: string;
  readonly surface: string;
}

/**
 * `rgb(r, g, b)` — Chromium's computed form — to the `#rrggbb` a contrast function takes.
 *
 * **Throws rather than guessing.** `packages/ui`'s functions reject anything that is not
 * `#rgb` or `#rrggbb`, so an unreadable value already fails; doing it here names the value
 * and the reason in the same error instead of letting a parser upstream decide. A
 * conversion that quietly produced `#000000` from a value it did not understand would
 * report a ratio for a colour nothing painted.
 *
 * Alpha is deliberately **not** handled: every surface and ink in this palette is opaque,
 * and a translucent one would need compositing before any ratio meant anything. Should one
 * ever appear, this throws — which is the honest outcome, because the alternative is a
 * number computed against nothing.
 */
function hexOf(resolved: string): string {
  const parts = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)$/.exec(resolved.trim());
  if (parts === null) {
    throw new Error(`not an opaque rgb() colour, so it cannot be held to a ratio: ${resolved}`);
  }
  return `#${parts
    .slice(1, 4)
    .map((channel) => Number(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

test.describe("the primary action", () => {
  test("paints its label in a readable pair at rest, on hover and while pressed, in both schemes", async ({
    page,
  }) => {
    await openFreshMailbox(page);

    // **Target the in-field button by its own test id, not by role name.** The rebuilt
    // page also has a toolbar pill whose accessible name is `Copy`; a `getByRole` name
    // query is a substring match and would now be ambiguous. The test id names exactly
    // the control this file has always measured, while the name assertion below keeps
    // the accessible-name half honest.
    const primary = page.getByTestId("address-copy");
    await expect(primary).toBeVisible();
    await expect(page.getByRole("button", { name: PRIMARY_ACTION_NAME, exact: true })).toHaveCount(
      1,
    );

    /**
     * The pair, read off the element rather than off the stylesheet.
     *
     * `getComputedStyle` returns the **used** colour, so a token resolved through a media
     * query, a later rule overriding an earlier one, and a shorthand resetting a
     * longhand are all already applied by the time this reads. That is the difference
     * between this instrument and a sweep of authored text.
     */
    const readPair = (): Promise<ResolvedPair> =>
      primary.evaluate((element) => {
        const style = getComputedStyle(element);
        return { ink: style.color, surface: style.backgroundColor };
      });

    for (const scheme of ["light", "dark"] as const) {
      // **Both schemes explicitly, including the one the context already defaults to.**
      // A reading taken under an implicit default is a reading that depends on the
      // machine's own preference, and this palette has two schemes that fail differently.
      await page.emulateMedia({ colorScheme: scheme });

      // **The pointer moves off the control before the rest reading**, because the
      // previous scheme left it hovering: a "rest" pair read under a hover is the
      // defect this file exists for, wearing its own instrument's clothes.
      await page.mouse.move(0, 0);
      const rest = await readPair();

      await primary.hover();

      // **The precondition, adapted to the rebuilt stylesheet.** The page used to
      // repaint the primary action to `--surface-sunken` on hover, so the old
      // precondition required the fill to change; the rebuilt stylesheet then kept
      // `--accent` in both states (`.control--primary:hover:not(:disabled)` restated
      // the same fill). UI audit D3 has since restored the declared empty-on-hover
      // form — the fill empties to `--surface-sunken` and the label returns to
      // `--ink-primary`, inside the `(hover: hover) and (pointer: fine)` gate — so a
      // repaint is required again. What must still be established either way is that
      // the pointer really is over the control, otherwise the "hovered" reading would
      // just be another rest reading.
      await expect
        .poll(() => primary.evaluate((element) => element.matches(":hover")), {
          message: `${scheme}: the pointer must be over the primary action before it is read`,
        })
        .toBe(true);

      const hovered = await readPair();

      /**
       * **The pressed state, and the half a keyboard user meets.**
       *
       * `:active` shares one rule with `:hover` in the repair, for a reason the stylesheet
       * states: an activation from the keyboard fires `:active` **without** `:hover`, so a
       * separate rule that set only the surface would put the label back on a near-white
       * background for exactly the person who cannot see a pointer.
       *
       * **`matches(":active")` is the precondition, not decoration.** The pressed pair
       * under the repair is the same pair as the hovered one, so without this a press that
       * never registered would leave this loop reading the hover twice and passing on a
       * page whose `:active` state is unreadable.
       */
      await page.mouse.down();
      await expect
        .poll(() => primary.evaluate((element) => element.matches(":active")), {
          message: `${scheme}: pressing the primary action must put it in the :active state`,
        })
        .toBe(true);
      const pressed = await readPair();

      // **Released off the control, so the press does not become a click.** A `mouseup`
      // on the button would activate it, and activating this one creates a second mailbox
      // — a side effect this case has no business causing, in either client.
      await page.mouse.move(0, 0);
      await page.mouse.up();

      for (const [state, pair] of [
        ["at rest", rest],
        ["hovered", hovered],
        ["pressed", pressed],
      ] as const) {
        expect(
          meets(hexOf(pair.ink), hexOf(pair.surface), BODY_TEXT),
          `${scheme} / ${state}: the label measures ${contrastRatio(
            hexOf(pair.ink),
            hexOf(pair.surface),
          ).toFixed(2)}:1 as ${pair.ink} on ${pair.surface}`,
        ).toBe(true);
      }
    }
  });

  /**
   * The hover gate, read as Chromium computes it (UI audit D3): the same pointer over
   * the same control repaints under a fine pointer and does not repaint under a touch
   * one, because every hover rule sits inside `@media (hover: hover) and
   * (pointer: fine)`.
   *
   * **Both arms carry their preconditions, because each arm alone can pass vacuously.**
   * The touch arm requires `matches(":hover")` true beside the gate reading false: a
   * pointer that never registered would leave the fill at rest on an ungated stylesheet
   * too. The fine arm requires the gate true and the fill changed, so the touch arm is
   * measuring the gate rather than a hover that never happens anywhere. The reads are
   * relative (rest against hovered), so no colour is typed here; the declaration the
   * repaint paints is held by `tests/architecture/hover-gating.test.ts`.
   */
  test("repaints on hover under a fine pointer and not under a touch one", async ({ browser }) => {
    const readAt = async (page: import("@playwright/test").Page, touch: boolean) => {
      await openFreshMailbox(page);
      const primary = page.getByTestId("address-copy");
      await expect(primary).toBeVisible();

      const rest = await primary.evaluate((element) => getComputedStyle(element).backgroundColor);
      const box = await primary.boundingBox();
      if (box === null) throw new Error("the primary action must have a box to hover");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect
        .poll(() => primary.evaluate((element) => element.matches(":hover")), {
          message: "the pointer must be over the primary action before it is read",
        })
        .toBe(true);
      const gated = await page.evaluate(
        () => matchMedia("(hover: hover) and (pointer: fine)").matches,
      );
      const hovered = await primary.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      return { rest, hovered, gated, touch };
    };

    const arm = async (touch: boolean) => {
      const context = await browser.newContext(
        touch ? { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } } : {},
      );
      try {
        return await readAt(await context.newPage(), touch);
      } finally {
        await context.close();
      }
    };

    const fine = await arm(false);
    expect(fine.gated, "a fine-pointer context reports the hover gate matching").toBe(true);
    expect(
      fine.hovered,
      "a fine-pointer hover repaints the primary fill (the empty-on-hover form)",
    ).not.toBe(fine.rest);

    const touched = await arm(true);
    expect(
      touched.gated,
      "a touch context reports the hover gate not matching — without this the next assertion measures nothing",
    ).toBe(false);
    expect(
      touched.hovered,
      "a touch-context hover leaves the primary fill at rest: no hover paint sticks after a tap",
    ).toBe(touched.rest);
  });
});
