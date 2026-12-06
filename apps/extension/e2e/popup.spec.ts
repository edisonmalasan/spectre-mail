/**
 * The popup, in a real Chromium, as an extension page.
 *
 * ## What this is the only instrument for
 *
 * Four things about this client cannot be checked anywhere else, and each is a fact
 * about **the extension context** rather than about the code:
 *
 * 1. **`chrome.storage.local` really persists.** jsdom has no `chrome` at all, so the
 *    website's IndexedDB work is only observable in a browser because IndexedDB is a DOM
 *    API. `chrome.storage` exists only inside an extension, so the same applies with more
 *    force: this suite reads back through the platform's own API rather than through the
 *    adapter, which is what distinguishes "the adapter round-tripped" from "the platform
 *    kept it".
 * 2. **The popup runs at a `chrome-extension://` origin**, which is not `http://` and is
 *    where every extension-specific difference shows up.
 * 3. **The built stylesheet** is what Chromium loaded, so the literal sweep reads shipped
 *    output rather than a source file.
 * 4. **The popup needs no web server**, and that is why this tier's config has none.
 *
 * ## What it does not establish, and the list is the point
 *
 * - **Nothing about a live provider.** Every response is a recorded one; see
 *   `recorded-provider.ts`. * - **Nothing about how the popup looks.** No assertion here reads a rendered pixel's
 *   colour or position. The stylesheet sweep reads text, and the contrast requirement is
 *   `packages/ui`'s arithmetic over two hex values. Whether a 22rem popup reads as
 *   balanced is a human judgement and no gate in this repository stands in for it.
 * - **Nothing about Firefox or WebKit.** Neither loads an extension.
 * - **Nothing about the service worker surviving**, which `measurement.spec.ts` measures
 *   and this file does not assume.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";
import {
  EXTENSION_MAILBOXES_KEY,
  readStoredMailboxCollection,
  SPECTRE_ENVELOPE_VERSION,
} from "@spectre-mail/storage";
import type { CDPSession, Page } from "@playwright/test";

import { INBOX_POLL_CEILING_MS } from "@spectre-mail/mailbox";
import { BODY_TEXT, contrastRatio, meets } from "@spectre-mail/ui";

import { launchExtension } from "./launch-extension";
import type { LaunchedExtension } from "./launch-extension";
import { recordProviderTraffic, FIXTURE_IDS } from "./recorded-provider";
import type { ProviderTraffic } from "./recorded-provider";
import { declared, pxOf, rgbOf } from "./resolved-tokens";
import { servedStylesheet, stripGeneratedTokenBlocks } from "./served-stylesheet";
import { clearStoredMailbox, readSingularRecord } from "./helpers/stored-mailbox";
import { waitForTheArmingThenDisarm } from "./helpers/background-state";

let extension: LaunchedExtension;
let traffic: ProviderTraffic;

test.beforeAll(async () => {
  extension = await launchExtension();
});

test.afterAll(async () => {
  await extension?.close();
});

/**
 * Open the popup at the extension's own origin, with recorded provider traffic.
 *
 * ## Storage is cleared first, and that is a precondition rather than hygiene
 *
 * `chrome.storage.local` is scoped to the **profile**, and one profile is shared by every
 * spec in this file — so without this the second spec finds the mailbox the first one
 * created and shows the address section instead of the create action. That was observed:
 * `openPopup` timed out waiting for "Create an address" in four specs at once.
 *
 * The failure is worth recording rather than only fixing, because **it is the product's
 * persistence working correctly** and it silently reorders the suite: without the reset,
 * which specs pass depends on which ran first. The website's tier gets per-spec context
 * isolation from Playwright for free; an extension's `chrome.storage` survives a new
 * context in the same profile, so it has to be cleared deliberately.
 */
async function openPopup(options: Parameters<typeof recordProviderTraffic>[1] = {}): Promise<Page> {
  traffic = await recordProviderTraffic(extension.context, options);
  await clearStoredMailbox(extension);

  const page = await extension.context.newPage();
  await page.goto(`chrome-extension://${extension.extensionId}/popup.html`);
  // **The boot read is the popup's first act**, so waiting for the create action is
  // waiting for storage to have answered. Anything that would let this settle before
  // the read finished would let a spec read the popup mid-boot.
  await expect(page.getByRole("button", { name: "Create an address" })).toBeVisible();
  return page;
}

test.describe("the popup as an extension page", () => {
  test("names the provider it will reach and offers no way to change it", async () => {
    const page = await openPopup();

    // **Named before it is used**, because this client reaches two providers and the
    // one thing a user must not be misled about is which one will actually be asked.
    await expect(page.getByRole("heading", { name: "Asking Mail.tm first" })).toBeVisible();

    // **No selector, asserted as an absence.** A control over two reachable options
    // could act here in a way it could not on the website — so the reason it is absent
    // is not "one option cannot act" but that choosing is a disclosure at this
    // milestone, not a user action.
    await expect(page.getByRole("combobox")).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
  });

  test("creates a mailbox and reports the provider that actually served it", async () => {
    const page = await openPopup();

    await page.getByRole("button", { name: "Create an address" }).click();

    // **The provider is named by the one that *served*, not the one that was preferred.**
    // That distinction is the whole point of `provider-abstraction`'s requirement that a
    // fallback cannot masquerade as the primary.
    //
    // **The heading is read at the address region's own node, and that is a repair this
    // change's falsification pass forced.** The first form of this line was
    // `getByRole("heading", { name: "Mail.tm" })`, and Playwright matches `name` as a
    // **substring** by default — while the create region's own name is *"Asking Mail.tm
    // first"*, which is on screen at the instant the assertion starts and unmounts a moment
    // later. So the case was satisfied by a region that is not the address region, and it
    // stayed **green** with `#address-heading` mutated back to the identifier `mailtm`.
    // Measured, not suspected: arm A11 of `tasks.md` 6.5, and it is the shape this
    // repository has recorded more than any other — an assertion satisfied by text that is
    // not the text it names.
    const heading = page.locator("#address-heading");
    await expect(heading).toBeVisible();
    await expect(
      heading,
      "the address region is named by the provider's identifier, not by the provider",
    ).toHaveText("Mail.tm");

    // **And no region name on this surface spells the identifier at all**, which is the half
    // a region-scoped assertion cannot hold: a *second* region could name the provider the
    // old way, and every other line in this case would still pass.
    expect(
      await page
        .locator("h2")
        .evaluateAll((nodes) => nodes.map((node) => (node.textContent ?? "").trim())),
      "a region name still spells the provider's identifier",
    ).not.toContain("mailtm");

    // **The address's domain comes from the recorded `/domains` response, and the local
    // part does not.** An earlier draft of this spec asserted a fixed
    // `ghost83@uberip.com` and failed twice with two different addresses
    // (`9j3k4qkdcscx@uberip.com`, `vt76ijfnw2z5@uberip.com`) — because Mail.tm's adapter
    // **generates the local part itself** from the `randomToken` the extension supplies,
    // and the account-creation response only echoes it back. Asserting the whole address
    // would have been asserting that the adapter ignores its own randomness.
    //
    // So: the domain is the recorded one, the local part is present and non-empty, and
    // the extension — not a fixed string — is what chose it.
    const address = (await page.locator(".popup__address").textContent()) ?? "";
    expect(address).toMatch(/^[a-z0-9]{8,}@uberip\.com$/);

    // **And the fallback was never contacted**, which is a different claim from the one
    // above: a client that speculatively called both would show the same heading.
    expect(traffic.requested.some((url) => url.includes("guerrillamail"))).toBe(false);
  });

  test("persists the mailbox through chrome.storage, read back by the platform", async () => {
    const page = await openPopup();
    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);
    const shown = (await page.locator(".popup__address").textContent()) ?? "";
    // **Polled, not read once.** The first version of this test waited for the address to
    // appear and then read storage - and got `{}`. **The address renders from the
    // session's state, which is published before the write has resolved**, so waiting
    // for the address is not waiting for the write. It is the fifth recorded instance of
    // a precondition weaker than the property it measures, and in the direction this
    // repository cares about: it does not fail, it measures too early.
    //
    // Polling for the record itself is the wait that matches the claim.
    //
    // **The key is the shared constant and no longer a literal.** `site-associations` moved this
    // client's creations out of the singular record and into the collection, and the first
    // version of the repair here still spelled `"current"` - so the case reported that nothing
    // had been written while the popup had written exactly what it always had, somewhere else.
    // **A spec that names a record's key holds a second copy of the product's own choice, and
    // this is the second time this suite paid for one** - the first was a provider address this
    // repository invented rather than the one its recorded provider answered.
    await expect
      .poll(async () =>
        extension.worker.evaluate(async (key) => {
          const area = (
            globalThis as unknown as {
              chrome: {
                storage: { local: { get(key: string): Promise<Record<string, unknown>> } };
              };
            }
          ).chrome.storage.local;
          const found = await area.get(key);
          const record = found[key] as { version?: number } | undefined;
          return record?.version;
        }, EXTENSION_MAILBOXES_KEY),
      )
      .toBe(SPECTRE_ENVELOPE_VERSION);
    // **Read through the platform's own API, not through the adapter.** Reading it
    // through `createChromeMailboxes` would only prove the adapter round-tripped, and this
    // is the claim that the *platform* kept it - which is the claim the website's browser
    // tier makes about IndexedDB and the reason this suite exists at all.
    const stored = await extension.worker.evaluate(async (key) => {
      const area = (
        globalThis as unknown as {
          chrome: { storage: { local: { get(key: string): Promise<Record<string, unknown>> } } };
        }
      ).chrome.storage.local;
      return area.get(key);
    }, EXTENSION_MAILBOXES_KEY);

    // **Narrowed by the shared reader, and that is the point of the narrowing being shared.**
    // `record.ts` is shared between both adapters precisely so a record one platform wrote is
    // readable by either, and this is where that is observable. Hand-reading the envelope here
    // would assert this build's own idea of its own shape; narrowing it asserts the address is
    // there in the sense every reader in this workspace means - and it is the reader that knows
    // which member of the envelope holds the mailboxes, which the first version of this case
    // guessed and got wrong.
    const held = readStoredMailboxCollection(stored[EXTENSION_MAILBOXES_KEY]);
    expect(held).not.toBeNull();

    // **The stored address is the one on screen**, which is the round-trip claim.
    expect(held).toHaveLength(1);
    expect(held?.[0]?.address).toBe(shown);
    expect(held?.[0]?.provider).toBe("mailtm");

    // **And the singular record was not written at all**, which is the other half of this change
    // and the claim the boundary rule cannot make. A client that wrote both would pass every
    // assertion above while leaving a device with two answers to "what does this browser hold".
    expect(await readSingularRecord(extension)).toBeNull();
  });

  test("falls back to Guerrilla Mail and names it, not the provider it preferred", async () => {
    const page = await openPopup({ mailTmUnavailable: true });

    await page.getByRole("button", { name: "Create an address" }).click();

    // **The requirement's own words as a browser assertion.** Mail.tm answered 503 and
    // Guerrilla Mail served the mailbox; a popup that kept showing "Asking Mail.tm
    // first" over a Guerrilla address would be telling the user their mail lives at a
    // provider that never answered.
    //
    // **The address is `FIXTURE_IDS`, not a string this file chose** — and that is a
    // correction rather than a detail. The previous version of this spec asserted
    // `shadow@sharklasers.com`, a value its own recorded-provider module had invented, so
    // the assertion proved the popup echoed a fixture this repository wrote rather than
    // proving it reported a provider's answer. The tier now imports the measured
    // fixtures by name, and the measured Guerrilla Mail address is a different string.
    await expect(page.locator(".popup__address")).toHaveText(FIXTURE_IDS.guerrilla.address);
    await expect(page.getByRole("heading", { name: "Guerrilla Mail" })).toBeVisible();

    // **Both were tried, in the declared order.**
    const mailtmIndex = traffic.requested.findIndex((url) => url.includes("api.mail.tm"));
    const guerrillaIndex = traffic.requested.findIndex((url) => url.includes("guerrillamail"));
    expect(mailtmIndex).toBeGreaterThanOrEqual(0);
    expect(guerrillaIndex).toBeGreaterThan(mailtmIndex);
  });

  test("answers a user-asked inbox check, and only when asked", async () => {
    const page = await openPopup();
    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);

    /**
     * **The background check is disarmed here, and the claim below is about the popup's own
     * cadence rather than about the extension having no schedule.**
     *
     * **The press above is what arms it.** `incoming-mail-notification` made the popup ask the worker
     * to reconcile after its own write (`design.md` D14), so this case arms a 5 000 ms alarm and then
     * measured a fixed 1 500 ms window for the absence of any request — **a 3.5 s margin on a negative
     * assertion whose clock the product owns.** That is the recorded weak precondition, and
     * `in-page-fill.spec.ts` has already been caught by its weaker form of it: a full-suite run
     * failed there with `Expected: 1, Received: 3`, and the failing case's own **12.5 s** duration
     * against a 5 000 ms period is what identified the cause.
     *
     * **So the window is not lengthened; the subject is isolated.** `background-check.spec.ts` is
     * where the alarm is what is under test, and disarming here says *which* poll this case is about
     * rather than making the window large enough to hide the other one. The other cases in this file
     * assert nothing a wake could change — a wake requests `api.mail.tm`, which is scripted here —
     * so this is the only place in the file the disarm belongs.
     *
     * **And the disarm waits for the arming rather than racing it**, for the reason
     * `helpers/background-state.ts` records at length and at the cost of a thirty-run block. The
     * address on screen means `session.open()` published `ready`, which is *before* this press asks
     * the worker to arm; a clear issued now clears nothing and the worker arms afterwards.
     */
    await waitForTheArmingThenDisarm(extension, INBOX_POLL_CEILING_MS);

    // **Before any check, the count is an answer about nothing and says so.**
    await expect(page.getByText("No mail has arrived.")).toBeVisible();
    const requestsBefore = traffic.requested.length;

    // **Nothing polled on its own while the popup sat open**, with no alarm armed to do it. This is
    // D1's requirement, asserted in the place it matters: a background check would have shown up here
    // as a provider request nobody asked for.
    await page.waitForTimeout(1_500);
    expect(traffic.requested.length).toBe(requestsBefore);

    await page.getByRole("button", { name: "Check for mail" }).click();

    // **Then a check does reach the provider** — so the assertion above is not merely
    // satisfied by a check control that does nothing, which is the fourth recorded
    // instance of an assertion narrower than the rule it documents.
    await expect.poll(() => traffic.requested.length).toBeGreaterThan(requestsBefore);

    // **And the count is the recorded one, which is not zero.**
    //
    // **This assertion was "No mail has arrived.", and it was wrong twice over.** The
    // recorded listing this tier serves is the measured one from `packages/providers`,
    // and it holds a single message — so an empty-inbox claim was never going to be
    // true of it. Before the fixture change the module transcribed its own *empty*
    // collection, which is what made the claim pass: **the spec had been asserting
    // against a body this repository invented rather than one a provider returned.**
    //
    // Asserting the measured count is the stronger claim. It cannot be satisfied by a
    // stub, it distinguishes a popup that counted from one that always says "nothing",
    // and it fails if the adapter's mapping of the listing ever changes.
    await expect(page.getByText("1 message")).toBeVisible();
  });

  test("requests no origin the tier did not script", async () => {
    const page = await openPopup();
    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);

    // **The strong form of "everything here is recorded".** An extension is precisely
    // the kind of program that could reach somewhere nobody scripted, so the check is
    // that nothing did — and it names the origin rather than counting, because a count
    // cannot be told apart from a check that found nothing to complain about.
    expect(traffic.unscripted, `unscripted origins: ${traffic.unscripted.join(", ")}`).toEqual([]);
  });
});

/**
 * A heading's accessible name, from Chromium's own tree rather than from its text.
 *
 * ## Why the text is not enough, and why `getByRole` is not either
 *
 * Measured on 2026-10-29: **Chromium computes an element's accessible name from the
 * *rendered* text.** A heading whose `text-transform` is `uppercase` is named `READY` in
 * the accessibility tree while its `textContent` stays `Ready` — so a role that
 * transformed its own text would make every region's name disagree with the string the
 * surface says it is.
 *
 * **Playwright's `getByRole("heading", { name })` does not apply the transform.** It
 * matches the untransformed string, which is why the popup's existing
 * `getByRole("heading", { name: "Mail.tm" })` passes on a surface whose heading is
 * painted `MAIL.TM`. Only the platform's own tree can report the difference, and this
 * helper is the one reader in this tier that asks it.
 *
 * `Runtime.evaluate` is asked for the element's handle rather than its value, because
 * `Accessibility.queryAXTree` takes an `objectId`. The heading is then picked out of the
 * returned subtree **by role**, so a wrapper or an ignored node cannot be mistaken for it.
 */
async function axNameOf(cdp: CDPSession, selector: string): Promise<string> {
  const { result } = (await cdp.send("Runtime.evaluate", {
    expression: `document.querySelector(${JSON.stringify(selector)})`,
  })) as { result: { objectId?: string } };

  expect(result.objectId, `the surface must render ${selector}`).toBeTruthy();

  const { nodes } = (await cdp.send("Accessibility.queryAXTree", {
    objectId: result.objectId as string,
  })) as {
    nodes: { role?: { value?: string }; name?: { value?: string }; ignored?: boolean }[];
  };

  const heading = nodes.find((node) => node.ignored !== true && node.role?.value === "heading");

  return heading?.name?.value ?? "";
}

/**
 * The popup's hierarchy, read from the built popup.
 *
 * ## What this file is the only instrument for
 *
 * `surface-hierarchy` declared a ninth type role — `region-label` — and gave the
 * extension's two surfaces the hierarchy the website already had. **No instrument before
 * these cases read a heading's resolved type on either extension surface**: the popup's
 * stylesheet sweep proves no *literal* is written, which is a claim about the source, and
 * `Popup.test.tsx` reads the DOM, which carries no computed style at all. A rule that set
 * every `h2` back to 22 px would have left every gate green.
 *
 * **And three of the four claims here are ones a stylesheet cannot make.** An address
 * that breaks after its `@` is a property of the *rendered line*; a message row that is a
 * row is a computed `display` and a measured width; and a report that comes last is a
 * measured `top` rather than a position in the JSX.
 *
 * ## What it does not establish
 *
 * - **Nothing about how the popup looks.** No case here reads a rendered pixel's colour
 *   or position as a judgement; the readings are resolved values and geometry.
 * - **Nothing about a real popup window.** These pages are `popup.html` opened as a tab;
 *   `side-panel.spec.ts` records why that substitute is the only one available.
 * - **Nothing about the verdict field in a popup row**, which the popup does not render
 *   by design — `MessageSurface.tsx` records the requirement that forbids it. The fourth
 *   field is read in the panel's own case, where a marking exists.
 * - **Nothing about a provider.** Every response is recorded; the Guerrilla path is
 *   staged by making Mail.tm answer 503, which is the only way this tier reaches the
 *   address that is long enough to wrap.
 */
test.describe("the popup's hierarchy", () => {
  test("sets every region's name at the label step, and Chromium names each one by its own text", async () => {
    const page = await openPopup();

    const rootPx = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    const size = pxOf(await declared(page, "--type-xs"), rootPx);
    const leading = Number.parseFloat(await declared(page, "--leading-normal"));
    const tracking = Number.parseFloat(await declared(page, "--tracking-wide"));
    const weight = await declared(page, "--weight-medium");
    const muted = rgbOf(await declared(page, "--ink-muted"));

    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Accessibility.enable");

    /**
     * One region's name, held to the role and then to the tree.
     *
     * **A local function rather than a loop over a list declared once**, because the
     * create region's heading only exists before a mailbox does — so the list is read in
     * two moments and a single array would have had to carry a selector that is gone by
     * the time half of it is read.
     */
    const assertLabelStep = async (selector: string): Promise<void> => {
      const heading = page.locator(selector);
      await expect(heading, `${selector} is not on the popup`).toHaveCount(1);

      const style = await heading.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          text: element.textContent ?? "",
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
          lineHeight: computed.lineHeight,
          letterSpacing: computed.letterSpacing,
          textTransform: computed.textTransform,
          color: computed.color,
        };
      });

      expect(style.fontSize, `${selector}: the name is not at --type-xs`).toBe(`${size}px`);
      expect(style.fontWeight, `${selector}: the name is not at --weight-medium`).toBe(weight);
      expect(style.lineHeight, `${selector}: the name is not at --leading-normal`).toBe(
        `${size * leading}px`,
      );
      expect(style.letterSpacing, `${selector}: the name is not at --tracking-wide`).toBe(
        `${size * tracking}px`,
      );

      // **`none` and not `uppercase`.** This is the defect the role was born from: the
      // extension's `h2` carried `text-transform: uppercase` on one client, was absent
      // from the design record, and was required nowhere.
      expect(style.textTransform, `${selector}: the name is transformed`).toBe("none");
      expect(style.color, `${selector}: the name is not in --ink-muted`).toBe(muted);

      // **And the tree, which is the half `getByRole` cannot see.** A transform left in
      // place would paint the heading in capitals and name it in capitals while every
      // assertion above except `text-transform` still passed.
      expect(
        await axNameOf(cdp, selector),
        `${selector}: Chromium names this heading with something other than its own text`,
      ).toBe(style.text);
    };

    // **The create region's name, read before the region unmounts.** It is a region name
    // like the rest — `COPY.reaching` is what the surface says before it has an address —
    // and leaving it out would have excluded the one heading a first-time visitor sees.
    await assertLabelStep("#create-heading");

    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);

    await page.getByRole("button", { name: "Check for mail" }).click();
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Read" }).click();
    await expect(page.locator("#message-heading")).toBeVisible();

    for (const selector of [
      "#address-heading",
      "#status-heading",
      "#inbox-heading",
      "#message-heading",
      "#popup-diagnostic-heading",
    ]) {
      await assertLabelStep(selector);
    }
  });

  test("opening a message by keyboard moves focus to its heading, and closing returns it to the row", async () => {
    const page = await openPopup();

    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@/);

    await page.getByRole("button", { name: "Check for mail" }).click();
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible({ timeout: 20_000 });

    const read = page.getByRole("button", { name: "Read" }).first();
    await read.focus();
    await page.keyboard.press("Enter");

    await expect(page.locator('[data-testid="message-opened"]')).toBeVisible();
    await expect(page.locator("#message-heading")).toBeFocused();

    await page.getByRole("button", { name: "Close" }).focus();
    await page.keyboard.press("Enter");

    await expect(page.locator('[data-testid="message-opened"]')).toHaveCount(0);
    await expect(read).toBeFocused();
  });

  test("makes the address the largest datum, and breaks it after the @ when it cannot fit", async () => {
    // **The Guerrilla path, because it is the only address this tier serves that is long
    // enough to wrap.** Mail.tm's recorded address fits on one line at this step, so a
    // case staged on it could not tell a `<wbr>` from a `p` that simply had room.
    const page = await openPopup({ mailTmUnavailable: true });

    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(FIXTURE_IDS.guerrilla.address);

    const rootPx = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    const size = pxOf(await declared(page, "--type-2xl"), rootPx);
    const brandSize = pxOf(await declared(page, "--type-xl"), rootPx);
    const space = pxOf(await declared(page, "--space-5"), rootPx);

    const address = page.locator(".popup__address");
    const addressText = (await address.textContent()) ?? "";

    const reading = await address.evaluate((element) => {
      const computed = getComputedStyle(element);
      const surface = element.closest(".popup");
      if (surface === null) throw new Error("the address is not on the popup");
      return {
        fontSize: computed.fontSize,
        display: computed.display,
        width: element.getBoundingClientRect().width,
        surfaceWidth: surface.getBoundingClientRect().width,
        text: element.textContent ?? "",
        nodes: [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent ?? ""),
      };
    });

    expect(reading.fontSize, "the address is not at --type-2xl").toBe(`${size}px`);

    // **The reversal, as a comparison rather than a value.** `surface-hierarchy` measured
    // the brand heading at 22 px and the address at 16 px, so the one value a person opens
    // this popup to take was smaller than the name of the product above it.
    expect(size, "the address is not above the brand heading").toBeGreaterThan(brandSize);

    expect(reading.display, "the address is not a block, so its line box is its string").toBe(
      "block",
    );

    // **The address is not wider than the surface's content box**, which is the defect the
    // break exists for: at `--type-2xl` the 32-character Guerrilla address is ≈537 px in a
    // 304 px box, and a `p` that kept its max-content width would push the popup past the
    // 22rem it declares.
    expect(
      reading.width,
      `the address is wider than the popup's content box: ${addressText}`,
    ).toBeLessThanOrEqual(reading.surfaceWidth - space * 2 + 1);

    // **The mechanism, named.** The `@` ends one text node and the domain begins the next,
    // so the break opportunity is the `<wbr>` between them and nothing else. A zero-width
    // space would satisfy a line-box reading just as well and would enter the copied
    // value, which is why its absence is asserted rather than assumed.
    expect(reading.nodes, "the address is not split into two text nodes at the @").toHaveLength(2);
    expect(reading.text, "the element's text is not the address").toBe(addressText);
    expect(reading.text.includes("\u200b"), "a zero-width space is in the address").toBe(false);

    // **The rendered line.** The popup is a fixed 22rem surface, so no viewport change is
    // needed to make the address too wide for its container — which is the one thing this
    // case does not have to stage.
    const line = await address.evaluate((element) => {
      const texts = [...element.childNodes].filter(
        (node): node is Text => node.nodeType === Node.TEXT_NODE,
      );
      const local = texts[0];
      const domain = texts[1];
      if (local === undefined || domain === undefined) {
        throw new Error("the address is not two text nodes");
      }
      const rectOf = (node: Text, offset: number) => {
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        const rect = range.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
      };
      const at = (local.textContent ?? "").lastIndexOf("@");
      return {
        localText: local.textContent ?? "",
        domainText: domain.textContent ?? "",
        at: rectOf(local, at),
        lastBefore: rectOf(local, at - 1),
        firstAfter: rectOf(domain, 0),
      };
    });

    expect(line.localText, "the first text node does not end at the @").toMatch(/@$/);
    expect(line.localText + line.domainText, "the two text nodes are not the address").toBe(
      addressText,
    );

    // **The break, and where it is.** The character after the `@` must sit on a lower line
    // than the `@` itself. Equal tops mean the address fitted on one line, or that
    // `overflow-wrap: anywhere` split it somewhere inside the local part — and this
    // assertion is the one that would then be reporting the truth.
    expect(
      line.firstAfter.top,
      `the popup did not wrap the domain after the @: ${addressText}`,
    ).toBeGreaterThan(line.at.top + 1);
    expect(line.lastBefore.top, "the @ is not on the first line").toBe(line.at.top);
  });

  test("gives a message a real row, with each field in a place of its own", async () => {
    const page = await openPopup();

    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);

    await page.getByRole("button", { name: "Check for mail" }).click();

    const list = page.locator('[data-testid="message-list"]');
    await expect(list).toBeVisible({ timeout: 20_000 });

    const row = list.locator(":scope > li").first();
    await expect(row).toBeVisible();

    const reading = await row.evaluate((element) => {
      const computed = getComputedStyle(element);
      const list = element.closest("ul");
      if (list === null) throw new Error("the row is not in a list");
      const rect = (selector: string) => {
        const found = element.querySelector(selector);
        if (found === null) throw new Error(`the row renders no ${selector}`);
        const box = found.getBoundingClientRect();
        return { top: box.top, left: box.left, height: box.height, width: box.width };
      };
      return {
        display: computed.display,
        listStyleType: computed.listStyleType,
        rowWidth: element.getBoundingClientRect().width,
        listWidth: list.getBoundingClientRect().width,
        from: rect(".message__from"),
        time: rect(".message__time"),
        subject: rect(".message__subject"),
      };
    });

    // **A row and not a bulleted list item.** Measured before this change: a message was a
    // bare `<li>`, `display: list-item`, `list-style-type: disc`, 65 px wide — so the
    // marker said the list was a list and nothing about the message.
    expect(reading.display, "a message is not a row").toBe("grid");
    expect(reading.listStyleType, "a message still carries a bullet").not.toBe("disc");
    expect(reading.rowWidth, "the row stops short of the list").toBeCloseTo(reading.listWidth, 1);

    // **The fields, in their places.** The sender and the time share the first line and the
    // subject begins a new one; a row that put the time after the subject would have all
    // three on one line, which is the shape the defect had.
    expect(
      Math.abs(reading.time.top - reading.from.top),
      "the time is not on the sender's line",
    ).toBeLessThanOrEqual(1);
    expect(reading.subject.top, "the subject is not on a line of its own").toBeGreaterThan(
      reading.from.top + 1,
    );
    expect(reading.subject.top, "the subject is not below the time").toBeGreaterThan(
      reading.time.top + 1,
    );

    /**
     * **A long subject, planted into the running DOM**, because both recorded listings carry
     * an empty subject and no fixture can be made to carry a long one from here.
     *
     * The claim is geometry rather than text: a subject that wraps wraps **inside its own
     * field**, so the time and the sender do not move. A row that let the subject displace
     * them would satisfy every assertion above and fail here.
     *
     * **`side-panel.spec.ts` plants a verdict into the same row by the same mechanism**, and
     * the reason it is planted rather than served is recorded there: this tier answers every
     * listing with the one a provider actually sent, and a body it invented under `apps/`
     * would prove the popup echoed a fixture this repository wrote.
     */
    await row.locator(".message__subject").evaluate((element, text) => {
      element.textContent = text;
    }, "A subject long enough to wrap several times over inside a narrow row. ".repeat(3));

    const after = await row.evaluate((element) => {
      const rect = (selector: string) => {
        const found = element.querySelector(selector);
        if (found === null) throw new Error(`the row renders no ${selector}`);
        const box = found.getBoundingClientRect();
        return { top: box.top, left: box.left, height: box.height };
      };
      return {
        from: rect(".message__from"),
        time: rect(".message__time"),
        subject: rect(".message__subject"),
      };
    });

    // **The precondition first.** A plant that did not apply would leave the subject's height
    // unchanged, and every assertion below would then be satisfied by a row nothing had
    // happened to.
    expect(after.subject.height, "the planted subject did not wrap").toBeGreaterThan(
      reading.subject.height,
    );
    expect(after.time.top, "a long subject moved the time out of its field").toBeCloseTo(
      reading.time.top,
      0,
    );
    expect(after.time.left, "a long subject moved the time out of its field").toBeCloseTo(
      reading.time.left,
      0,
    );
    expect(after.from.top, "a long subject moved the sender out of its field").toBeCloseTo(
      reading.from.top,
      0,
    );
  });

  test("puts the report of the session below everything it is a report about", async () => {
    const page = await openPopup();

    await page.getByRole("button", { name: "Create an address" }).click();
    await expect(page.locator(".popup__address")).toHaveText(/@uberip\.com$/);

    await page.getByRole("button", { name: "Check for mail" }).click();
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Read" }).click();
    await expect(page.locator("#message-heading")).toBeVisible();

    const order = await page.evaluate(() =>
      [...document.querySelectorAll("main.popup > section")].map((element) => ({
        name: element.getAttribute("aria-labelledby") ?? "",
        top: element.getBoundingClientRect().top,
      })),
    );

    // **The order the surface declares**, and it is the same order `Panel.tsx` records for
    // its own report. Until `surface-hierarchy` the popup rendered the report **first** —
    // 234 px, on a surface already 863 px tall in a 760 px viewport — so it opened on an
    // account of the session and put the address a person came for below it.
    expect(
      order.map((entry) => entry.name),
      "the popup's sections are not in the order it declares",
    ).toEqual([
      "address-heading",
      "status-heading",
      "inbox-heading",
      "message-heading",
      "popup-diagnostic-heading",
    ]);

    /**
     * **And the boxes, because a stylesheet can move one without moving the words.**
     *
     * A DOM-order assertion alone is satisfied by a `flex-direction: column-reverse` on
     * `main.popup`, which would put the report at the top of what a person sees while every
     * string stayed where the JSX wrote it. **The message names what was seen**, because a
     * reader of a failure needs the tops rather than the fact that a comparison failed.
     */
    let previousTop = Number.NEGATIVE_INFINITY;
    let previousName = "the top of the popup";
    for (const entry of order) {
      expect(
        entry.top,
        `${entry.name} is not below ${previousName}: ${order
          .map((seen) => `${seen.name}@${Math.round(seen.top)}`)
          .join(", ")}`,
      ).toBeGreaterThan(previousTop);
      previousTop = entry.top;
      previousName = entry.name;
    }
  });
});

test.describe("the stylesheet the browser actually loaded", () => {
  test("names no colour, radius, spacing step, type size or duration literally", async () => {
    const page = await openPopup();
    const served = await servedStylesheet(page);

    // **The guard, before the sweep, and it is the assertion most likely to be missing.**
    // `stripGeneratedTokenBlocks` removes `:root` blocks on the strength of the generator
    // emitting its tokens there and nowhere else. If the popup's own stylesheet ever
    // declared a `:root`, the strip would eat real styles and the sweep would
    // under-report — which is the direction that lets a violation through. So the premise
    // is asserted rather than trusted. This is the same guard
    // `apps/web/e2e/sections.spec.ts` carries, for the same reason.
    const authored = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(
      authored.match(/(^|[{}])\s*:root\s*\{/g) ?? [],
      "the popup's own stylesheet must declare no :root, or the token strip would hide real styles",
    ).toEqual([]);

    const css = stripGeneratedTokenBlocks(served);

    // **The token layer really is excluded, and it really does hold colours** — otherwise
    // the sweep below could be passing on a strip that removed everything. Measured on the
    // first run of this file: the unswept sheet carried 18 hex values, all of them the
    // generated palette's.
    expect(served).toMatch(/#[0-9a-f]{6}\b/i);
    expect(css).not.toMatch(/#[0-9a-f]{6}\b/i);

    // **Five categories, because those are the five a boundary rule does *not* check.**
    // `AGENTS.md` records that the enforced stylesheet rules cover remote URLs, outline
    // suppression, and unresolved `var()` references, and that "no literal" for colour,
    // radius, type size and spacing is a **measurement** rather than an assertion. This
    // is that measurement, run against what Chromium loaded.
    //
    // Each is a *whole-declaration* test rather than a pattern for one component of a
    // value, because the earlier version of this sweep counted
    // `border-radius: var(--radius-md)` as a literal — a check that cries wolf gets
    // deleted, so it is worth getting right the first time.
    const declarations = [...css.matchAll(/(^|[;{])\s*([a-z-]+)\s*:\s*([^;}]+)/gi)].map(
      (match) => ({ property: (match[2] ?? "").trim(), value: (match[3] ?? "").trim() }),
    );

    /** Values that are not a literal in any category. */
    const PERMITTED = new Set([
      "0",
      "auto",
      "none",
      "inherit",
      "initial",
      "unset",
      "revert",
      "normal",
      "bold",
      "solid",
      "collapse",
      "border-box",
      "content-box",
    ]);

    /**
     * Is every component of this value a token reference or a permitted keyword?
     *
     * **Component by component, not the whole value as one string.** The first version
     * tested `!/\d/.test(value)`, which is wrong for the most ordinary value in the
     * stylesheet: `--space-5` contains a digit. It reported `gap: var(--space-5)` as a
     * literal spacing — five false positives in one test, on correct declarations. The
     * second version tested the whole value against `var(`, which fixes those and then
     * misses `padding: var(--space-2) var(--space-4)`. Splitting the value is what makes
     * a two-token value two checks.
     */
    const isTokenised = (value: string): boolean =>
      value
        .split(/\s+/)
        .filter((component) => component.length > 0)
        .every((component) => component.startsWith("var(--") || PERMITTED.has(component));

    const categories: readonly { readonly label: string; readonly properties: RegExp }[] = [
      {
        label: "colour",
        properties: /^(color|background|border.*color|outline-color|fill|stroke)$/i,
      },
      { label: "radius", properties: /^border.*radius$/i },
      {
        label: "spacing",
        properties: /^(margin|padding|gap|row-gap|column-gap|top|left|right|bottom|inset)/i,
      },
      { label: "type size", properties: /^font(-size)?$/i },
      {
        label: "duration",
        properties: /^(animation|transition|animation-duration|transition-duration)/i,
      },
    ];

    for (const category of categories) {
      const offenders = declarations
        .filter((d) => category.properties.test(d.property) && !isTokenised(d.value))
        .map((d) => `${d.property}: ${d.value}`);
      expect(
        offenders,
        `${category.label} written literally in the popup's served stylesheet: ${offenders.join(" | ")}`,
      ).toEqual([]);
    }
  });

  test("carries no remote stylesheet, font or image", async () => {
    // **The extension half of a promise the website makes and `sections.spec.ts` checks
    // there.** An extension has strictly more reason to keep every asset local: it holds
    // host permissions, and a remote font is a third-party request the product would be
    // making on the user's behalf, from a context that can reach origins a page cannot.
    const page = await openPopup();
    const served = await servedStylesheet(page);

    expect(served).not.toMatch(/@import\s+url/i);
    expect(served).not.toMatch(/url\(\s*['"]?https?:/i);
  });
});

/**
 * The popup's fill, read where a person meets it.
 *
 * ## Why this is here rather than only in the website's tier
 *
 * The two stylesheets are separate documents that each re-declare the same interaction
 * rules, and **they carried the same defect independently**: `.control:hover` empties a
 * control's fill, and `.control--primary` kept `--ink-on-accent` while it did. Measured with
 * `packages/ui`'s own contrast function, that pair is **1.22:1 in the light scheme and
 * 1.04:1 in the dark one** — white on near-white, on the one control each client offers as
 * the way forward.
 *
 * `apps/web/e2e/primary-action.spec.ts` is the same case for the website, and it was
 * written first. **A repair in one stylesheet proves nothing about the other**, which is
 * precisely how this defect came to exist twice: the rules were copied, and no instrument
 * in either tier ever read a control's colour in a state other than rest.
 *
 * ## What it does not establish
 *
 * - **Nothing about how the popup looks.** A ratio is not a judgement about emphasis.
 * - **Nothing about the side panel's filled control.** `Panel.tsx`'s `control--primary` is
 *   a different surface with its own `:disabled` state, and no case in this file drives it;
 *   see `side-panel.spec.ts` for what that tier does read.
 * - **Nothing about a provider.** Every response here is a recorded one.
 */
test.describe("the primary action, as Chromium paints it", () => {
  /**
   * **The same two constants as the website's file, and duplicated on purpose.**
   *
   * A shared helper would have to live somewhere both Playwright programs can import, and
   * the repository's own recorded reason for two copies of `servedStylesheet` applies
   * unchanged: a shared module has to live in a directory one of the two suites does not
   * own. Two programs, two copies, and the comment names the other so a reader editing one
   * can find the second.
   */
  const PRIMARY_ACTION_NAME = "Create an address";

  interface ResolvedPair {
    readonly ink: string;
    readonly surface: string;
  }

  /** `rgb(r, g, b)` → `#rrggbb`, throwing rather than guessing on anything else. */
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

  test("paints its label in a readable pair at rest, on hover and while pressed, in both schemes", async () => {
    const page = await openPopup();

    const primary = page.getByRole("button", { name: PRIMARY_ACTION_NAME });
    await expect(primary).toBeVisible();

    /** The pair as Chromium computed it, so a media query and a later rule are applied. */
    const readPair = (): Promise<ResolvedPair> =>
      primary.evaluate((element) => {
        const style = getComputedStyle(element);
        return { ink: style.color, surface: style.backgroundColor };
      });

    for (const scheme of ["light", "dark"] as const) {
      // **Both schemes explicitly**, because this palette has two and they fail differently:
      // the light scheme's hover pair measured 1.22:1 and the dark one 1.04:1.
      await page.emulateMedia({ colorScheme: scheme });

      // **Off the control before the rest reading**, so the previous iteration's hover
      // cannot be measured as a rest state — which is this file's own defect wearing its
      // instrument's clothes.
      await page.mouse.move(0, 0);
      const rest = await readPair();

      await primary.hover();

      // **The precondition, and the assertion most likely to be missing.** Everything
      // below is a claim about a hovered control; a pointer that never moved would leave
      // the reading at rest, which passes on a popup where hovering does nothing at all.
      await expect
        .poll(async () => (await readPair()).surface, {
          message: `${scheme}: hovering the primary action must repaint its fill`,
        })
        .not.toBe(rest.surface);

      const hovered = await readPair();

      /**
       * **The pressed state, and why it is read here even though this stylesheet has no
       * `:active` rule.**
       *
       * The repair is a single `color` override on `.control--primary:hover:not(:disabled)`,
       * and **a mouse press is also a hover**, so the pair a person sees while pressing is
       * the pair the hover reading already took. Reading it separately is the guard against
       * a future `:active` rule being added here — the website's stylesheet needed exactly
       * that, because its old `:active` rule set the surface and left the ink behind.
       *
       * **The keyboard arm is the website's and not this one, and the difference is real
       * rather than an omission.** A keyboard activation fires `:active` **without**
       * `:hover`, so on this stylesheet it falls through to `.control--primary`'s own pair —
       * `--ink-on-accent` on `--accent`, the rest pair, at 6.87:1 light and 7.02:1 dark. It
       * is readable because nothing here empties the fill without a pointer.
       *
       * **`matches(":active")` is the precondition, not decoration.** Under the repair the
       * pressed pair is the same pair as the hovered one, so a press that never registered
       * would leave this reading the hover twice and passing on a popup whose `:active`
       * state is unreadable.
       */
      await page.mouse.down();
      await expect
        .poll(() => primary.evaluate((element) => element.matches(":active")), {
          message: `${scheme}: pressing the primary action must put it in the :active state`,
        })
        .toBe(true);
      const pressed = await readPair();

      // **Released off the control, so the press does not become a click.** A `mouseup` on
      // "Create an address" would create a mailbox, which unmounts this very button and
      // leaves the next scheme iteration's locator pointing at nothing.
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
   * Press feedback (UI audit D1), read as Chromium computes it while a press is held.
   *
   * **The stylesheet text is asserted in the architecture suite; this case is what the
   * text does.** The pointer arm must move first, because "no move on keyboard" is
   * satisfied by a press rule that never applies. Releases happen off the control for the
   * reason the pair case above records (a mouseup here would create a mailbox and unmount
   * the button), and the keyboard arm runs last, under no preference again, because its
   * keyup is the one release that does activate the primary — after every reading is taken.
   *
   * **Its precondition is the `active` + `focus-visible` pair**, read on the held Space: a
   * keyboard press on the still-focused control is `:active` and `:focus-visible`
   * together (Chromium's heuristic flips on the key press itself — measured), and only
   * then does `transform: none` prove the guard, rather than a press that never registered.
   */
  test("moves one pixel under a pointer press, not under a keyboard press, and not under reduced motion", async () => {
    const page = await openPopup();
    const primary = page.getByRole("button", { name: PRIMARY_ACTION_NAME });
    await expect(primary).toBeVisible();

    const read = () =>
      primary.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          transform: style.transform,
          active: element.matches(":active"),
          focusVisible: element.matches(":focus-visible"),
        };
      });
    expect((await read()).transform, "at rest the control carries no translation").toBe("none");

    await primary.hover();
    await page.mouse.down();
    await expect
      .poll(async () => (await read()).transform, {
        message: "holding the pointer down must put the one-pixel press translation on the control",
      })
      .toBe("matrix(1, 0, 0, 1, 0, 1)");
    const pressed = await read();
    expect(pressed.active, "the pointer press registered as :active").toBe(true);
    expect(pressed.focusVisible, "a pointer press is not a focus-visible press").toBe(false);
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await primary.hover();
    await page.mouse.down();
    await expect
      .poll(async () => (await read()).active, {
        message: "the reduced-motion pointer press still registered as :active",
      })
      .toBe(true);
    expect((await read()).transform, "reduced motion removes the press translation whole").toBe(
      "none",
    );
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.keyboard.down(" ");
    await expect
      .poll(async () => (await read()).active, {
        message: "holding Space must put the focused control in :active",
      })
      .toBe(true);
    const keyboard = await read();
    expect(keyboard.focusVisible, "a Space press is a focus-visible press").toBe(true);
    expect(keyboard.transform, "a keyboard press gets no translation").toBe("none");
    await page.keyboard.up(" ");
  });
});
