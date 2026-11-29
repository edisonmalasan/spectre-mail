# Spec: SpectreMail

Status: current · Scope: balanced · Updated: 2026-11-30

This is a short overview of what the product does now and the boundaries it holds
to. It is not a transcription of every historical requirement; the measured
provider record is `docs/PROVIDERS.md`, the privacy claims are `docs/PRIVACY.md`,
and the visual rules are `DESIGN.md` and `docs/DESIGN_SYSTEM.md`.

**Part A — plain language (the user approves this part)**

SpectreMail gives a person a disposable email address they can read without
leaving the signup page or the website they are on. The website creates an address,
lists what arrives and opens a message. The browser extension does the same from a
popup and a side panel, can insert the address into a one-time-code field, and can
announce newly arrived mail. Both clients hold their own state on this device; no
account is created and no SpectreMail server is involved.

In scope: address creation, listing and opening messages, code and link detection,
local persistence and removal, in-page address insertion, mail announcements.

Out of scope: a backend or account system, a provider relay, other browsers than
Chromium, push delivery, and any claim about a provider's terms that has not been
measured.

Risks and tradeoffs: a temporary address is readable by whoever holds it; the
provider holds the mail and its retention applies; and no gate here reads a
rendered pixel or contacts a live provider, so neither appearance nor live
behaviour is established by these documents.

How "done" is judged: each Section below carries Given/When/Then criteria, and
each is checked by a test, a recorded measurement or a rule the project holds
itself to. A claim with no such support is recorded as a finding, not asserted.

## No SpectreMail-operated server

Given a website or extension client that needs provider data,
When it creates a mailbox, lists messages or opens a message,
Then the request goes directly to the provider origin and no SpectreMail-operated
server or relay is in the path, independent of what any provider's terms permit.

The website reaches `https://api.guerrillamail.com`; the extension reaches that
origin and `https://api.mail.tm`. Every provider response in this repository's
tests is a recorded one, and any other origin is aborted and named by the suite.

## No account or sign-up

Given a first visit to the website or a fresh extension install,
When the person asks for a temporary address,
Then the client asks the provider to create a mailbox and shows the address,
without asking the person to register, sign in, or supply a name or credentials
of their own.

The provider may hold an account for the address; SpectreMail holds no account of
the person and asks for nothing about them.

## No third-party assets

Given the built website, popup or side panel,
When it loads,
Then every stylesheet, script, font and image it uses comes from its own origin
and no asset is requested from another origin.

The brand mark is an inline SVG path, not an image file, and no image or font
request is made at all. No analytics script, font CDN, crash reporter or embedded
content is loaded.

## Only the hostname of the page beside the extension

Given the content script has inserted an address into a field on a page,
When the hostname association is written,
Then the key is the exact hostname of that page and the value is the mailbox id —
no URL, path, query string, page title, field name, form content or typed value is
stored, and no registrable-domain folding is applied.

`a.example.com` and `b.example.com` remain two different keys. The record is
written only after an insertion actually lands, never because a control was
offered or a field took focus, and it is removed with the whole storage area.

## No message body during a listing

Given a mailbox that holds messages,
When the client lists that mailbox,
Then it reads only message summaries and no message body; a body is fetched only
when that message is opened.

A body already read is retained, so reopening a message costs no new provider
request. A failed listing does not shed an already-read analysis, because a check
that taught the client nothing must not make it forget what it knew.

## Persisted state limited to two areas

Given either client writing state,
When that state is persisted,
Then it lands only in the website's IndexedDB `spectre-mail` database (`mailbox`
and `mailboxes` stores) or in the extension's `chrome.storage.local` (`current`,
`mailboxes`, `site-mailboxes` and `seen-messages`). No third area exists and no
copy is sent to a server.

Both clients remove the whole area through a two-step control whose first press
removes nothing. A refused removal is reported as refused, in the browser's own
words, because a queued removal completes when another tab closes and neither
success nor safety can be promised.

**Part B — technical notes (agent detail)**

### Design

The product is layered: provider adapter, normalized domain, parser, storage,
client. Each layer is only useful once the one below it exists and is verified.
Both clients consume the same shared packages; neither names a provider wire
field. The only accent in the visual system is one restrained spectral violet,
with one breakpoint, one column for reading and token-driven values in both
declared schemes.

### Data

The website uses two IndexedDB stores written in one transaction, so a mailbox is
never in one store and absent from the other. The extension uses four keys in
`chrome.storage.local`. The hostname association holds a hostname and a mailbox
id; the seen-message record holds ids only — no sender, subject or body.

### Interfaces

`MailProvider` is the single provider contract and has no subscription method.
`SpectreStorage`, `SpectreMailboxes` and `SpectreSiteAssociations` are the storage
contracts. Presentational code reaches a session through `packages/mailbox`, and
the content script reaches storage through the platform module already owning the
extension global.

### Edge cases

A dead provider session is recognised by a top-level error, a non-array listing,
or an echoed address that disagrees; an absent address is not evidence of death.
A blocked IndexedDB removal rejects rather than waiting, because the wait ends
when some other tab closes. A lookup that fails is absorbed while a collection
read that fails is reported, because the two answer different questions.

### Security

Message text is never rendered as HTML and content types are not trusted. The
extension declares four permissions, each tied to a visible feature, and host
permissions are limited to the two provider origins in wildcard path form. No
credential crosses a message boundary that does not need it. No test contacts a
live provider; the two quarantined probes are the only live calls in the tree.

### Standards applied

- WCAG contrast arithmetic: declared colour pairs meet their declared threshold
  in both schemes (computed in `packages/ui/src/pairs.test.ts`).
- Chromium accessibility tree: landmark and operability claims are read from the
  platform over CDP, not from a role query in a substitute DOM.
- Given/When/Then acceptance criteria: each Section above states one testable
  property with a context, an action and an outcome.

### Citation anchors

The six headings above resolve to these slugs: `#no-spectremail-operated-server`,
`#no-account-or-sign-up`, `#no-third-party-assets`,
`#only-the-hostname-of-the-page-beside-the-extension`,
`#no-message-body-during-a-listing`, and `#persisted-state-limited-to-two-areas`.
