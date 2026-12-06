/**
 * What the website renders, in each state.
 *
 * These assertions are about what a user can perceive, which is why they run
 * against a real render in jsdom rather than against a description of one. A test
 * that checked a component's return value would pass unchanged if the component
 * stopped rendering at all.
 *
 * Every state is asserted by its **words**. Nothing here depends on colour or on a
 * stylesheet, so a failure means the content is missing rather than merely
 * unstyled.
 *
 * @module
 */

// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NormalizedErrorCode } from "@spectre-mail/core";
import type { Mailbox, SpectreError } from "@spectre-mail/core";
import { createMailboxSession } from "@spectre-mail/mailbox";
import type { MailboxScheduler } from "@spectre-mail/mailbox";
import { createProviderManager } from "@spectre-mail/providers";
import type { MailProvider } from "@spectre-mail/providers";

import { App } from "./App";
import { applyJsdomSuiteBudget } from "./jsdom-suite-budget";
import { EMPTY_STORE } from "./storage-stub";
// **Applied at module scope, once.** See `jsdom-suite-budget.ts`: two of the eight runs
// recorded there failed on this file's own timeouts, with every assertion in it measured
// at well under 250ms.
applyJsdomSuiteBudget();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A mailbox at a reserved `.example` domain, so no test address is ever real. */
function mailbox(id: string, expiresAt?: number): Mailbox {
  return {
    id,
    provider: "guerrilla",
    address: `${id}@mail.example`,
    createdAt: Date.parse("2026-10-02T12:00:00.000Z"),
    ...(expiresAt === undefined ? {} : { expiresAt }),
    status: "active",
    credentials: { provider: "guerrilla", sessionId: `session-${id}` },
  };
}

function providerReturning(over: {
  mailbox?: Mailbox;
  failWith?: SpectreError;
  create?: () => Promise<Mailbox>;
}): MailProvider {
  return {
    id: "guerrilla",
    displayName: "Guerrilla Mail",
    supports: () => "unobserved",
    checkHealth: () => Promise.resolve({ provider: "guerrilla", status: "ok" }),
    // Typed `Promise<Mailbox>` even where it rejects, so a scripted failure and a
    // scripted success are the same shape. A `Promise<never>` here would be a lie
    // about the contract the provider manager sees.
    createMailbox:
      over.create ??
      (() =>
        over.failWith !== undefined
          ? Promise.reject(over.failWith)
          : Promise.resolve(over.mailbox ?? mailbox("guerrilla-1"))),
    listDomains: () => Promise.resolve([]),
    listMessages: () => Promise.resolve([]),
    getMessage: () => Promise.reject(new Error("unused")),
  };
}

/**
 * A provider call that fails with `error`.
 *
 * Typed as the call's declared return rather than as `Promise<SpectreError>`:
 * `Promise.reject(x)` is a `Promise<never>`, which is assignable to anything, so
 * the failure is reachable through the same `() => Promise<Mailbox>` signature a
 * success takes. A provider is not a different type of thing when it refuses.
 */
function refuses(error: SpectreError): Promise<Mailbox> {
  return Promise.reject(error);
}

/**
 * A scheduler that records what it was asked for and runs nothing.
 *
 * **Used everywhere in this file on purpose.** A real timer would mean a page under
 * test silently continued to poll after the assertion finished, and the only symptom
 * would be a provider call arriving at some unrelated moment. Recording the delays
 * also lets the visibility test assert what the page asked the session to do without
 * waiting for it.
 */
function inertScheduler(): MailboxScheduler & { readonly scheduled: readonly number[] } {
  const delays: number[] = [];

  return {
    // A copy on every read, so a test that captures it before an action and compares
    // it after is not holding a live array the action appends to.
    get scheduled(): readonly number[] {
      return [...delays];
    },
    // The callback is deliberately not stored and never called. Kept as a named
    // parameter rather than omitted so the signature still matches `schedule`'s.
    schedule(afterMs, run) {
      void run;
      delays.push(afterMs);
      return () => undefined;
    },
  };
}

function sessionOver(provider: MailProvider, scheduler: MailboxScheduler = inertScheduler()) {
  return createMailboxSession(createProviderManager([provider]), scheduler);
}

/** Every character of visible text on the page. */
function visibleText(): string {
  return document.body.textContent ?? "";
}

/**
 * The header's own text, read at its node.
 *
 * Scoped deliberately: a whole-page search would be satisfied by provider prose in a
 * failure message even if the header advertised a provider. GOAL §3 removes the
 * provider badge, so the assertion is now that this node carries product facts only.
 */
function headerText(): string {
  const header = document.querySelector(".app-header");
  if (header === null) throw new Error("the page has no header");
  return header.textContent ?? "";
}

/**
 * Sentences that pair a provider or a named provider service with a claim that a
 * provider choice is missing, unavailable, or still to come.
 *
 * ## What this is for
 *
 * `website-client` requires the website to offer no control for choosing a provider
 * and **not to describe that absence as missing or forthcoming**. The first half is
 * easy to assert and already was — `container.querySelector("select")` is null. The
 * second half is the one with a shape worth checking, because the page's own limits
 * list is full of statements about what it does not do, and "we do not do X yet" and
 * "X is coming soon" say different things to a reader: the first reports a limit, the
 * second promises something the page has no authority to deliver.
 *
 * ## Why the alternatives are grouped this way
 *
 * The match must stay **within one sentence**. `[^.!?]*` rather than `.*` is what
 * stops "It reaches Guerrilla Mail and nothing else." from pairing with a keyword in
 * the next `<li>`, which is how a rule of this shape turns into an assertion that
 * fails on any page long enough to mention both. It also keeps the negative control
 * meaningful: the page really does contain a provider name and a limitation in
 * adjacent bullets.
 *
 * ## Stated limit
 *
 * This looks for the pairing, so it will miss a claim that describes the gap without
 * naming a provider — "choosing between services is not available yet". A rule that
 * caught that would have to reason about what a sentence is about, which a regex
 * cannot do. The limit is stated rather than papered over, and the positive
 * assertion that matters — that the page *names* the provider it reaches — is not
 * built on this at all.
 */
function providerChoiceClaims(text: string): string[] {
  const pattern =
    /\b(?:provider|providers|guerrilla|mail\.tm)\b[^.!?]*\b(?:soon|later|coming|not yet|unavailable|missing|planned|upcoming|future)\b/gi;

  return [...text.matchAll(pattern)].map((match) => match[0]);
}

describe("the website", () => {
  describe("while creating", () => {
    it("says it is creating, and shows no address of any kind", async () => {
      let release: (value: Mailbox) => void = () => undefined;
      const pending = new Promise<Mailbox>((resolve) => {
        release = resolve;
      });
      const session = sessionOver(providerReturning({ create: () => pending.then((m) => m) }));

      render(<App session={session} storage={EMPTY_STORE} />);

      // **Awaited, where this assertion used to be synchronous.** The page reads its
      // own storage before it asks the session for anything, so the first render is
      // the boot's and `creating` arrives a microtask later. A synchronous assertion
      // here was testing the boot, and it would have kept passing while the creating
      // copy said anything at all — which is the defect this file's own comment below
      // about `visibleText()` warns about.
      await screen.findByTestId("creating");
      expect(screen.getByTestId("creating")).toBeTruthy();
      expect(visibleText()).toContain("Asking the provider for a new address.");

      // **No address**, and specifically nothing shaped like one. A placeholder, an
      // example, or an empty input would all be read as a real address by anything
      // parsing the page, and a user could type a signup form into it.
      expect(document.querySelector("input")).toBeNull();
      expect(visibleText()).not.toContain("@");
      expect(visibleText()).not.toContain("mail.example");

      await act(async () => {
        release(mailbox("guerrilla-1"));
        await pending;
      });
    });

    it("renders no address while a second address is being created", async () => {
      // The positive control for the above: the page *can* show an address, so its
      // absence during creation is a decision rather than a page that never had one.
      let release: (value: Mailbox) => void = () => undefined;
      const pending = new Promise<Mailbox>((resolve) => {
        release = resolve;
      });
      let call = 0;
      const session = sessionOver(
        providerReturning({
          create: () => {
            call += 1;
            return call === 1 ? Promise.resolve(mailbox("guerrilla-1")) : pending;
          },
        }),
      );

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");
      expect(visibleText()).toContain("guerrilla-1@mail.example");
      // **And quiet at rest**: no flight is outstanding, so Change is enabled and
      // carries no busy marker — the positive control for the assertion below.
      expect(screen.getByTestId("toolbar-change")).toHaveProperty("disabled", false);
      expect(screen.getByTestId("toolbar-change").getAttribute("aria-busy")).not.toBe("true");

      // Change opens the domain picker; Automatic is the only truthful option here.
      await act(async () => {
        screen.getByTestId("toolbar-change").click();
      });
      await act(async () => {
        screen.getByRole("button", { name: /Automatic/i }).click();
      });

      // PROBLEM C: the page structure stays stable while a new address is generated.
      // The old address remains visible until the new mailbox is actually created, and
      // the Change control announces progress instead of collapsing the hero and inbox.
      expect(screen.getByTestId("ready")).not.toBeNull();
      expect(visibleText()).toContain("guerrilla-1@mail.example");
      expect(screen.getByTestId("toolbar-change")).toHaveProperty("disabled", true);
      // **Busy, read off the attribute (UI audit D7)**: the same in-flight state that
      // disables Change marks it `aria-busy`, so the progress treatment and assistive
      // technology name the same fact.
      expect(screen.getByTestId("toolbar-change").getAttribute("aria-busy")).toBe("true");

      await act(async () => {
        release(mailbox("guerrilla-2"));
        await pending;
      });
      expect(visibleText()).toContain("guerrilla-2@mail.example");
    });
  });

  describe("when ready", () => {
    it("presents the address as selectable text", async () => {
      const session = sessionOver(providerReturning({ mailbox: mailbox("guerrilla-1") }));

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      // The address is a text node, not an input value and not an image, so it can
      // be selected by hand and announced by a screen reader without a special case.
      const address = screen.getByTestId("address");
      expect(address.textContent).toContain("guerrilla-1@mail.example");
      expect(address.querySelector("input")).toBeNull();
      expect(address.querySelector("img")).toBeNull();

      // **The element's own text is the address, and nothing else.** Announcing it
      // reads whatever is in the node, so a stray "New address" label or a
      // placeholder inside the same element would be read out as part of the address
      // — which is the failure a visual check cannot see and a `querySelector` for
      // two tag names cannot either.
      //
      // **This assertion used to be a tautology.** It read
      // `expect(x.trim()).toBe(x.trim())` — `x === x`, which cannot fail, while
      // reading as though it checked for surrounding whitespace. It was the *only*
      // coverage for the requirement that the address be exposed as text, so the
      // scenario's evidence passed with the behaviour removed. An assertion that
      // cannot fail is not weak evidence; it is none.
      expect(address.textContent).toBe("guerrilla-1@mail.example");
    });

    it("names the copy action for what it copies", async () => {
      const session = sessionOver(providerReturning({}));

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      // "Copy address", not "Copy" and not an icon. The requirement is that the
      // action's name says what it copies, and a bare "Copy" on a page with one
      // address would read as copying the page.
      expect(screen.getByRole("button", { name: "Copy address" })).toBeTruthy();
    });

    it("confirms a successful copy", async () => {
      const writeText = vi.fn(() => Promise.resolve());
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText },
      });

      const session = sessionOver(providerReturning({}));
      const { container } = render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      await act(async () => {
        screen.getByRole("button", { name: "Copy address" }).click();
      });

      // The address goes over unchanged - no trimming, no normalisation - because a
      // silently altered address is one the user pastes and finds rejected.
      expect(writeText).toHaveBeenCalledWith("guerrilla-1@mail.example");
      // PROBLEM B: the confirmation is a concise, auto-dismissing toast outside the field.
      expect(screen.getByTestId("copy-feedback").textContent).toBe("Copied");
      expect(container.querySelector(".address .status")).toBeNull();
    });

    it("reports a refused clipboard and keeps the address selectable", async () => {
      // The clipboard rejects for ordinary reasons: no permission, an insecure
      // context, an unfocused document. This must be a rendered state, not an
      // unhandled rejection, and the address must survive it.
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("not allowed")) },
      });

      const session = sessionOver(providerReturning({}));
      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      await act(async () => {
        screen.getByRole("button", { name: "Copy address" }).click();
      });

      expect(screen.getByTestId("copy-feedback").textContent).toContain("Clipboard refused");
      // Still there, still selectable, and in the same box: copying by hand is a complete answer.
      expect(screen.getByTestId("address").textContent).toContain("guerrilla-1@mail.example");
    });

    it("renders each state as different, labelled content", async () => {
      const session = sessionOver(
        providerReturning({ create: () => new Promise<Mailbox>(() => undefined) }),
      );

      // Rendered once and held. The creating state never resolves, so this captures
      // a real settled render rather than a transient one.
      render(<App session={session} storage={EMPTY_STORE} />);
      // Awaited for the reason given in the test above: the boot reads storage before
      // the session is asked, so `creating` is not there on the first render.
      await screen.findByTestId("creating");

      // The rebuilt page has no state-specific heading: the hero title stays put and
      // the creating state names itself in its own line. That line is the thing being
      // compared, so the state is still told apart by words rather than by colour.
      const creatingLine = screen.getByTestId("creating");
      const creatingText = visibleText();

      expect(creatingLine.textContent).toContain("Asking the provider for a new address.");
      expect(creatingText).toContain("Asking the provider for a new address.");

      // The other two states' content is absent, so the three are mutually exclusive
      // rather than all rendered and merely reordered. These four strings are the
      // whole claim: the first version of this test checked only the two `testid`s,
      // and a mutation that added the word "Ready" to the *creating* state passed it.
      expect(screen.queryByTestId("ready")).toBeNull();
      expect(screen.queryByTestId("failure-explanation")).toBeNull();
      expect(creatingText).not.toContain("Your address");
      expect(creatingText).not.toContain("No address yet");
      expect(creatingText).not.toContain("Try again");
      // Plain containment, not a word-boundary match. `textContent` concatenates
      // adjacent elements with no separator, so "new address.Ready" has no
      // whitespace before "Ready" — and a regex anchored on `/(^|\s)Ready(\s|$)/`
      // passed a mutation that rendered exactly that. The falsification pass is the
      // only reason this is a plain `not.toContain`.
      expect(creatingText).not.toContain("Ready");
    });
  });

  describe("when creation fails", () => {
    it("shows a throttle in the user's terms, with a retry and no address", async () => {
      const session = sessionOver(
        providerReturning({
          failWith: {
            code: NormalizedErrorCode.RATE_LIMITED,
            provider: "guerrilla",
            description: "Rate limited; try again shortly.",
            rateLimit: "1; w=60",
          },
        }),
      );

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      expect(screen.getByTestId("failure-explanation").textContent).toContain(
        "asking SpectreMail to slow down",
      );
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      // No address anywhere, in any form.
      expect(visibleText()).not.toContain("@");
      expect(document.querySelector("input")).toBeNull();
    });

    it("shows an unreachable provider differently from a throttle", async () => {
      // One render per test, deliberately. An earlier version of this test rendered
      // a throttled session, unmounted it, and rendered an unavailable one in the
      // same body; the second render stayed stuck in `creating`, so the comparison
      // silently became a comparison of nothing. One render per test removes the
      // cross-render coupling entirely, and the throttle's own wording is asserted
      // in the previous test rather than re-read from a sibling render.
      const session = sessionOver(
        providerReturning({
          failWith: {
            code: NormalizedErrorCode.PROVIDER_UNAVAILABLE,
            provider: "guerrilla",
            description: "Could not be reached.",
          },
        }),
      );

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      const text = screen.getByTestId("failure-explanation").textContent ?? "";
      expect(text).toContain("could not be reached");
      // Distinct from the throttle's wording. Two conditions, two instructions: a
      // generic message for both would make the normalized code pointless.
      expect(text).not.toContain("slow down");
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      expect(visibleText()).not.toContain("@");
    });

    it("never retries by itself", async () => {
      const create = vi.fn((): Promise<Mailbox> =>
        refuses({
          code: NormalizedErrorCode.RATE_LIMITED,
          provider: "guerrilla",
          description: "Rate limited.",
        }),
      );
      const session = sessionOver(providerReturning({ create }));

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      // Exactly one attempt with no user action. A page that hid a 429 behind a
      // spinner would tell a rate-limited user their request was being handled; the
      // retry has to be theirs to press.
      expect(create).toHaveBeenCalledTimes(1);
    });

    it("retries when the user asks, and succeeds", async () => {
      let call = 0;
      const create = vi.fn((): Promise<Mailbox> => {
        call += 1;
        return call === 1
          ? refuses({
              code: NormalizedErrorCode.PROVIDER_UNAVAILABLE,
              provider: "guerrilla",
              description: "Could not be reached.",
            })
          : Promise.resolve(mailbox("guerrilla-9"));
      });
      const session = sessionOver(providerReturning({ create }));

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      await act(async () => {
        screen.getByRole("button", { name: "Try again" }).click();
      });

      await screen.findByTestId("ready");
      expect(create).toHaveBeenCalledTimes(2);
      expect(visibleText()).toContain("guerrilla-9@mail.example");
    });

    it("shows a rate limit verbatim, with no scope attached", async () => {
      const session = sessionOver(
        providerReturning({
          failWith: {
            code: NormalizedErrorCode.RATE_LIMITED,
            provider: "guerrilla",
            description: "Rate limited.",
            rateLimit: "1; w=60",
          },
        }),
      );

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      // Verbatim, and explicitly not interpreted. Whether `1; w=60` is per-IP or
      // per-account was never verified, so no scope may be stated.
      expect(screen.getByTestId("failure-rate-limit").textContent).toContain("1; w=60");
      expect(screen.getByTestId("failure-rate-limit").textContent).toContain(
        "does not know what it is counted per",
      );
      expect(screen.getByTestId("failure-rate-limit").textContent).not.toMatch(/per (ip|account)/i);
    });

    it("says so when it cannot tell why", async () => {
      const session = sessionOver(
        providerReturning({
          failWith: {
            code: NormalizedErrorCode.UNKNOWN_PROVIDER_ERROR,
            provider: "guerrilla",
            description: "Something unclassified happened.",
          },
        }),
      );

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      // An unknown cause is stated as unknown rather than guessed at. Reading a cause
      // out of prose would fail silently and permanently the first time the wording
      // changed.
      expect(screen.getByTestId("failure-explanation").textContent).toContain("could not tell why");
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    });

    /**
     * Every code, not the two that happened to be written first.
     *
     * `MailboxFailure.tsx` states that each branch is a *different instruction* —
     * wait, come back later, try again — and that one generic message would make the
     * code pointless. **Five of the eight branches had no render test**, so that
     * rationale was unverified: replacing `AUTH_FAILED`'s copy with the
     * `UNKNOWN_PROVIDER_ERROR` copy, and `MAILBOX_EXPIRED`'s and `NETWORK_ERROR`'s
     * with `PROVIDER_UNAVAILABLE`'s, left all 365 tests green. The claim survived
     * the code being deleted in three places.
     *
     * Two assertions, because "renders something" is too weak: the page must render
     * **its own** message (so a copy borrowed from another branch fails), and it
     * must render it for **every** code (so a branch that falls through to `default`
     * fails).
     */
    const EVERY_CODE: readonly NormalizedErrorCode[] = Object.values(NormalizedErrorCode);

    /**
     * A **valid** `SpectreError` for a code, with the extra fields that code requires.
     *
     * Written this way because the first version of this test built every code as
     * `{ code, provider, description }` and three of them were rejected by
     * `core`'s `isSpectreError`: `NETWORK_ERROR` requires a `cause`,
     * `MESSAGE_NOT_FOUND` a `messageId`, and `UNSUPPORTED_OPERATION` an `operation`.
     * The session then correctly refused to read a code out of a value it did not
     * recognise and fell back to `UNKNOWN_PROVIDER_ERROR`, so those three rendered
     * `[object Object]` and the test failed.
     *
     * **That failure was the fixture's, not the page's**, and the distinction is
     * worth stating: `normalize` degrading an unrecognised throwable to
     * `UNKNOWN_PROVIDER_ERROR` is the behaviour `mailbox-session` requires. A test
     * that reached it by accident would have "found a bug" that is the design
     * working — so the per-code requirements are satisfied explicitly here instead.
     */
    function specterErrorFor(code: NormalizedErrorCode): SpectreError {
      // Each branch spells out its own variant rather than spreading a `shared` object
      // across a widened `code`. `SpectreError` is a **discriminated union** whose
      // members carry literal `code` types and per-code required fields, so a shared
      // base object typed `code: NormalizedErrorCode` cannot satisfy any member — and
      // the compiler says so, which is the model working rather than a nuisance.
      switch (code) {
        case NormalizedErrorCode.NETWORK_ERROR:
          return {
            code: NormalizedErrorCode.NETWORK_ERROR,
            provider: "guerrilla",
            description: "The provider said so.",
            cause: new Error("the socket closed"),
          };
        case NormalizedErrorCode.MESSAGE_NOT_FOUND:
          return {
            code: NormalizedErrorCode.MESSAGE_NOT_FOUND,
            provider: "guerrilla",
            description: "The provider said so.",
            messageId: "abc123",
          };
        case NormalizedErrorCode.UNSUPPORTED_OPERATION:
          return {
            code: NormalizedErrorCode.UNSUPPORTED_OPERATION,
            provider: "guerrilla",
            description: "The provider said so.",
            operation: "createMailbox",
          };
        default:
          return { code, provider: "guerrilla", description: "The provider said so." };
      }
    }

    it("covers every normalized code, so none is left to the default branch", () => {
      // A precondition on the *set*: the table below is only a real check while it
      // enumerates the closed set rather than a hand-copied subset of it. A new code
      // added to `core` lands here automatically, which is the whole point of
      // deriving the list instead of writing it out.
      expect(EVERY_CODE.length).toBeGreaterThanOrEqual(8);
    });

    it.each(EVERY_CODE)("names %s in its own words, and stays retryable", async (code) => {
      const session = sessionOver(providerReturning({ failWith: specterErrorFor(code) }));

      render(<App session={session} storage={EMPTY_STORE} />);
      const explanation = await screen.findByTestId("failure-explanation");

      // Its own words, not the fallback. `explain()` throws for an unhandled code,
      // so a code that fell through to `default` fails here by not rendering at all
      // — which is the failure mode this assertion exists to catch.
      expect(explanation.textContent).not.toContain("Unhandled failure code");
      expect(explanation.textContent).toBeTruthy();

      // The provider's own words are kept, as text, in every branch. Also the
      // positive signal that the code reached the page as itself rather than being
      // degraded: an unrecognised failure would not carry this description at all.
      expect(screen.getByTestId("failure-detail").textContent).toContain("The provider said so.");

      // Retryable by hand in every branch, and no address rendered in any of them —
      // a stale or placeholder address is the specific dishonesty this state exists
      // to prevent.
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      expect(screen.queryByTestId("ready")).toBeNull();
      expect(visibleText()).not.toContain("@mail.example");
    });

    it("gives different codes different instructions, rather than one message", async () => {
      // The distinctness half of the claim above, stated as its own assertion
      // because a per-code assertion cannot see it: eight branches all rendering the
      // *same* sentence would pass every `it.each` above.
      //
      // Only codes the page names separately are compared. `MESSAGE_NOT_FOUND` and
      // `UNSUPPORTED_OPERATION` deliberately share one message in the source — the
      // page cannot act differently on either — so requiring eight distinct strings
      // would demand a distinction the component is right not to make.
      const DISTINCT = [
        NormalizedErrorCode.RATE_LIMITED,
        NormalizedErrorCode.PROVIDER_UNAVAILABLE,
        NormalizedErrorCode.AUTH_FAILED,
        NormalizedErrorCode.MAILBOX_EXPIRED,
        NormalizedErrorCode.NETWORK_ERROR,
        NormalizedErrorCode.UNKNOWN_PROVIDER_ERROR,
      ];

      // **Sequentially, not with `Promise.all`.** The first version mapped over the
      // codes concurrently, so all six components were mounted at once and
      // `screen` — which queries the whole document — returned the *first*
      // explanation for all six. Every message was identical because they were all
      // literally the same node, and the assertion "different codes read
      // differently" passed for exactly the wrong reason: it was comparing one string
      // with itself six times. Unmounting between renders is what makes the
      // comparison mean anything.
      const messages: string[] = [];
      for (const code of DISTINCT) {
        const session = sessionOver(providerReturning({ failWith: specterErrorFor(code) }));
        const { unmount } = render(<App session={session} storage={EMPTY_STORE} />);
        const explanation = await screen.findByTestId("failure-explanation");
        messages.push(explanation.textContent ?? "");
        unmount();
      }

      // A precondition on the sample, so an empty loop cannot satisfy the check
      // below vacuously.
      expect(messages).toHaveLength(DISTINCT.length);

      // Every message is distinct. A duplicate here means two conditions a user must
      // act on differently are being described the same way.
      expect(new Set(messages).size).toBe(messages.length);

      // And the one that must differ most is the throttle's: telling a rate-limited
      // user to try again is the failure `provider-abstraction` names.
      expect(messages[0]).not.toBe(messages[1]);
    });
  });

  describe("what the page claims", () => {
    it("says nothing that contradicts what the page does", async () => {
      const session = sessionOver(providerReturning({}));

      render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      const text = visibleText();

      // The informational sections below the inbox are gone. Every claim they made
      // that outlived its feature would now be a sentence with nothing to back it, so
      // the negatives still do the load-bearing work: a page that simply deleted a
      // claim passes a positive-only check.
      expect(text).not.toMatch(/no mailbox feature/i);
      expect(text).not.toMatch(/it has no mailbox/i);
      expect(text).not.toMatch(/no inbox/i);
      expect(text).not.toMatch(/cannot open a message/i);
      expect(text).not.toMatch(/does not open a message/i);
      expect(text).not.toMatch(/a message body is not shown/i);
      expect(text).not.toMatch(/can open a message/i);
      expect(text).not.toMatch(/codes it found/i);
      expect(text).not.toMatch(/copies a code and follows a link only when you ask/i);
      expect(text).not.toMatch(/does not copy codes or follow links/i);
      expect(text).not.toMatch(/verification workflow, which this page does not do yet/i);
      expect(text).not.toMatch(/reload discards/i);
      expect(text).not.toMatch(/stores nothing on your device/i);
      expect(text).not.toMatch(/holding this address/i);
      expect(text).not.toMatch(/no button here to delete/i);
      expect(text).not.toMatch(/cannot delete/i);
      // M17: the footer now states the true architectural fact that no backend is involved;
      // this was a negative only while the page had no footer. It is a required claim now.
      expect(text).toMatch(/no backend/i);

      // What the rebuilt page does say is narrower and still true: the hero states the
      // job in the product's own words, the header states two facts, and all four
      // toolbar actions are real controls rather than depictions.
      expect(text).toContain("temporary, disposable email address");
      expect(text).toContain("No account");
      expect(text).toContain("No server");
      expect(screen.getByTestId("toolbar-copy")).toBeTruthy();
      expect(screen.getByTestId("toolbar-refresh")).toBeTruthy();
      expect(screen.getByTestId("toolbar-change")).toBeTruthy();
      // The accessible name contains the visible "Delete" (WCAG 2.5.3) and the
      // scope phrase; Testing Library matches names exactly, so use a regex.
      expect(screen.getByRole("button", { name: /Clear saved data/i })).toBeTruthy();
    });

    it("inserts no provider value as markup", async () => {
      const hostile = mailbox("guerrilla-1");
      Object.defineProperty(hostile, "address", {
        configurable: true,
        value: '<img src=x onerror="alert(1)">@mail.example',
      });
      const session = sessionOver(providerReturning({ mailbox: hostile }));

      const { container } = render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      // An address is provider-supplied text. It renders as text, so the tag is
      // visible characters and no element was created from it.
      expect(container.querySelector("img")).toBeNull();
      expect(screen.getByTestId("address").textContent).toContain("<img src=x");
    });

    it("asked the user for nothing, in every state including the ready one", async () => {
      // **The ready state was never checked for this.** The creating and failed
      // states both assert there is no `input`, which is half the scenario: "creates a
      // mailbox without asking … without requiring an account, a sign-up step, an
      // email address of the user's own, or any other information". A form that
      // appeared only *after* the mailbox arrived — asking for the address to keep,
      // say — would satisfy the earlier states and break the requirement, and no
      // assertion would have noticed.
      const session = sessionOver(providerReturning({}));

      const { container } = render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      expect(container.querySelector("form")).toBeNull();
      expect(container.querySelector("input")).toBeNull();
      expect(container.querySelector("select")).toBeNull();
      expect(container.querySelector("textarea")).toBeNull();
      expect(document.querySelector("dialog[open]")).toBeNull();
    });

    it("offers no provider selector, and does not present its absence as missing", async () => {
      // `website-client` still carries the conditional scenario — "WHEN the website
      // renders a provider selector / THEN it SHALL offer no provider that the website
      // cannot reach" — which never fires, because the website renders none. This test
      // asserts that condition.
      //
      // **This test was previously marked for replacement, and that replacement is not
      // happening.** Its comment said the selector "belongs to a later slice of M5" and
      // that this test "is expected to be **replaced**", "and the replacement is the
      // honest thing to do — this one would otherwise start failing and someone would
      // delete it". The slice arrived and found the condition was not a deferral: a
      // control over one reachable provider cannot act, and
      // the spec's whole-block rule refused any change that dropped a scenario
      // the current spec has. Re-reading the scenario against that refusal showed it
      // was right — the clauses are a sound rule for any client that *does* render a
      // selector, including the extension at M8. So the conditional scenario stays as
      // the forward rule, and an unconditional scenario now covers today.
      //
      // What this test guards is therefore permanent, not provisional. Adding a
      // selector would have to change this file, which is the point: it makes that a
      // deliberate act rather than an accident. What it must not do is be deleted —
      // which is why the requirement, not this comment, is what now holds it up.
      const session = sessionOver(providerReturning({}));

      const { container } = render(<App session={session} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      // No provider-picking control of any kind.
      expect(container.querySelector("select")).toBeNull();
      expect(screen.queryByRole("combobox")).toBeNull();
      expect(screen.queryByRole("listbox")).toBeNull();

      // GOAL §3: the header advertises no provider. It carries only product facts.
      expect(headerText()).not.toContain("Guerrilla Mail");
      expect(headerText()).toContain("SpectreMail");
      expect(visibleText(), "no provider this website cannot reach").not.toMatch(
        /mail\.tm|mail\.gw|dropmail/i,
      );
      expect(providerChoiceClaims(visibleText())).toEqual([]);
    });

    it("advertises no provider in the header in any state", async () => {
      // `website-client`'s unconditional scenario says "WHEN the website is displayed
      // in any state". The test above covers `ready` only, and `ready` is the state
      // least likely to lose a shared block: the limits list is rendered outside every
      // conditional, so a change that moved it into one branch would keep this state
      // green and drop it from the other two.
      //
      // Each state is therefore rendered for real. Nothing is asserted about a string
      // the page never produced.
      //
      // `headerText()` rather than `visibleText()`: a whole-page search is satisfied
      // by provider prose in a failure message, so it would pass with a header ad.
      const pending = new Promise<Mailbox>(() => undefined);
      const creating = sessionOver(providerReturning({ create: () => pending }));

      const { container: creatingContainer } = render(
        <App session={creating} storage={EMPTY_STORE} />,
      );
      await screen.findByTestId("creating");
      expect(creatingContainer.querySelector("select")).toBeNull();
      expect(headerText()).not.toContain("Guerrilla Mail");
      expect(providerChoiceClaims(visibleText())).toEqual([]);

      cleanup();
      vi.restoreAllMocks();

      const failed = sessionOver(
        providerReturning({
          failWith: {
            code: NormalizedErrorCode.NETWORK_ERROR,
            provider: "guerrilla",
            description: "The request never reached the provider.",
            cause: new Error("network down"),
          },
        }),
      );
      render(<App session={failed} storage={EMPTY_STORE} />);
      await screen.findByTestId("failure-explanation");

      expect(document.querySelector("select")).toBeNull();
      expect(headerText()).not.toContain("Guerrilla Mail");
      expect(providerChoiceClaims(visibleText())).toEqual([]);
    });

    it("catches a page that describes its missing provider choice as forthcoming", async () => {
      // **The control the assertions above need.** A rule that matches nothing passes
      // for the same reason a check narrower than its rule does: it reports no
      // violation because there is nothing to report, not because the page is clean.
      // The only way to tell the two apart is to feed the detector the phrasing it
      // exists to catch and watch it catch it.
      //
      // One fixture per form, not a gathered list. A single phrase that trips a
      // pattern containing five alternatives proves only that the pattern fires; it
      // proves nothing about the four alternatives, which is the sixteenth recorded
      // instance of a check narrower than the rule it documents.
      const fixtures = [
        "A provider selector is coming soon.",
        "Choosing a provider is not yet available.",
        "Mail.tm is planned for a later release.",
        "Other providers will be available in a future update.",
        "The provider options are missing from this page.",
        "Guerrilla Mail is an unavailable provider right now.",
      ];

      for (const fixture of fixtures) {
        expect(providerChoiceClaims(fixture)).not.toEqual([]);
      }

      // And the negative control: text that is honest, and mentions both a provider
      // and a limitation, must not trip it. Without this the rule could be satisfied
      // by a pattern so wide it rejected the page's real wording.
      const honest = [
        "It reaches Guerrilla Mail and nothing else.",
        "No server is involved. SpectreMail operates no backend and never relays a provider request.",
        // And the **current** wording of the code-and-link limit, which changed with
        // this slice. A negative control holding a sentence the page no longer prints
        // would still be honest text, so it would not report a defect here — but it
        // would also stop the control from being the page's own words, which is the
        // whole point of a control: it is what the rule must *not* fire on.
        "It copies a code and follows a link only when you ask it to.",
      ];

      expect(providerChoiceClaims(honest.join(" "))).toEqual([]);
    });

    it("starts a fresh mailbox after a reload instead of claiming the old one", async () => {
      // `mailbox-session`'s "A reload loses the session": the session SHALL NOT claim
      // to have recovered that mailbox, and SHALL open a new one or report none.
      //
      // This was **uncovered**, and the obvious mutation to try — a module-level
      // cache in `useMailboxSession` that returns the previous mailbox after a
      // remount — turned out to be caught only by *cross-test contamination*
      // through the shared module registry, by an unrelated test. A test that
      // passes for a reason other than the one it names is not coverage, which is
      // why this exists rather than relying on that accident.
      //
      // The reload is modelled the way jsdom allows: unmount, then mount a fresh
      // component against a *different* provider, which is what a real reload gives
      // you — a new session object and no memory of the old one.
      const first = sessionOver(providerReturning({ mailbox: mailbox("guerrilla-1") }));
      const { unmount } = render(<App session={first} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");
      expect(visibleText()).toContain("guerrilla-1@mail.example");
      unmount();

      // A fresh mount over a provider that hands out a different mailbox.
      const second = sessionOver(providerReturning({ mailbox: mailbox("guerrilla-2") }));
      render(<App session={second} storage={EMPTY_STORE} />);
      await screen.findByTestId("ready");

      // The new mailbox, and no trace of the old one. Claiming the first address
      // after a reload would show a user an address the page cannot prove it still
      // holds.
      expect(visibleText()).toContain("guerrilla-2@mail.example");
      expect(visibleText()).not.toContain("guerrilla-1@mail.example");
    });

    // The structural counterpart - that no file under `apps/` contains an escape hatch
    // at all - lives in `tests/architecture/boundaries.test.ts`, next to the other
    // boundary rules and using its comment-stripping helper. It is not duplicated here:
    // a copy in a test file would be a second definition of the rule that could drift
    // from the first, which is precisely the defect this repository has now recorded
    // eleven times.
  });
});
