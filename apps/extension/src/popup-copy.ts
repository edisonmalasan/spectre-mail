/**
 * Every sentence the extension popup can say, as data.
 *
 * ## Why this is its own module
 *
 * **Because the website depicts this popup, and a depiction cannot be kept honest by review.**
 *
 * The website's `Extension preview` region names the regions and controls this popup renders.
 * Those names were written down here first, as a module-private constant, and a constant nobody
 * outside this file can read is a constant the website cannot derive its depiction from. So the
 * copy is exported, and a boundary assertion in `tests/architecture/boundaries.test.ts` resolves
 * every name the website's section declares against **this** object.
 *
 * That assertion is the whole point of the export. Without it, the website's depiction is a
 * hand-maintained copy that is correct on the day it is written and silently wrong after the
 * next change here — and a wrong depiction is worse than none, because a visitor reading it
 * learns something false about a product that does exist.
 *
 * ## Data rather than inline strings
 *
 * For the reason `apps/web/src/sections.ts` gives: a claim is reviewable beside the requirement
 * it satisfies, and a test can read what the product says without scraping rendered text for it.
 *
 * @module
 */

/** Every sentence the popup can say. */
export const POPUP_COPY = {
  booting: "Reading what this device saved",
  /** **Shown instead of a create action when the read failed.** */
  bootFailed: "SpectreMail could not read its own storage, so it will not create an address.",
  create: "Create an address",
  creating: "Asking for an address",
  /** Shown only when a reachable provider actually reported domains. */
  chooseDomain: "Choose a domain",
  /**
   * **The one template in this object.**
   *
   * It is resolved against a live provider name before it is rendered, so it cannot be
   * depicted as written — a preview printing `"Asking {provider} first"` would put a
   * substitution token on a marketing page. {@link POPUP_COPY_TEMPLATES} declares this
   * rather than leaving a reader to find it by searching for a brace.
   */
  reaching: "Asking {provider} first",
  copy: "Copy address",
  copied: "Copied.",
  copyFailed: "The clipboard refused. Select the address and copy it by hand.",

  /**
   * The Change control beside Copy, and the sentence it says while a replacement is outstanding.
   *
   * **This is a domain choice and not a provider choice.** The popup still offers no selector over
   * providers: a person choosing a domain is choosing one of the addresses the provider already
   * serves, not deciding which provider this client will contact.
   */
  change: "Change address",
  changing: "Asking for a new address",
  /**
   * **A refusal, not a verdict about the address on screen.** Nothing was substituted and the
   * previous mailbox is still shown, so this says neither that the address is gone nor that the
   * attempt is queued — both would be claims this popup cannot support.
   */
  changeFailed: "A replacement was not confirmed. The address above is unchanged.",
  /** The first row of a domain list, and it names no provider. */
  automatic: "Automatic",
  /** One usable-domain row. The domain is provider-reported data, never a literal in JSX. */
  domainOption: "@{domain}",

  /**
   * The three truth claims of M22, **each weaker than the one below it**.
   *
   * These are sentences the popup can report, not a single state machine: a domain being in a
   * catalog, a mailbox being provisioned, and mail actually arriving are three different facts.
   * The third is the one this product cannot establish — there is no external sender — so its
   * wording is fixed here and no successful create or recorded fixture may change it.
   */
  catalogAvailable: "Available in a provider catalog",
  provisioned: "Provisioned and confirmed by the provider",
  deliveryUnverified: "LIVE DELIVERY NOT VERIFIED",

  status: "Provider status",
  askStatus: "Check provider",
  unknown: "Not asked yet",
  inbox: "Inbox",
  check: "Check for mail",
  checking: "Checking",
  empty: "No mail has arrived.",
  /**
   * **A function of the count, and it has to be one.**
   *
   * It used to be `` `${COPY.checkFailed} ${COPY.count(n)}` `` — two adjacent expressions,
   * which is two text nodes. That renders identically and made the failure unreachable by any
   * text matcher: Testing Library reported the text "could be broken up by multiple elements"
   * and the element it printed was the *whole* popup. An assertion that cannot address what it
   * is about is not an assertion, so the sentence became a function of the count.
   *
   * **It is a function for the same reason the export matters**: a depiction can only show a
   * string, so a function-valued entry is one no depiction may claim to render.
   */
  count: (n: number): string => `${n} message${n === 1 ? "" : "s"}`,
  checkFailed: (n: number): string =>
    `The last check failed. The count below is the last one that succeeded: ${n} message${n === 1 ? "" : "s"}.`,
  /** **A stored mailbox the provider no longer honours is `expired`, not empty.** */
  expired: "This address no longer receives mail.",

  /** The listing's heading, and the reason it is separate from {@link COPY.count}. */
  messages: "Messages",
  /** Opening one listed message. */
  openMessage: "Read",
  /**
   * The accessible name of one listed message's open control, and a template rather than a
   * function for the same reason {@link POPUP_COPY.fillCode} is.
   *
   * **The visible label stays the short {@link POPUP_COPY.openMessage}**; this sentence is
   * carried by `aria-label` alone, so a list of rows heard one after another can be told apart
   * by the sender and subject each row already shows. Both values are provider-reported text
   * substituted verbatim, and the empty-subject fallback is the row's own {@link POPUP_COPY.noSubject}.
   */
  openMessageFor: "Read {subject} from {sender}",
  /** While a message is being opened. */
  reading: "Reading",
  /** A message that would not open. */
  readFailed: "That message could not be read.",
  /** Closing whatever is open, so the codes stop being offered. */
  closeMessage: "Close",
  /** The heading above the codes found in the message the user opened. */
  codes: "One-time codes in this message",
  /** A message the parser found no code in, after it read the whole body. */
  noCodes: "No one-time code was found in this message.",
  /** A message whose sender the provider gave as an empty string. */
  unnamedSender: "No sender",
  /**
   * A message whose subject the provider gave as an empty string.
   *
   * **A measurement rather than a hypothetical**, and the same one {@link unnamedSender} rests on: a
   * real Guerrilla Mail message arrived with an empty subject while its sender and body were present
   * (`docs/PROVIDERS.md`, run `2026-10-01T18-08-41-251Z`). An empty subject renders as an empty box,
   * which in a grid row collapses to the gap between two other fields and reads as a rendering fault
   * rather than as a message with no subject.
   */
  noSubject: "No subject",
  /** A page answered that it is not the top-level document. */
  fillNotTopFrame: "That is not the top of that page, so nothing was filled.",

  /**
   * **The second template, and a template rather than a function of the code.**
   *
   * The code is a detection this product did not invent and must not alter, so it is substituted
   * verbatim the way the provider's own name is — and a template is declared in
   * {@link POPUP_COPY_TEMPLATES}, which is what stops a depiction from printing `{code}`.
   *
   * **`{code}` and not the value itself, and not an index.** The person pressing this is looking at
   * the code on the line above; what they are *not* sure of is which field on somebody else's page
   * it is for, and the control's name says what pressing it will do.
   */
  fillCode: "Fill in code {code}",

  /** While a delivery is outstanding. */
  filling: "Sending…",
  /** The page confirmed the code is in one of its fields. */
  fillFilled: "The code is in the page.",
  /** The page found more than one field and is asking. */
  fillAsked: "The page is asking which field to fill.",
  /** The page has no field this extension will put a code into. */
  fillNoField: "That page has no one-time-code field.",
  /** Every qualifying field already holds text. */
  fillFieldHoldsText: "The only field on that page already has something in it.",
  /** Nothing was sent because this extension could not name a tab. */
  fillNoTab: "Could not find which page to send it to.",
  /**
   * **The line that keeps this requirement, and it is a refusal rather than a verdict.**
   *
   * No page confirmed anything, so nothing is claimed about what happened: not that the code went
   * in, and not that it did not. `extension-client` requires the popup to report that it *could not
   * confirm*, and this is that sentence.
   */
  fillUnconfirmed: "Could not confirm the code went into the page.",
} as const;

/**
 * The entries carrying a substitution token.
 *
 * **Declared rather than discovered, because a discovered one is not a check.** A rule that
 * scans for a brace and exempts what it finds enforces nothing — it agrees with every input,
 * including a new template added next month. Declaring the list means a *second* token fails,
 * which is the only direction in which this can fail.
 */
export const POPUP_COPY_TEMPLATES: readonly string[] = [
  "reaching",
  "domainOption",
  "openMessageFor",
  "fillCode",
];

/** Every entry name, for a caller that resolves names rather than holding them. */
export const POPUP_COPY_KEYS = Object.keys(POPUP_COPY);

/**
 * The three claims, named once and read from {@link POPUP_COPY} rather than spelled again.
 *
 * **Derived, not declared a second time.** A second table of the same sentences would be the
 * shape this repository records as a defect: a copy edit would leave the two disagreeing, and a
 * rule reading one would keep agreeing with itself while the popup said something else.
 */
export const ADDRESS_TRUTH = {
  catalogAvailable: POPUP_COPY.catalogAvailable,
  provisioned: POPUP_COPY.provisioned,
  deliveryUnverified: POPUP_COPY.deliveryUnverified,
} as const;

/** What the client is entitled to report after one observation. */
export interface AddressTruthReport {
  /** The domain appeared in a provider's catalog. */
  readonly catalogAvailable: boolean;
  /** The provider confirmed that it provisioned a mailbox. */
  readonly provisionedByProvider: boolean;
  /** The delivery claim, which stays unverified until an external sender is observed. */
  readonly delivery: string;
}

/**
 * Report the three claims from the evidence this client can actually hold.
 *
 * **`recorded` is accepted and deliberately refused permission to change the outcome.** A
 * recorded response may show a provider confirming a mailbox, so provisioning can be true from
 * one; what it can never be is evidence that a person received mail. The function takes no
 * "delivery verified" input at all: no caller in this build can supply one, so the claim is
 * unrepresentable rather than merely unsupplied.
 */
export function reportAddressTruth(evidence: {
  readonly inCatalog: boolean;
  readonly providerConfirmed: boolean;
  readonly recorded: boolean;
}): AddressTruthReport {
  return {
    catalogAvailable: evidence.inCatalog,
    provisionedByProvider: evidence.providerConfirmed,
    delivery: ADDRESS_TRUTH.deliveryUnverified,
  };
}
