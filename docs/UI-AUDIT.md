# UI audit — Emil Kowalski design-engineering criteria

Date: 2026-12-06. Method: three read-only audit legs (website; extension
popup/panel; in-page control + motion tokens) against the installed
`emil-design-eng` skill, its required Before/After/Why table format and its
review checklist. Project tokens and `DESIGN.md` govern values; where an Emil
default conflicts with a declared project token or rule the finding is marked
DECISION instead of proposing an invented literal. Consolidated decisions were
ruled by the advisor (fresh context, under 300 words) per lead workflow.

Verification marking: **lead-verified** = the lead re-checked the cited code
(this report's High findings); **worker-reported** = cited file:line from the
audit leg, not independently re-read by the lead. Auditor note: project routing
runs every role on the same model, so the auditor is same-vendor in a fresh
context and shares the builders' blind spots.

## High findings (lead-verified)

| Before                                                                                                                                                                                                                                                                                 | After                                                                                                                                                  | Why                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| No `:active` press feedback in any client; feedback is hover repaint only, so keyboard activation of the extension primary shows no state change (web `styles.css` has no `:active` rule; extension `styles.css:494-499` admits the keyboard case in a comment and implements nothing) | Declared `translateY(1px)` press on `:active`, transform suppressed for keyboard activation; token timing only if a transition is admitted (ruling D1) | Press must confirm instantly (100–160ms per Emil; project form is the declared 1px translation, not `scale(0.97)` — "Nothing scales", DESIGN.md:392) |
| In-page shadow sheet uses literal `#7c6cf0` as focus ring/preferred border behind a comment claiming it equals the declared accent (`affordance.ts:120,132,203-205,226`); declared accents are `#5a3fd0` light / `#a48cf5` dark (`tokens.css:34,112`)                                  | Generate the inline sheet from `tokens.ts` (ruling D2); neutral outer ring so the accent ring reads on arbitrary host backgrounds                      | Drift has already happened behind a false-equivalence comment; the literal sweep covers the built popup sheet, not inline shadow text                |
| No `@media (hover: hover) and (pointer: fine)` gate anywhere; bare `:hover` repaints in web, extension and shadow styles                                                                                                                                                               | Gate every hover rule behind `(hover: hover) and (pointer: fine)`                                                                                      | Ungated hover sticks after touch taps until the next tap elsewhere                                                                                   |

## Website findings (worker-reported)

| Before                                                                                                                                                          | After                                                                                                | Why                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `.control` has no `:hover` rule; primary hover restates the rest fill (no-op)                                                                                   | Empty-on-hover to `--surface-sunken` for both (ruling D3)                                            | Retry/Back/Copy-code controls give mouse users no hover affordance                                                  |
| Copy/toast feedback uses state-class keyframes that do not replay on repeat copy (`Address.tsx:27`, keyed state never changes)                                  | Re-trigger the animation per press (ruling D5); no exit tokens                                       | Keyframes on rapidly-triggered UI do not retarget; repeat copy currently shows nothing new                          |
| Domain picker is an absolute popover with no entrance, no origin, no initial focus (`styles.css:236-246`, `ActionToolbar.tsx:151-164`)                          | Restructure to inline expansion (ruling D4)                                                          | The declared No Overlap Rule prohibits popovers; origin-aware polish would still violate it                         |
| `.toolbar__button:hover` applies while disabled                                                                                                                 | `:hover:not(:disabled)` in the hover gate; busy treatment per ruling D7                              | A mid-change button still paints hover                                                                              |
| Failure regions (`.region--alert`) style no headings; UA-default h2/h4 render inside the dark hero                                                              | Declared type steps/weights plus a measured danger pair through the token/pairs regimen; no literals | Unstyled failure type contradicts declared weights, and the danger ink on the console surface is an unmeasured pair |
| Dimmed text via raw `opacity` (0.7–0.85) on header pill, lede, footer note                                                                                      | Declared ink tokens / declared pairs only                                                            | Opacity over the console surface is outside the measured contrast regimen                                           |
| Domain-picker options ≈37–40px tall (token arithmetic); no tap-highlight reset                                                                                  | Minimum block size from an existing token (precedent `--space-7`)                                    | Picker is the primary touch path for Change                                                                         |
| Shipped stylesheet contradicts DESIGN.md: pill radii, mono control/prose labels, breakpoint hides pills and shrinks type, row tint fill, 2px dashed hero border | Restyle shipped CSS back to DESIGN.md (ruling D6), as its own staged visual change                   | Two declared systems currently contradict; undeclared reference geometry must not silently become spec              |

Checked clean: no `transition: all` (no transitions at all), no `scale(0)`
entries, no `ease-in` (declared curve is strong ease-out family), no duration
over 300ms (120/150/200ms tokens), no keyboard-action animation, reduced-motion
removal complete on website, focus-visible ring matches the declared form,
poll-driven row identity preserved.

## Extension popup/panel findings (worker-reported)

| Before                                                                                                                                                  | After                                                                         | Why                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Focus drops to `<body>` when a focused control unmounts (domain choice, removal confirm); opening a message mounts content far below with no focus move | Declared focus handling per ruling D8                                         | Keyboard users lose their place; next Tab lands on the wrong row control                            |
| Mailbox chooser is a radiogroup of tabbable buttons; arrow keys inert                                                                                   | Roving tabindex + arrow keys (ruling D8)                                      | A radiogroup promises the radio keyboard pattern                                                    |
| Every row button is named "Read"; every link "Open this link"                                                                                           | Accessible names include sender/subject (rows) or host (links)                | Indistinguishable names give keyboard/screen-reader users no way to choose                          |
| Checked chooser entry and hovered entry share the same sunken fill                                                                                      | Differentiate selected from hovered states                                    | Hovering an unchosen mailbox makes it look chosen                                                   |
| Destructive confirm and cancel are identical adjacent buttons                                                                                           | Differentiate the confirm and separate the pair (ruling D9)                   | Two identical clicks are weak motor friction for an irreversible action                             |
| Long addresses in chooser rows wrap mid-domain (`overflow-wrap: anywhere`, no break opportunity)                                                        | Reuse the `<wbr>` address treatment from the main address display             | A domain split mid-word is an address copied wrong                                                  |
| Code/link lists unstyled; one dead `li` rule selects nothing; domain rows stay enabled while a create is in flight                                      | Style/reset lists deliberately, delete dead rule, disable rows while creating | Unfinished-looking defaults and an operable-while-busy control                                      |
| No entrance/exit/stagger motion (deferral declared in the stylesheet)                                                                                   | Accepted as declared (ruling D5)                                              | Occasional surfaces could animate, but instant mount is the recorded tradeoff; no literals invented |

Checked clean: focus ring present on every control shape, disabled state is a
declared pair (never opacity), main address breaks correctly at 304px, no
popover exists, removal copy/two-step structure is sound, per-code labels
identify their target.

## In-page control and tokens (worker-reported)

| Before                                                                                                               | After                                                                          | Why                                                                                            |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Shadow styles are entirely literal CSS (palette, type, spacing), of which the accent is only the proven-drifted part | Generated inline sheet from `tokens.ts` (ruling D2)                            | Shadow isolation rightly prevents reading page styles; it does not justify ungoverned literals |
| In-flow insertion shoves following form content; label swaps resize the control and can overflow narrow forms        | Accepted under the No Overlap Rule (no overlay product change)                 | Inherent to the in-flow premise on hostile pages; recorded, not silently fixed                 |
| No reduced-motion block in shadow styles; extension popup block is empty                                             | Removal block added with any press motion (project style: remove, not shorten) | Latent today (nothing animates there); must not become a gap when press feedback lands         |
| Materialisations simultaneous at 0ms delay                                                                           | Accepted as declared (ruling D5)                                               | Rows arrive in bursts by declared rationale; a stagger token would be new governance           |

Checked clean: no `transition: all`, no `scale(0)`, no `ease-in`, no literal
durations in shipped CSS, shadow isolation sound (`:host { all: initial }`, one
shared sheet), entrances animate only opacity/filter/transform.

## Advisor rulings (decisions D1–D9)

| #   | Ruling             | Meaning                                                                                                  |
| --- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| D1  | (a) project form   | `translateY(1px)` press, no scale; suppress transform for keyboard activation                            |
| D2  | (b) generate       | Inline shadow sheet generated from `tokens.ts`; neutral outer ring                                       |
| D3  | (a) empty-on-hover | One quiet hover behaviour on both clients (sunken fill)                                                  |
| D4  | (b) inline         | Domain picker becomes inline expansion, not a polished popover                                           |
| D5  | (a) accept         | Instant exits and simultaneous entrances stay declared; fix copy replay by re-triggering, no exit tokens |
| D6  | (b) restyle back   | Shipped CSS returns to DESIGN.md values; reference geometry does not become spec silently                |
| D7  | (a) busy           | Busy cursor + `aria-busy` for in-flight controls; quiet disabled only when not actionable                |
| D8  | (a) required       | Focus handling and roving-tabindex radiogroup are baseline operability, scheduled, not deferred          |
| D9  | (a) differentiate  | Lift the no-fifth-hook constraint; visually separate the destructive confirm                             |

## Fix order (advisor top 3, then the rest)

1. **D1 press feedback everywhere** — `:active` translateY(1px), keyboard-suppressed, all surfaces incl. shadow sheet with its reduced-motion block.
2. **D8 focus + radiogroup** — focus restore/move on unmount/open, roving tabindex arrows.
3. **D2 shadow sheet generation** — from `tokens.ts`, drift-proof, neutral outer ring.
4. Hover gating `(hover: hover) and (pointer: fine)` + `hover:not(:disabled)`; D3 hover unification.
5. Accessible names (Read/link targets), chooser selected≠hover, `<wbr>` in chooser rows, dead CSS removal, disable domain rows while creating, code/link list styling.
6. D7 busy treatment uniform; failure-region type + measured danger pair via token regimen; opacity-dimmed text to declared pairs; picker tap-target minimum.
7. D9 destructive-confirm differentiation (constraint lift).
8. D4 picker restructure to inline expansion; D6 restyle-back-to-DESIGN.md — each a separate staged visual change with browser-tier verification.

Accepted without further work: instant exits, simultaneous entrances, in-page
layout push under the No Overlap Rule, popup↔panel `MessageSurface` divergence
(documented deliberate), project reduced-motion doctrine (remove, not soften).

## Not verified

Rendered pixels, real-device touch behaviour, computed contrast ratios, focus
order and screen-reader behaviour in a browser, shadow-ring contrast against
arbitrary host backgrounds, and motion feel at speed — this audit read source
and docs only. No browser was run.
