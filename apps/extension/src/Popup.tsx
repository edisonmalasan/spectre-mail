/**
 * The popup.
 *
 * ## What this milestone's popup does, and what it deliberately does not
 *
 * The roadmap's first-extension-milestone list is: create mailbox, copy address, view
 * provider, view status, basic inbox count. All five are here, and **one of them is
 * smaller than the roadmap's wording suggests**: the inbox count comes from an explicit
 * check the user asked for, because per `design.md` D1 no background context is polling.
 *
 * That is a real reduction and it is stated rather than dressed up. What it costs is that
 * the count is not live; what it buys is that nothing in this client depends on a service
 * worker's lifetime nobody in this repository has measured.
 *
 * ## Every mailbox operation goes through the shared session
 *
 * There is no provider call, no parsing, and no lifecycle logic in this file. The popup
 * renders what `packages/mailbox` reports, which is what makes this milestone's claim — a
 * second client over the same packages — testable rather than aspirational.
 *
 * ## No provider selector
 *
 * This client reaches two providers, so a selector becomes meaningful here in a way it is
 * not on the website. It is still not offered, and the reason is about what the control
 * would *do* rather than what it would *say*: at this milestone choosing is not a user
 * action, it is a disclosure. The popup names the provider it will reach, and after a
 * mailbox exists it names the one that **actually served it** — which is the claim that
 * matters, because a fallback presented as the primary would tell the user their mail
 * lives somewhere it does not.
 *
 * ## Why the heading renders a value in all three of its branches
 *
 * **This component used to spell the product's public name as a bare literal three times**, one
 * per return branch, ten lines from a `popup-copy.ts` that already exists. It now renders the one
 * value `@spectre-mail/ui` exports as `PRODUCT_NAME` in all three - **three references is the
 * measurement, one is the claim**: a fourth branch added tomorrow and left alone is reported by name
 * rather than counted. `main.tsx` owns a fourth heading, in the storage-not-ready branch this
 * component does not have, and it renders the same value; both are declared in the surface table
 * `docs/BRANDING.md` carries, and `tests/architecture/branding-audit.test.ts` resolves that table
 * against the tree in both directions.
 *
 * @module
 */

import { useCallback, useEffect, useRef, useState } from "react";

import type { Mailbox } from "@spectre-mail/core";
import { holdsMailbox } from "@spectre-mail/mailbox";
import type {
  InboxState,
  MailboxSession,
  ProviderHealth,
  SessionState,
} from "@spectre-mail/mailbox";
import { PRODUCT_NAME } from "@spectre-mail/ui/name";

import { findActiveTab, sendToTab } from "./extension-platform";
import { fillCodeRequest, readFillCodeAnswer } from "./protocol";
import { createDomainCatalog } from "@spectre-mail/providers";
import type { Domain } from "@spectre-mail/core";
import { AddressText } from "./address-text";
import {
  diagnosticReport,
  emptyInPageAnswers,
  EXTENSION_DIAGNOSTIC_LABELS,
  observeInPageAnswer,
  type InPageAnswers,
} from "./diagnostic";
import { providerDisplayName } from "./provider-config";
import { PopupDiagnostic } from "./PopupDiagnostic";
import { useSessionDiagnostic } from "./useSessionDiagnostic";
import { MessageList, OpenedMessageView } from "./MessageSurface";
import type { CopyState, FillReport } from "./MessageSurface";
import { POPUP_COPY } from "./popup-copy";

/**
 * The slice of this client's storage this component uses.
 *
 * **`addMailbox` rather than `saveMailbox`,** because this device holds several mailboxes and every
 * reader in this client now consults the collection. A write to the singular record would leave the
 * popup showing one address while the in-page control offered another.
 */
export interface PopupStorage {
  /** The mailbox this device would insert today, or `null` when it holds none. */
  loadMailbox(): Promise<Mailbox | null>;
  addMailbox(mailbox: Mailbox): Promise<void>;
}

export interface PopupProps {
  /**
   * The session to render.
   *
   * Injected rather than built here, so a test can hand over a session over a recording
   * transport and this file contains no provider wiring at all.
   */
  readonly session: MailboxSession;
  /** Where the popup persists its mailbox. */
  readonly storage: PopupStorage;
  /** The provider this client reaches first, named before any mailbox exists. */
  readonly primaryProviderName: string;
  /**
   * What this build calls each provider it declares, by identifier.
   *
   * **Required rather than optional, and the reason is the requirement this prop satisfies.**
   * `surface-hierarchy` requires a surface to name a provider by the display name the abstraction
   * declares for it, and an optional map would make the id the default — so a composition that forgot
   * the prop would render `mailtm` and every test written against it would agree. `App.tsx` supplies
   * it from the same manager the session was built over, which is what keeps the two from disagreeing.
   *
   * **The map rather than a lookup function**, because a surface must be able to name a provider this
   * build no longer offers; `providerDisplayName` carries the fallback and the reasoning.
   */
  readonly providerNames: Readonly<Record<string, string>>;
  /**
   * Told when the boot read has finished, and whether it found a mailbox.
   *
   * **`blocked` is a separate signal from `null`**, because `SpectreStorage` reserves
   * `null` for "nothing stored" and rejects for "could not read". Collapsing them would
   * tell a user who came back for their address that they had none — and then offer to
   * make a new one, overwriting the one they came back for.
   */
  readonly onBooted?: (stored: Mailbox | null, blocked: boolean) => void;
  /**
   * Asked to arm the background schedule once this component has stored a mailbox of its own.
   *
   * **Required rather than optional, and the reason is a browser case.** This popup creates a mailbox
   * in its own context — it is not the delegated path the worker arms on — so a composition that
   * omitted this prop would silently ship a device that is told about nothing until the next browser
   * start. An optional seam would make that state reachable by forgetting an argument, and a
   * requirement that is only met when someone remembers is not a requirement.
   *
   * **Returns whatever the background context answered, and this component reads none of it.** The
   * arming is a side effect that follows a write that has already succeeded; making the create
   * control wait on it, or report it, would put a schedule into the answer of a request about a
   * mailbox. The value is returned rather than dropped at the call site so the signature can say what
   * it is without this component having to know that nothing reads it.
   */
  readonly requestBackgroundAlarm: () => Promise<unknown>;
}

/**
 * **The popup's copy lives in `popup-copy.ts`, and that is a change of address rather than of
 * content.** It was declared here, module-private, and a constant no other module can read is
 * one the website's `Extension preview` region cannot derive its depiction from — so the
 * website would have hand-copied the strings below and a rename here would have left the page
 * describing a popup that no longer exists. See that module's own note for the assertion that
 * now guards it.
 */
const COPY = POPUP_COPY;

export function Popup({
  session,
  storage,
  primaryProviderName,
  providerNames,
  onBooted,
  requestBackgroundAlarm,
}: PopupProps) {
  const [state, setState] = useState<SessionState>(() => session.current());
  const [copy, setCopy] = useState<CopyState>("idle");
  const [health, setHealth] = useState<ProviderHealth | null>(null);
  const [fill, setFill] = useState<FillReport>({ kind: "idle" });
  const [changing, setChanging] = useState(false);
  const [changeFailure, setChangeFailure] = useState(false);

  /**
   * The request generation, incremented once per mailbox operation.
   *
   * **`subscribe` publishes without request identity**, so an answer from an older run can
   * arrive after a newer one has already delivered its mailbox. The promise handler compares
   * its token against this ref and drops a stale answer; only the newest run is allowed to
   * write state, persistence or the opened-message selection.
   */
  const generation = useRef(0);
  /**
   * How many replacement runs are outstanding. While one is, the `creating`, `ready` and
   * `failed` transitions published by the session are left to the generation-guarded promise
   * handler, which is what keeps the previous mailbox and its opened message on screen until
   * the provider actually confirms the replacement.
   */
  const changeInFlight = useRef(0);
  /** The one coalescing guard: repeated presses of Change issue at most one request. */
  const changePending = useRef(false);

  /**
   * The in-page answers this session has seen, counted.
   *
   * **A ref, and not state, because the count is read on demand and nothing re-renders for
   * it** -- and because a count that re-rendered the popup on every answer would be a count
   * that moved the control the person was about to press.
   *
   * **The answers are counted where they happen**, which is this popup: it is the surface that
   * asks the page to fill a field, so it is the surface that is told what the page answered.
   */
  const [inPageAnswers, setInPageAnswers] = useState<InPageAnswers>(emptyInPageAnswers);
  /**
   * The session's own report, counted as the session goes.
   *
   * **Called here, beside the popup's other state, and not further down** -- the popup has
   * early returns, and a hook called after one has a call order that depends on the props.
   * That is this file's own rule, and it is the reason the storage and the session above are
   * unconditional too.
   */
  const diagnostic = useSessionDiagnostic(state);

  const [boot, setBoot] = useState<{ readonly done: boolean; readonly blocked: boolean }>({
    done: false,
    blocked: false,
  });

  useEffect(
    () =>
      session.subscribe((next) => {
        // A replacement publishes `creating` before the provider answers and its outcome
        // before its promise settles. Neither publish carries a generation, so while a
        // replacement is in flight they are left to the guarded handler below — applying
        // them here is exactly how a stale answer would replace a newer mailbox or clear a
        // reader selection the previous mailbox still owns.
        if (
          changeInFlight.current > 0 &&
          (next.kind === "creating" || next.kind === "ready" || next.kind === "failed")
        ) {
          return;
        }
        setState(next);
      }),
    [session],
  );

  useEffect(() => {
    if (boot.done) return;

    void (async () => {
      try {
        const stored = await storage.loadMailbox();
        // **`restore` only when there is something to restore.** Handing it `null`
        // delegates to `open()`, which would create a mailbox during boot — so a popup
        // that simply opened would manufacture an address the user never asked for, on
        // every visit, before they had pressed anything.
        if (stored !== null) {
          await session.restore(stored);
        }
        setBoot({ done: true, blocked: false });
        onBooted?.(stored, false);
      } catch {
        // **Reported, not treated as absence.** See `onBooted`'s note.
        setBoot({ done: true, blocked: true });
        onBooted?.(null, true);
      }
    })();
  }, [boot.done, onBooted, session, storage]);

  const mailbox = holdsMailbox(state) ? state.mailbox : null;

  /**
   * What is open, or `null` where the session's state carries no notion of an open message.
   *
   * **`failed` is the one variant without one**, and it is a variant that only exists when there is
   * no mailbox — so the two facts the render needs are the same fact. Reading `state.opened`
   * directly would be a property access the compiler reports as absent on one variant of seven,
   * which is exactly the kind of thing that gets `as`-ed away.
   */
  const opened = "opened" in state ? state.opened : null;

  /**
   * Focus receivers and trackers for the transitions that unmount the focused control.
   *
   * **Refs, not state**, because a focus move is an effect of a render already committed and
   * nothing re-renders for it. `previousOpenedKindRef` starts `null` so the effect below
   * records the kind it first sees instead of stealing focus for a message that was already
   * open when this popup mounted.
   */
  const domainToggleRef = useRef<HTMLButtonElement | null>(null);
  const addressHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const inboxHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const messageHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const openerIdRef = useRef<string | null>(null);
  const closeInitiatedRef = useRef(false);
  const previousOpenedKindRef = useRef<string | null>(null);
  const mailboxArrivalFocusRef = useRef(false);

  const openedKind = opened?.kind ?? "none";

  useEffect(() => {
    const previous = previousOpenedKindRef.current;
    previousOpenedKindRef.current = openedKind;
    if (previous === null) return;

    if (previous === "none" && openedKind !== "none") {
      // **The section heading, not the Close control.** It is the one element present in
      // every opened kind (`opening` and `openFailed` have no message heading of their
      // own), it announces the region, and Tab from it walks the message's controls in DOM
      // order. Close is rendered last, so focusing it would skip the codes and links.
      messageHeadingRef.current?.focus();
      return;
    }

    if (previous !== "none" && openedKind === "none" && closeInitiatedRef.current) {
      closeInitiatedRef.current = false;
      const openerId = openerIdRef.current;
      const opener =
        openerId === null
          ? undefined
          : [...document.querySelectorAll<HTMLElement>("[data-message-id]")].find(
              (candidate) => candidate.dataset.messageId === openerId,
            );
      // **The inbox heading is the named fallback** for a refresh that removed the opener
      // row while its message was open: it survives every listing shape and names the
      // section the person is back in.
      (opener ?? inboxHeadingRef.current)?.focus();
    }
  }, [openedKind]);

  useEffect(() => {
    if (mailbox === null || !mailboxArrivalFocusRef.current) return;
    mailboxArrivalFocusRef.current = false;
    if (document.activeElement === document.body) {
      addressHeadingRef.current?.focus();
    }
  }, [mailbox]);

  /**
   * Domains come only from a provider's own listDomains() answer, loaded through the
   * shared catalog. The extension's host permissions reach Mail.tm, so this list is
   * real; an empty list (e.g. Guerrilla only) leaves automatic creation as the choice.
   *
   * **Declared before the callbacks that read them.** `create` and `change` close over
   * `setShowDomains` to dismiss the domain list when an operation starts; a declaration
   * below those callbacks is a use-before-declaration that the compiler tolerates and
   * `react-hooks/immutability` reports.
   */
  const [domains, setDomains] = useState<readonly Domain[]>([]);
  const [showDomains, setShowDomains] = useState(false);

  const create = useCallback(
    (domain?: Domain) => {
      // **The list closes when a create starts, as `change` below already does.** The
      // create branch was the one path that left it open: pressing the primary control
      // while it stood open kept its rows operable for the whole flight, and a row press
      // then started a second create over the first. Closing here makes both entries
      // (primary and row) behave the one way; the toggle stays enabled, so reopening the
      // list during the flight shows its rows disabled instead (see `DomainChoices`).
      setShowDomains(false);
      // **Every run takes a token, and only the newest answer may write.** The session
      // publishes its outcome before this promise settles, so a handler that applied every
      // answer would let a slow create overwrite a mailbox a later run already delivered.
      const token = ++generation.current;
      mailboxArrivalFocusRef.current = true;
      void session.open(domain).then((next) => {
        if (token !== generation.current) return;
        setState(next);
        if (!holdsMailbox(next)) {
          mailboxArrivalFocusRef.current = false;
          return;
        }
        // **Persisted only after the provider confirms it.** `docs/PROVIDERS.md` records
        // an unrecognised Guerrilla session answering `HTTP 200` with an empty inbox, so
        // "nothing has arrived" and "this address is gone" are the same response — a
        // mailbox stored before the provider confirmed it would be offered back as though
        // it worked.
        void (async () => {
          await storage.addMailbox(next.mailbox);
          /**
           * **And the schedule is asked for here, after the write, and this line is the whole of a
           * defect a browser case found.**
           *
           * The background worker's alarm is reconciled wherever a mailbox is written. **This component
           * writes one itself**, so before this line existed the device that had just created an address
           * through the popup — the path a person takes — was left with **no alarm at all** until the next
           * browser start, and `e2e/background-check.spec.ts` reads exactly that from the platform.
           *
           * **Awaited, and nothing is done with the answer.** Awaiting is what keeps a refused channel
           * from becoming an unhandled rejection; the reply is unread because arming is a side effect that
           * follows a write which has already succeeded, and a create control that reported a schedule
           * failure would be reporting something the person cannot act on. `sendToBackground` resolves
           * `undefined` rather than rejecting, so there is no error here to swallow.
           */
          await requestBackgroundAlarm();
        })();
      });
    },
    [requestBackgroundAlarm, session, storage],
  );

  /**
   * Change the address, with the website's guard pattern at the popup's own layer.
   *
   * **Three properties, and each has a case in `Popup.test.tsx`:**
   * - repeated presses coalesce through `changePending`, so a rate-limited provider is
   *   asked once for two presses in the same window;
   * - a generation token drops a late answer from an older run;
   * - the previous state stays on screen until the provider confirms a `ready` mailbox.
   *   `changeInFlight` suppresses the session's unnumbered publishes, and only a confirmed
   *   answer calls `setState` — which is also what clears the previous opened message.
   */
  const change = useCallback(
    (domain?: Domain) => {
      if (changePending.current) return;
      changePending.current = true;
      changeInFlight.current += 1;
      const token = ++generation.current;
      setChanging(true);
      setShowDomains(false);

      void session.replace(domain).then(
        (next) => {
          changeInFlight.current -= 1;
          changePending.current = false;
          setChanging(false);
          if (token !== generation.current) return;

          // **Only a confirmed mailbox is applied.** Anything else is a refusal to replace,
          // not a new address: the previous mailbox and its opened message stay untouched.
          const confirmed = next.kind === "ready" ? next.mailbox : null;
          if (confirmed === null) {
            setChangeFailure(true);
            return;
          }
          setChangeFailure(false);
          setState(next);
          void (async () => {
            await storage.addMailbox(confirmed);
            await requestBackgroundAlarm();
          })();
        },
        () => {
          changeInFlight.current -= 1;
          changePending.current = false;
          setChanging(false);
          if (token !== generation.current) return;
          setChangeFailure(true);
        },
      );
    },
    [requestBackgroundAlarm, session, storage],
  );

  useEffect(() => {
    let cancelled = false;
    const catalogs = (session.providers ?? []).map((provider) => createDomainCatalog(provider));
    void Promise.all(catalogs.map((catalog) => catalog.listDomains())).then((lists) => {
      if (!cancelled) setDomains(lists.flat());
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const copyAddress = useCallback(async () => {
    if (mailbox === null) return;
    try {
      await navigator.clipboard.writeText(mailbox.address);
      setCopy("copied");
    } catch {
      // Swallowed and reported as state, for the reason `apps/web`'s `Address` gives:
      // the clipboard rejects for ordinary reasons, and an escaping rejection leaves a
      // button that looks like it worked and an address the user never received. The
      // address stays on screen either way, because selecting it by hand is a complete
      // answer to the same need.
      setCopy("failed");
    }
  }, [mailbox]);

  /**
   * Hand `code` to the page this extension is looking at, and report what it answered.
   *
   * **Three facts, in this order, and each one is the reason the next is not reached.** Which tab,
   * then whether that page confirmed anything. **A tab that cannot be named is never replaced by
   * "some tab"** — `design.md` D1 measured what sending to every tab id does, and it is a delivery
   * to every page the user has open rather than a delivery.
   *
   * **The popup does not know what the page did, and does not guess.** It reads the answer through
   * `protocol.ts` and reports the variant it was given; `no answer at all` becomes *could not
   * confirm*, because a page that sent nothing has confirmed nothing and this popup is the only
   * place the claim could have been made.
   */
  const fillInto = useCallback(async (code: string) => {
    setFill({ kind: "sending" });

    const tabId = await findActiveTab();

    if (tabId === null) {
      setFill({ kind: "noTab" });
      return;
    }

    const answer = readFillCodeAnswer(await sendToTab(tabId, fillCodeRequest(code)));

    setFill(answer === null ? { kind: "unconfirmed" } : { kind: "answered", answer });

    // **The answer is counted, and the answer is the whole of what happened.** The page is not
    // read, the field is not named, and nothing about the document is kept -- the recogniser
    // already answered in a closed vocabulary that says what it did and why.
    setInPageAnswers((previous) =>
      answer === null
        ? observeInPageAnswer(previous, "unconfirmed")
        : observeInPageAnswer(previous, answer.kind),
    );
  }, []);

  const openMessage = useCallback(
    (id: string) => {
      openerIdRef.current = id;
      void session.openMessage(id);
    },
    [session],
  );

  const closeMessage = useCallback(() => {
    closeInitiatedRef.current = true;
    session.closeMessage();
  }, [session]);

  if (!boot.done) {
    return (
      <main className="popup" aria-busy="true">
        <h1 className="popup__heading">{PRODUCT_NAME}</h1>
        <p>{COPY.booting}</p>
      </main>
    );
  }

  if (boot.blocked) {
    // **No create action at all in this state**, rather than a disabled one. A button
    // that cannot act is a control misreporting the choice as unavailable, which is the
    // same reasoning `website-client` uses to forbid the website's provider selector.
    return (
      <main className="popup">
        <h1 className="popup__heading">{PRODUCT_NAME}</h1>
        <p role="alert">{COPY.bootFailed}</p>
      </main>
    );
  }

  return (
    <main className="popup">
      <h1 className="popup__heading">{PRODUCT_NAME}</h1>

      {mailbox === null ? (
        <section aria-labelledby="create-heading">
          <h2 id="create-heading">{COPY.reaching.replace("{provider}", primaryProviderName)}</h2>
          <button
            type="button"
            className="control control--primary"
            onClick={() => void create()}
            disabled={state.kind === "creating"}
            aria-busy={state.kind === "creating"}
          >
            {state.kind === "creating" ? COPY.creating : COPY.create}
          </button>
          {domains.length > 0 && (
            <>
              <button
                type="button"
                ref={domainToggleRef}
                className="control"
                onClick={() => setShowDomains((open) => !open)}
                aria-expanded={showDomains}
              >
                {COPY.chooseDomain}
              </button>
              {showDomains && (
                <DomainChoices
                  domains={domains}
                  label={COPY.chooseDomain}
                  disabled={state.kind === "creating"}
                  onChoose={(domain) => {
                    setShowDomains(false);
                    domainToggleRef.current?.focus();
                    create(domain);
                  }}
                />
              )}
            </>
          )}
        </section>
      ) : (
        <>
          <section aria-labelledby="address-heading">
            {/**
             * **The display name the abstraction declares, not the identifier.** Until
             * `surface-hierarchy` this heading rendered `mailbox.provider` - the id - so the popup's
             * most prominent label read `mailtm` while the surface above it said *"Asking Mail.tm
             * first"*. Measured: one surface named the same provider two ways. The fallback is the id
             * itself, which is the requirement rather than a defensive default: a stored mailbox
             * outlives the build that recorded it.
             */}
            <h2 id="address-heading" ref={addressHeadingRef} tabIndex={-1}>
              {providerDisplayName(providerNames, mailbox.provider)}
            </h2>
            {/**
             * **`AddressText`, so the address breaks after its `@` and nowhere else.** At
             * `--type-2xl` a 32-character Guerrilla address is wider than this surface's 304 px
             * content box, and `overflow-wrap: anywhere` alone would split it inside the domain -
             * which is a domain a person copies wrong.
             */}
            <p className="popup__address">
              <AddressText address={mailbox.address} />
            </p>
            <div className="popup__actions">
              <button type="button" className="control" onClick={() => void copyAddress()}>
                {COPY.copy}
              </button>
              {/**
               * **A domain choice, not a provider selector.** This client still offers no
               * control over which provider it contacts; pressing this opens the usable-domain
               * list with Automatic first, and a manual row is offered only when there is more
               * than one usable domain. It stays in the tab order beside Copy and its label is
               * a `POPUP_COPY` entry, never a JSX literal.
               */}
              <button
                type="button"
                ref={domainToggleRef}
                className="control"
                onClick={() => setShowDomains((open) => !open)}
                aria-expanded={showDomains}
              >
                {changing ? COPY.changing : COPY.change}
              </button>
            </div>
            {copy === "copied" && <p role="status">{COPY.copied}</p>}
            {copy === "failed" && <p role="status">{COPY.copyFailed}</p>}
            {changeFailure && <p role="alert">{COPY.changeFailed}</p>}
            {/**
             * **The third claim, reported in words rather than implied by a successful
             * create.** A provisioned address is not evidence that mail arrived: no external
             * sender has been observed here, so this line stays exactly the fixed unverified
             * sentence whatever a recorded fixture or a create answered.
             */}
            <p className="popup__truth">{COPY.deliveryUnverified}</p>
            {showDomains && (
              <DomainChoices
                domains={domains}
                label={COPY.change}
                disabled={changing}
                onChoose={(domain) => {
                  change(domain);
                  domainToggleRef.current?.focus();
                }}
              />
            )}
          </section>

          <section aria-labelledby="status-heading">
            <h2 id="status-heading">{COPY.status}</h2>
            <p data-testid="status">
              {health === null
                ? COPY.unknown
                : `${health.provider}: ${health.status}${
                    health.rateLimit === undefined ? "" : ` (${health.rateLimit})`
                  }`}
            </p>
            <button
              type="button"
              className="control"
              onClick={() => void session.health().then(setHealth)}
            >
              {COPY.askStatus}
            </button>
          </section>

          <section aria-labelledby="inbox-heading">
            <h2 id="inbox-heading" ref={inboxHeadingRef} tabIndex={-1}>
              {COPY.inbox}
            </h2>
            <InboxCount
              state={state.kind === "ready" ? state.inbox : { kind: "notStarted" }}
              expired={state.kind === "expired"}
            />
            <button
              type="button"
              className="control"
              onClick={() => void session.checkInbox()}
              disabled={mailbox === null}
            >
              {COPY.check}
            </button>
            {mailbox !== null && (
              <MessageList
                state={state.kind === "ready" ? state.inbox : { kind: "notStarted" }}
                onOpen={openMessage}
              />
            )}
          </section>

          {mailbox !== null && opened !== null && opened.kind !== "none" && (
            <section aria-labelledby="message-heading">
              <h2 id="message-heading" ref={messageHeadingRef} tabIndex={-1}>
                {COPY.messages}
              </h2>
              <OpenedMessageView
                opened={opened}
                onClose={closeMessage}
                fill={fill}
                onFill={(code) => void fillInto(code)}
              />
            </section>
          )}
        </>
      )}

      {/**
       * **The report of what this session did, and it comes last.**
       *
       * Until `surface-hierarchy` this component rendered **first** - 234 px, on a surface already
       * 863 px tall in a 760 px viewport - so the popup opened on an account of the session and put
       * the address a person came for below it. The panel already rendered it last, and `Panel.tsx`
       * records why: *"it is the only section here that is about the session rather than about the
       * device or the page."* **One component, two placements, and the one that contradicted the
       * reason written for it was the surface a person opens to copy an address.**
       *
       * **Its shape is still the claim about what it can leak**: it holds counts, normalized outcomes
       * and one elapsed duration, and nothing else - so a report that could not hold an address
       * cannot leak one, wherever on the surface it sits.
       *
       * **The in-page answers are counted here**, in the surface that is told them, for the same
       * reason.
       */}
      <PopupDiagnostic
        entries={diagnosticReport(diagnostic, inPageAnswers, EXTENSION_DIAGNOSTIC_LABELS).entries}
      />
    </main>
  );
}

/**
 * The usable-domain list, shared by first creation and by Change.
 *
 * **Automatic is first, and manual rows exist only when more than one usable domain was
 * reported** — the requirement's exact shape. One usable domain leaves nothing to choose
 * between, and a list that offered it as a choice would make a single option look like a
 * decision. Every string comes from `POPUP_COPY`, including the `@` prefix, so a rename in
 * copy is a rename on both surfaces that render this component.
 */
function DomainChoices({
  domains,
  label,
  disabled,
  onChoose,
}: {
  readonly domains: readonly Domain[];
  readonly label: string;
  /**
   * Whether a create or a replacement is already in flight.
   *
   * **A real `disabled`, as the primary create control and the delivery controls already
   * use** — not `aria-disabled`, which would leave a row pressable and rely on every
   * caller remembering to refuse it. Both call sites start their operation by closing
   * this list, so a row shown during a flight is one somebody reopened deliberately;
   * disabled is what it then has to say, and `aria-busy` carries the same state to
   * assistive technology (UI audit D7) — the rows are busy, not merely unavailable.
   * The toggle that opens the list is deliberately
   * not disabled: the Change branch's toggle already stays enabled while `changing`.
   */
  readonly disabled?: boolean;
  readonly onChoose: (domain?: Domain) => void;
}) {
  return (
    <div className="popup__domains" role="group" aria-label={label}>
      <button
        type="button"
        className="control"
        disabled={disabled}
        aria-busy={disabled}
        onClick={() => onChoose()}
      >
        {COPY.automatic}
      </button>
      {domains.length > 1 &&
        domains.map((domain) => (
          <button
            key={`${domain.provider}:${domain.id}`}
            type="button"
            className="control"
            disabled={disabled}
            aria-busy={disabled}
            onClick={() => onChoose(domain)}
          >
            {COPY.domainOption.replace("{domain}", domain.name)}
          </button>
        ))}
    </div>
  );
}

/**
 * The inbox count, from whatever the session already knows.
 *
 * **Never a request of its own.** The count is what the last check produced, so the popup
 * reports the session's state rather than asking the provider again — the same reason
 * the website's inbox retains a verdict the session already computed.
 *
 * `expired` is passed separately because an `expired` mailbox's state carries **no inbox
 * at all** — by design, so that rendering "no messages" for an address that cannot
 * receive any is unrepresentable rather than merely avoided.
 */
function InboxCount({ state, expired }: { readonly state: InboxState; readonly expired: boolean }) {
  if (expired) return <p>{COPY.expired}</p>;

  switch (state.kind) {
    case "checked": {
      const count = state.listing.messages.length;
      return <p>{count === 0 ? COPY.empty : COPY.count(count)}</p>;
    }
    case "checking":
      return <p>{COPY.checking}</p>;
    case "checkFailed":
      // **The last known listing, kept.** A failed check is a condition of the inbox,
      // not the loss of it — the same reason `checking` retains its listing.
      return <p>{COPY.checkFailed(state.listing.messages.length)}</p>;
    case "notStarted":
      return <p>{COPY.empty}</p>;
  }
}
