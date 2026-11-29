# AGENTS.md

## Model routing — project override (spectre-mail)

For this project only, **every role** uses the same model: **Hy4 flash Free — High** —
provider `opencode`, model id `opencode/hy4-flash-free`, variant `high`. This overrides
Agent-kit's global model routing for all roles (advisor, lead, implementation, bulk,
researcher, auditor, verifier and image), including the auditor. It does **not** modify
Agent-kit's global `MODELS.md`, `PREFS.md` or `routing.json`, and the managed
`agent-kit:start` / `agent-kit:end` block in `~/.claude/CLAUDE.md` is left untouched:
a project `AGENTS.md` takes precedence over the global kit files.

Verified against the running runtime on 2026-11-30. `opencode.models` reports exactly
one match for `opencode/hy4-flash-free` — name "Hy4 flash Free", variants `none` and
`high`, status `active`, cost 0 — and `orchestrator_capabilities` lists provider
instance `opencode` (driver kind `opencode`) with model `opencode/hy4-flash-free`,
option `variant` values `["none", "high"]` (default `high`), `canRunChildTask: true`
and `canRunCrossProviderChildTask: true`. This thread is already running that model
with `variant: "high"`, so the override is supported for both the lead and delegated
work.

**Delegation:** pass explicit assignments on every delegated or child task — provider
`opencode` / `providerInstanceId: "opencode"`, model `opencode/hy4-flash-free`, option
`variant: "high"`. Do not inherit global routing or rely on a default, because a
default can silently select a different tier.

Change this section only if the user asks for different model routing for this project.

> **`guerrilla-liveness-detection` is a defect repair, and the defect was found by browsing the
> built site rather than by any test** — dated **2026-11-18**, proposal PR **#201** merged
> `0b0e077`, apply PR **#202** merged `9219fdf`, sync PR **#203** merged `ff99b0b`. **The archive
> PR is not written here**, because it did not exist when this paragraph was written and a
> predicted PR number is a figure nobody counted.
>
> **What was broken: every live Guerrilla Mail mailbox was reported `MAILBOX_EXPIRED`.** A
> returning visitor was told their saved address was gone while the provider was answering
> normally. `sessionIsLive` read `body["email_addr"]`, and **that key appears only on
> `f=get_email_address`** — creation. Every `f=check_email` listing echoes the address under
> `email` instead, so the check never saw an address and every session looked dead.
>
> **Measured 2026-11-18 against `api.guerrillamail.com`, and the key sets are the finding**:
> creation → `email_addr, email_timestamp, alias, sid_token`; a live listing →
> `list, count, email, alias, ts, sid_token, stats, auth`; a live **empty** listing →
> `list, email, alias, ts, sid_token, count, users, stats, auth`; a dead session →
> `auth, error, stats` with **no `list` at all**. **The dead body is
> `{"auth":{"success":true,"error_codes":[]},"error":"Please call get_email_address or set_email_user
> first","stats":{…}}`, and it is identical for a bogus token and an empty one.**
>
> **⇒ And three plausible signals were measured and rejected, which is the part worth carrying.**
> **`auth.success` is `true` in the live body *and* in the dead one**, so it decides nothing.
> **`count` was the string `"0"` on a listing that carried one message and the number `0` on an
> empty one**, so it is neither a count nor a discriminator — the new `guerrillaEmptyLiveList`
> fixture reproduces that contradiction rather than tidying it. **The `sid_token` echo was measured
> in one direction only**, and a signal measured in one direction is not a signal. **The rule that
> shipped is three measured signals**: a top-level `error` string, a `list` that is not an array,
> and an echoed address that is present and disagrees. **An absent address is not evidence of
> death**, which is the clause the old rule inverted.
>
> **⇒ And the suite was green over the defect because the fixtures carried the same wrong shape the
> adapter read.** `guerrillaLiveList` carried `email_addr`, which no listing sends; the
> "dead" fixture carried neither `error` nor a missing `list`, plus two fields nobody ever
> measured. **So the repair was made in the order that makes a red mean something: fixtures first,
> then the adapter** — and the suite went red naming the right cases, **`5 failed | 87 passed (92)`
> in `packages/providers`**, before the rule changed at all.
>
> **⇒ And the sharpest measurement is a counterfactual rather than a green run.** `session.test.ts`
> stayed green through the defect **because its fixture satisfied the old rule by accident** — its
> listing carried `email_addr` equal to the mailbox's own address. Restoring the old rule now makes
> `packages/mailbox` **11 failed**, and restoring the rule while reverting only that one responder
> gives **10**: the case that stops being caught is *"adds no request of its own to what the
> provider makes while opening"*. **A case that could not fail for the reason it existed is not
> coverage**, and it had been counted as coverage.
>
> **⇒ And `adoption.test.ts` moved in scope because the fix reddened it**, which is the rule rather
> than an expansion: **`7 failed / 1415 passed`, identical on three runs, one cause** — its
> `deadSession` fake was a bare `{ list: [] }`, which the measurement says is a **live** empty
> listing. **A fixture the fix reds is in scope by definition**, whatever a sweep concluded before
> the fix existed. **Six files and three promoted requirements repeated the old shape, and the
> division of them is the claim**: `mailbox/src/session.ts:62`, `storage/src/contract.ts:53`,
> `storage/src/index.ts:29`, `Popup.tsx:229`, `panel-copy.ts:178`, `App.tsx:39` are **reported and
> unedited** because none is a body a test drives, **and the `provider-adapters` requirement is the
> one this change's delta replaces** — while the `mailbox-session` and `spectre-storage`
> requirements are **reported and left**, because a change that repairs every comment it can find
> cannot say what it measured.
>
> **⇒ And the record contradicted itself, which is why the defect survived.** `docs/PROVIDERS.md`
> **§5.1 has always recorded the correct shapes**, and **§3's M0 summary said an unrecognised
> session answers `HTTP 200` with an empty inbox and no error** — the sentence the adapter was
> written from. The correction is **appended beneath the original line rather than replacing it**,
> because a record that quietly rewrites its own measurement cannot be audited; **§5.1 is
> byte-identical, and the change is a pure insertion of 23 lines in one hunk.** **Whether the
> provider changed shape or M0 mis-transcribed the body cannot be established** — the spike stored
> summaries only, and both `email_addr` hits in its runs are creation responses — so **it is not
> guessed.**
>
> **⇒ And the sync is one `MODIFIED` block, and the arithmetic is the check.** The tree moves from
> **196 requirements / 650 scenarios / 15 capabilities** to **196 / 652 / 15**, with
> `provider-adapters` **12 / 30 → 12 / 32**. **Requirements moving by zero is the arithmetic working
> and not a promotion that missed**: a `MODIFIED` block *replaces* rather than adds, so the block's
> two pre-existing scenarios come forward by title and body and its two new ones are additions.
> `openspec validate --specs --strict` is **15 passed, 0 failed**, and **no promoted spec carries a
> delta-only `## MODIFIED Requirements` heading** — the defect this repository recorded twice, once
> as *"opening is not closing"*, and the promoter refuses on it rather than trusting a count.
>
> **⇒ And the promotion rotted two citations in a document it never touched, which is the second
> time for this document.** `docs/SECURITY.md` cited `provider-adapters/spec.md` at **209** and
> **233**; both blocks are byte-identical to their pre-promotion copies, and the replaced block
> grew the file so every heading below it moved — to **238** and **262**. **The repair is the
> document and not the reader**: widening the resolver to accept a line above its heading would have
> made the instrument agree with a stale document. `security-audit.test.ts` resolves both, and the
> backticked-token assertion is untouched because only digits moved.
>
> **Measured: `pnpm verify` ×4, all exit `0`**, the fourth reporting **1422 tests across 77
> files**; **`packages/providers` 93** (+1, the case requiring a live listing that names no address
> to stay live) and **`packages/mailbox` unmoved at 172**, which is the measurement that two
> repaired fixtures added and removed nothing. `boundaries.test.ts` **56, unmoved** — this change
> adds no rule. Browser tier re-run at **58 website / 106 extension**, both unmoved.
>
> **⇒ And it was verified against the live provider in a real Chrome, which no test can do.** A
> fresh mailbox reached `Ready` and **listed a real message** — the defect arm; an empty live
> listing said *"No mail has arrived at this address yet."* and stayed there; and **a genuinely dead
> stored address still said *"Your saved address is gone"***, so the change does not report every
> answer as alive. **Nothing here was judged by a person**: no test in this repository reads a
> rendered pixel, and the observation that started the change was a page's text.
>
> **⇒ And it is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-11-20-guerrilla-liveness-detection/`. **The archive moved 5
> files, every one byte-identical to a pre-archive digest taken programmatically, and Git's own
> rename detection confirms it independently — five renames at `R100` and `0 insertions, 0
> deletions`.** All **15** files under `openspec/specs/` are byte-identical throughout, checked
> against Git. The promoted block re-verified **BYTE-IDENTICAL against the *archived* delta** —
> **2822 characters, 4 scenarios** — with the verifier pointed at the archived path **after being
> shown to fail loudly with `ENOENT` on the absent pre-archive one**, and its negative control
> detecting a planted word change. Counts **re-counted after the move** at **196 / 652 / 15**,
> unmoved by the archive, `openspec validate --specs --strict` at **15 passed, 0 failed**, and
> `openspec list` reporting **no active changes**. **This stage deliberately edited none of the
> archived files**, so the digest table needs no expiry-date qualification.
>
> **What it does not establish.** **Whether the provider changed shape or the fixture was
> mis-transcribed** — unknown, unguessed. **Nothing about the extension's Guerrilla fallback**, which
> shares the adapter and was not observed failing live; its popup and panel still need a manual
> unpacked load. **Nothing about whether a fixture matches the provider** — `fixtures.test.ts`
> checks that a label is present and first. **And a dead body carrying an empty `list` was never
> measured**, so whether the provider can produce one is unknown; the two falsification arms that
> survive do so because the measured dead body carries both `error` and no `list`, which is recorded
> as a finding rather than patched with an invented body.

> **`surface-hierarchy` is a design pass on both rendered surfaces, and it added no capability** —
> dated **2026-11-01**, proposal PR **#193** merged `8c49349`, apply PR **#194** merged `05cbf8f`,
> apply-continuation PR **#195** merged `a2674f1` and task-4.5 PR **#196** merged `3924841`. **The
> stage's ledger-and-test-repair PR is the fourth and its number is not written here**, because it did
> not exist when this paragraph was written and a predicted PR number is a figure nobody counted.
>
> **The identity is untouched and that is the claim the pass was run under.** The warm off-white, the
> one spectral-violet accent, the hairline rather than the card, the monospace that means data, the
> single column, the single breakpoint and the three weights are all where they were; **what changed
> is rank, order, and the source of one heading's text.**
>
> **The cause is a gap in the design record rather than a mistake on a client.** `DESIGN.md` named
> **eight** type roles and **none of them was a quiet region name**, so the extension's 12 px label
> existed on one client, was absent from the record, and was required nowhere — a treatment a person
> had chosen, a client had implemented, and no document could hold to account. The ninth role is
> **`region-label`**, composed of four tokens the layer already declares — `type-xs`,
> `weight-medium`, `leading-normal`, `tracking-wide` — **so no token was added, `packages/ui` is
> unmoved at 49, and `docs/DESIGN_SYSTEM.md` is byte-identical to `main`** because the emitter's input
> did not change. **`DESIGN.md`'s frontmatter moved from eight roles to nine**, and
> `design-record.test.ts` holds that entry to the layer in both directions.
>
> **⇒ And the role carries no `text-transform: uppercase`, which is measured rather than preferred.**
> Chromium's **computed accessible name follows the rendered transform**: an `h2` whose `textContent`
> is `Ready` is announced as `READY` while its `textContent` still reads `Ready`. **A unit assertion
> cannot see that and neither can a `textContent` read in the browser tier** — only a CDP read of the
> accessibility tree can — so the absence of the transform is a claim about what a screen reader says,
> and it is held by a browser case that reads the tree rather than the DOM.
>
> **Three reversals are worth naming, because each was a claim the record had been making wrongly.**
> **The address is a datum, not a heading**: it sat below the brand wordmark and the create control on
> both surfaces, and it is now the largest thing on both at `--type-2xl`; `DESIGN.md`'s sentence
> placing it *"at the headline step"* is **deleted rather than reworded**, because it had been
> describing a treatment the page did not use. **The accent follows the job**: `Copy address`
> completes the page's job and carries it, `Replace address` keeps its border and loses the claim, and
> `RecentMailboxes`' current entry gains `ink-accent` because a promoted requirement names that
> surface. **And the provider is named the way the provider names itself** — the panel's most
> prominent label rendered the **id** `mailtm` while the panel's own failure sentences said *"Mail.tm"*,
> which is one surface naming one provider two ways; `providerDisplayName` now answers the declared
> name and **falls back to the identifier** for a provider this build no longer offers, and a case
> exercises that fallback because a fallback no case exercises is a fallback nobody has re-read.
>
> **And a pre-existing defect was found by the measurement the change made necessary.** A
> 32-character Guerrilla address is about **307 px in the popup's 304 px content box**, so **the
> shipped popup was already splitting its domain** — enlarging the address makes that certain rather
> than likely, and the extension's own case had to be written to see it. The address now breaks at its
> `@` through a block container and a `<wbr>`, **and the element's `textContent` is the address with
> nothing inserted**, because a zero-width space would enter the copied value.
>
> **The falsification pass is 13 arms, and the one that survived is the finding.** Twelve were caught
> by the assertion each was aimed at on the first run. **A11 survived, and the cause was the
> assertion rather than the product**: `getByRole(role, { name })` matches the accessible name as a
> **case-insensitive substring**, and the popup's decoy is `"Asking Mail.tm first"`, so the case
> asserting the address heading said *"Mail.tm"* was satisfied by a sentence in the status region
> **after the heading had been mutated back to the identifier**. The repair reads `#address-heading`
> **at its own node** and adds a surface-wide `h2`-identifier guard, and A11 then failed on *"the
> address region is named by the provider's identifier, not by the provider"*. **A13 was added after
> the first run**, because D3 had an assertion and no arm pointed at it.
>
> **Measured: 1421 unit tests across 77 files** (from 1411, the movement reconciled per package and
> **every one of the ten cases in `apps/extension`**: `Popup.test.tsx` 25 → 29, `Panel.test.tsx`
> 53 → 56, `provider-config.test.ts` 9 → 12), **58 website and 106 extension browser cases** (from 52
> and 99, in four files: `surface-hierarchy.spec.ts` at 4, `mailbox-history.spec.ts` 8 → 10,
> `popup.spec.ts` 9 → 13, `side-panel.spec.ts` 28 → 31), `boundaries.test.ts` **unmoved at 56**,
> `page-composition`'s **five regions and their order unmoved**, `apps/extension/static/manifest.json`
> **byte-identical by Git blob hash**, and `openspec/specs/` **promoted at this change's sync from
> 190 requirements / 629 scenarios to 196 / 650** across the same **15** capabilities.
>
> **⇒ And the sync promoted nine blocks in three capabilities, and the arithmetic is the check.**
> `extension-client` **17 / 86 → 22 / 101** (five `ADDED`), `visual-system` **9 / 28 → 10 / 32** (one
> `ADDED` and one `MODIFIED` that replaces) and `website-client` **26 / 88 → 26 / 90** (two
> `MODIFIED`, so **its requirement count did not move and that is the arithmetic working rather than
> a promotion that missed**). **The twelve other capabilities are identical**, which is the
> measurement the count exists for. **Every promoted block was compared as a whole block and not by
> its title**, and `openspec validate --specs --strict` is **15 passed, 0 failed**.
>
> **⇒ And the sync's own instruments were wrong three times before they were right, in shapes this
> file already records.** The verifier's **delta reader ended a block at the next `### Requirement:`
> and not at the next `## `**, so `visual-system`'s `MODIFIED` block absorbed `## ADDED Requirements`
> whole and the verifier reported one block as differing — **the recorded "opening is not closing"
> defect, in the file written to check the promoter**. Its self-test then **compared the block below
> the planted marker rather than the block that absorbs it**, which is the recorded "self-test of the
> fixture" shape; and the first repair asked `includes("## ")`, **which is true of `#### Scenario:`**,
> so the assertion was broader than its claim until it was line-anchored. **The guard falsification
> is 4 of 4 with the real tree byte-identical**, after two harness defects that would each have
> reported a guard as missing: a plant that replaced a section the delta does not carry (**a mutation
> that did not apply is not evidence**), and a scratch seed taken from the **already-promoted** tree,
> so guard 1 fired on a legitimate block and was read as a miss.
>
> **⇒ And the promotion rotted two citations in a document it never touched, which is what a
> positional citation costs.** `pnpm verify` on the promoted tree was red on exactly one case —
> `security-audit.test.ts`'s *"every citation the audit makes resolves"* — with **1420 of 1421
> passing**, and the two failures were `docs/SECURITY.md`'s citations to
> `website-client`'s *"The website renders no provider data as markup and no provider field"* and
> *"The user can make this device forget the address"*. **Both blocks are byte-identical to their
> pre-promotion copies** (738 and 5970 bytes, compared against `pre-sync/`), **so nothing about
> either claim changed** — the two `MODIFIED` blocks `website-client` *did* receive grew, and every
> heading below them moved down by 17 and 36 lines. **The repair is the document and not the
> reader**: all **18** citations in the audit point at their requirement's **heading line**, so the
> two numbers become **242** and **801**, and widening the resolver to accept a line above its
> heading would have made the instrument agree with a stale document. **This is the same event the
> file records against `security-audit.test.ts`'s own comment** — *"once for `docs/SECURITY.md`'s
> own citations, which a `MODIFIED` promotion moved"* — arriving a second time, from a capability
> that did not author either cited requirement.
>
> **⇒ And the repair's first attempt lost both citations silently, which is the finding worth more
> than the fix.** Writing the separator with a **hyphen-minus** where the grammar requires
> **U+2014** made the two citations stop *parsing* rather than stop *resolving*: the audit's
> citation count fell **18 → 16** and its resolver reported **zero** unresolved, because a reader
> that never saw a citation cannot report it. **The non-vacuity assertion did not catch it** —
> `citationCount > 0` is satisfied by sixteen. **What caught it is the token-total assertion**:
> a requirement cell's backticked tokens must be exactly its citations' capability and `path:line`,
> so a citation that disappears leaves two tokens unexplained and is reported by name.
> **Falsified rather than assumed**: with one separator broken the file is **1 failed / 17 passed**
> on *"backticked tokens in a requirement cell that are not a citation's capability or its
> path:line"*, and the file is restored byte-identical against a SHA-256 taken before the mutation.
> **⇒ And the tool wrote the hyphen because its exact-match failed and its retry ignores dash
> variants** — so a dash-insensitive matcher is a reader that matches more than it should, and its
> *write* is the silent direction. The repair was a byte-exact replacement from a script, and the
> two citations are now verified present as exact strings with **0** hyphen-separated
> `website-client` citations in the document.
>
> **⇒ And the gate produced two reds that were the instrument working, and the distinction is worth
> carrying.** Both were `pnpm test` exiting `1` on
> *"the architecture suites changed the tree they read, and the tree they read is the shipped tree:
> changed: openspec/changes/surface-hierarchy/tasks.md"* — **the `globalSetup` fingerprint guard
> naming this stage's own ledger because the ledger was edited while the run was in flight**, with
> every test passing. **A guard that fires on the harness rather than on the product is the guard
> doing its job**, and the repair is an order rather than a threshold: finish every write, then start
> the gate. **Both reds are recorded rather than rounded to green**, and neither is a product
> failure — which is why the evidence in `tasks.md` 6.1 is taken on a frozen tree.
>
> **⇒ And it is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-11-17-surface-hierarchy/` — proposal PR **#193**, apply PRs
> **#194**, **#195** and **#196**, the gate PR **#197**, sync PR **#198**, and archive PR **#199** —
> **that last number filled in from `gh pr view` rather than predicted**, because it did not exist
> when this paragraph was written and a predicted PR number is a figure nobody counted.
>
> **The archive moved 6 files, every one byte-identical to a pre-archive digest taken
> programmatically, and Git's own rename detection confirms it independently — six renames at
> `R100` and `0 insertions, 0 deletions`.** All **15** files under `openspec/specs/` are
> byte-identical throughout, checked against Git rather than against digests typed here. All **9**
> promoted blocks re-verified **byte-identical against the *archived* delta**, with the verifier
> pointed at the archived path **after being shown to fail loudly with `ENOENT` on the absent
> pre-archive one** — because a verifier pointed at a path that no longer exists would otherwise
> report nothing at all. Counts **re-counted after the move** at **196 requirements / 650 scenarios
> / 15 capabilities**, unmoved by the archive, `openspec validate --specs --strict` is **15 passed,
> 0 failed**, and `openspec list` reports **no active changes**. **This change carries no
> `.openspec.yaml`** — the third archived change in a row without one, and **nothing dropped it;
> none was ever created.**
>
> **⇒ And the verifier's delta path is now an argument rather than a constant, which is the one
> instrument change this stage made.** It was hardcoded to the pre-archive location, so after the
> move it could only throw; `--delta-root` is the same parameterisation `--root` already had, and
> **the self-test and the verify still read through one reader**, which is the defect
> `mailbox-history` recorded when its two readers looked in different places. **Shown in both
> directions before it was trusted**: with no override it fails with `ENOENT` on the absent path,
> and with the archived path it reports **9 blocks checked, every promoted block byte-identical**.
>
> **What it leaves open, and each is a different change rather than a smaller version of this one.**
> **The website's four non-product regions keep their composition** — `steps`, `reasons`, `extension`
> and `footer` are 44 % of the document between them, and whether the explanation belongs below the
> product at all is a question about the page's argument and not its scale; **their headings take the
> label step and nothing else in them moves.** **The in-page shadow-root control is untouched**,
> including its literal accent and its inability to read custom properties. **The diagnostic report's
> code vocabulary is untouched** — `MAILBOX_EXPIRED` is still shown to a person in a person's face.
> **And the panel's chooser still repeats the full address to label a choice about it.** **Nothing here
> was judged by a person**: no test in this repository reads a rendered pixel, so whether the hierarchy
> now reads as right is a human judgement and not a measurement.

> **`comment-reader` is an instrumentation stage, and it shipped no product change** — dated
> **2026-10-28**, PR **#192**, branch `fix/comment-stripper`. **It repairs the one defect the
> previous stage's falsification pass found and could not fix in scope**: `boundaries.test.ts`'s
> `stripComments`.
>
> **The reader was a character scanner, and measured it read comment text as code in 7 of 262
> shipped script files.** It tracked `//`, block comments and three string delimiters and had **no
> state for a regular-expression literal**, so a backtick inside a pattern opened a template string
> it never closed and the reader was out of phase for the rest of the file. **The leaked spans, per
> file: `corpus.test.ts` 13, `manifest.spec.ts` 12, `popup.spec.ts` 1, `service-worker.test.ts` 7,
> `boundaries.test.ts` 52, `design-record.test.ts` 7, `privacy-disclosure.test.ts` 34.** **The 52 is
> the one to read twice**: the file that owns the reader had been reading its own comments as code,
> which is why a rule in it could fire on documentation and nothing in the repository could say so.
>
> **⇒ And it was misreading in the other direction too, which is the worse one.** `//` was blanked
> everywhere, so in a stylesheet it ate the slashes of an **unquoted** `url(https://…)` — the one
> remote-origin form that needs no quotes at all. Measured: `body { background:
> url(https://cdn.example.invalid/pixel.png); }` came out of the old reader as `url(https:      `
> and `REMOTE_CSS_PATTERNS` never fired. **And the probe for that rule planted exactly this form and
> asserted a count of `2`, which the other two probes satisfied** — so the rule reported two of
> three, the assertion said two, and **they agreed with each other and were both wrong.**
>
> **The repair parses instead of scanning.** `tests/architecture/comments.ts` asks TypeScript for the
> file's spans and marks `StringLiteral`, the three template pieces, `NoSubstitutionTemplateLiteral`,
> `RegularExpressionLiteral` and `JsxText` in a byte mask; the scan blanks a comment opener **only
> where the mask is clear**, so there is no quote tracking, no backtick tracking and no slash
> heuristic anywhere. **The observation that makes a mask enough is narrow and worth stating**: only
> a comment opener can be mistaken for something else, and the only tokens that can hide one are
> string and pattern literals, which the parser names exactly. **It fails in the loud direction** —
> a span the parser missed leaves a comment *visible*, which is red and names a line; a span marked
> when it is not one would hide code, which is silent.
>
> **The path is a required second argument**, and that is the repair of a second defect found in the
> same file: one case called `stripComments(...)` with a **filename where the old signature took
> contents**, so the "stripped" text was the path itself, no comment was ever stripped, and the case
> would have passed with the reader deleted. **It now reads the file once, strips it, and keeps the
> raw text as a positive control** — the same text read raw must still name React. `languageOf`
> **throws** on an extension it does not know, for the same reason: a reader that silently returns
> its input lets a comment satisfy a rule.
>
> **CSS has one comment form and markup has one different one.** `//` is text in CSS — quotes are
> tracked so `content: "/*"` cannot open a comment — and markup strips `<!-- -->` and nothing else.
> **JSON is returned unchanged**, as a named language rather than a fallback, and **the fixpoint
> control requires at least one JSON file to have been read**, because "no JSON file changed" is a
> claim about nothing when the corpus holds none.
>
> **`SKIP_DIRECTORIES` moved from `boundaries.test.ts` into `scan-corpus.ts`**, beside the roots and
> exported, so the new fixpoint walks **exactly the files the rules walk**. A copy would have been
> the defect this repository records most often — a second spelling of a set — and it would have
> failed in the silent direction: a fixpoint over a wider set proves something about files no rule
> sees.
>
> **Measured over the whole corpus: 314 files (38 JSON, 266 script, 7 markup, 3 stylesheet), 0 length
> mismatches, 0 comments left visible**, and the fixpoint holds on a second read. **Every one of the
> 263 scripts, 3 stylesheets and 7 markup files in `packages/`, `apps/` and `tests/` carries that
> language's comment form; 0 of 34 JSON files do** — so the per-language control is a measurement of
> the tree rather than an assumption about it. **0 files carry a lone surrogate**, so UTF-16 offsets
> are not a hazard here.
>
> **`tests/architecture/comments.test.ts` holds it: 8 cases**, 159 in `tests/architecture` and **1411
> across 77 files**. **`boundaries.test.ts` stays at 56** — no case is added to it, and the two
> assertions inside it that changed are a repair rather than coverage. **`security-audit.test.ts`'s
> declared boundary count is unchanged for that reason**, which is the check that makes the claim
> legible. **The eighth case was added after CI, and the reason it had to be is the finding below.**
>
> **And the falsification pass caught 6 of 6 by the assertion each was aimed at**, with `wrongcatch`,
> `green`, `noop` and `harness-error` **all zero** and **every file restored byte-identical** against
> a SHA-256 taken before the first mutation: the guard mask disabled; `RegularExpressionLiteral`
> removed from the opaque kinds (**the recorded defect, restored**); `languageOf` answering `script`
> for everything; `//` blanked in CSS again (**the measured defect, restored**); `stripMarkup`
> returning its input; and `stripComments` returning its input, which is a perfect fixpoint with
> nothing read.
>
> **⇒ And the sharpest result is the one recorded as evidence rather than counted.** With the CSS
> defect put back, the **new** assertion — which names the lines `url()` was found on — goes **red**,
> and the **old** `toBe(2)` **passes**. **Reproduced, not argued**: an assertion that could not fail
> for the reason it existed, and a rule and its check agreeing on the wrong answer.
>
> **⇒ And the stage shipped a second defect of the same class, found by CI and by nothing local: the
> new fixpoint read the corpus while another worker was writing to it.** `boundaries.test.ts` stages a
> deliberately illegal module into the tree, runs the rule over it and deletes it, and **the fixpoint
> in `comments.test.ts` walks that same tree in a parallel vitest worker**. The first version
> enumerated then read, so it saw
> `ENOENT: no such file or directory, open '.../packages/mailbox/__clock-rule-probe.ts'` and `verify`
> went red on PR #192 while `browser` and `spike self-test` passed. **It was green locally and red in
> CI for the recorded reason a race is a race: what decides it is which side is slower.** The repair
> is the one `branding-audit.test.ts` already carries and the reason this stage could find it by
> reading rather than by guessing — the walk now asks **`isStagedProbe(entry)` before it calls `join`,
> `statSync` or `readFileSync`**, so a name the vocabulary holds is never handed to the filesystem at
> all and a file another worker deleted cannot turn the skip into a failed read. The vocabulary is
> imported from `staged-probes.ts` and **nothing was planted from this file**, because staging a probe
> here would collide with the case that stages it there and break the suite this one guards.
>
> **⇒ And the eighth case holds the vocabulary itself in both directions, because the guard cannot
> hold itself — measured, not assumed.** Every stem must be recognised by the predicate, and once its
> extension is appended; and nine shipped names the fixpoint's whole claim depends on must **not** be
> — `session.ts`, `spec.md`, `package.json`, `index.html`, `styles.css`, `probe.ts`, `probes.ts`,
> `space-1.ts`, `the-rule-probe.ts` — plus two near-misses a pattern would have swallowed,
> `__clock-rule-probe-notes.ts` and `__BoundaryProbeX.tsx`. **Both directions, because each alone is
> satisfied by a degenerate answer**: a predicate that said yes to everything would reduce the
> fixpoint to a walk over nothing and keep passing, and one that said no to everything would let the
> `ENOENT` back in the first time CI ran cold. **And what that case cannot hold is the guard's
> *position*** — measured: with the line deleted the whole file is **8 of 8 green**. **The ordering is
> held by the code and by the recorded CI failure, not by an assertion**, because a case that staged
> the collision on purpose would be staging a file another worker is staging. That is written into the
> walk's own comment rather than left for a reader to infer from a green run.
>
> **What this does not establish.** **Nothing about a language the reader does not know** —
> `languageOf` throws, so a new extension is skipped by the fixpoint until somebody teaches the
> reader, and only the mapping case keeps that honest. **Nothing about a file the parser itself gives
> up on**, beyond that it fails loudly. **And nothing about whether a rule's *judgement* is right**:
> the reader decides what is comment and what is code, and every other question a rule asks is still
> the rule's own.

> **`accent-inventory` is a documentation-and-instrument stage, and it shipped no product change** —
> dated **2026-10-28**, PR **#191**, branch `docs/accent-inventory`.
>
> **`docs/DESIGN_SYSTEM.md`'s Accent section carried a second list of permitted surfaces beside the
> one `DESIGN.md` owns**, and the two disagreed in both directions. **Measured, the tree carries
> 20 declarations naming one of `--accent`, `--ink-accent`, `--surface-accent` or `--focus`** — 16 in
> `apps/web/src/styles.css` and 4 in `apps/extension/src/styles.css`, none inside an `@media` block.
> The record names **five jobs**, and **three of the twenty are on none of them**: `.confirmation`'s
> background, `.steps__name`'s ink and `.reasons__claim`'s ink. **And the ring is a job the list does
> not carry while the paragraph above the list calls it one** — `DESIGN.md` says *"the ring is a
> fourth job rather than a brightness of the same one"* and then closes five without it.
>
> **Nothing was restyled and the record was not amended.** Moving three declarations off the accent
> changes what the page looks like, and widening the list changes what the record claims; both belong
> to a stage that owns the visual surface. **What shipped is the measurement**: the section now names
> `DESIGN.md` as the authority, carries a table of all twenty declarations with the job each serves,
> and records both disagreements as findings rather than inheriting them. **The three claims the old
> section made that were false are named in it**: *primary action* and *brand mark* had "no home on
> the page yet" when both had shipped, the "five declarations" count described a scan narrower than
> its own subject, and `.link__host` was called "a reading, not compliance" for a disagreement the
> record had already resolved.
>
> **`tests/architecture/accent-inventory.test.ts` holds the table to the tree in both directions** —
> **4 cases**, 151 in `tests/architecture` and 1403 across 76 files. It is its own file rather than a
> case in `design-record.test.ts` because that file owns `DESIGN.md` and disclaims prose truth in its
> own doc block. **The `Job` column is deliberately not machine-checked**: which job a declaration
> serves is a judgement, and a rule that nailed it down would be a list of exemptions wearing the
> name of a measurement.
>
> **⇒ And the falsification pass found the instrument reporting without naming, twice, in two
> layers** — which is this repository's most-recorded defect arriving in the file that exists to
> check a list. **`expect(value, message)` replaces the matcher's diff rather than adding to it**, so
> a case that reported *"missing 1 declaration"* printed `expected [ Array(1) ] to deeply equal []`
> and **never named the declaration**; and **vitest elides an array of objects in a diff**, printing
> `{ file: 'fixture.css', …(3) }`, so the reader self-test's two assertions named nothing either.
> Both are repaired by building the failure message from the offending rows, and both repairs are
> held by the same arm that found them — **a report that says something is wrong without saying which
> one is a report a reader has to reproduce from scratch.**
>
> **5 of 5 arms were then caught by the assertion each was aimed at**: a declaration added to a
> stylesheet, a row deleted from the table, a documented value changed, the reader widened to match
> the word `accent` inside a token name, and the reader's comment-stripping removed — with
> `wrongcatch`, `green` and `noop` **all zero**, the unmutated control **4 of 4 green**, and **every
> file restored byte-identical** against a SHA-256 taken before the first mutation.
>
> **And the gate produced one red in three, and the red is unattributed.** `pnpm verify` exited
> `1`, `0`, `0` with `PLAYWRIGHT_BROWSERS_PATH` pointed at a directory measured to hold **0
> entries**; the red was at the **test** step, and **its output was not preserved**, so the failing
> case cannot be named. **Nine further `pnpm test` runs were then green at 1403 across 76 files** —
> five idle, and four under a load generator that was **measured to load nothing** (15 `node`
> processes before the block and 15 during it), so the second block measures an idle machine a
> second time and **the red is recorded rather than rounded to green.** It is *consistent with* the
> `[vitest-worker] Timeout calling "onTaskUpdate"` shape this file records — and **consistent with
> is not an attribution.** No A/B is claimed here: this stage's only executable change is one
> architecture file that runs in **6 ms**, and **a red that appears once in thirteen runs and is
> never named is not attributable to a four-case test file and a document.**
>
> **What this does not establish.** **Nothing about whether the accent is on the right declarations** —
> the three off-list rules and the ring are recorded, not judged, and **no rule in this repository
> says which of `DESIGN.md`'s five jobs a given declaration serves**. **And nothing about the page's
> appearance**: no test here reads a rendered pixel, and the table is a reading of source rather than
> of a screen. `openspec/specs/` is untouched at **15 capabilities / 190 requirements / 629
> scenarios**.

> **`cross-browser-expansion` is WITHDRAWN BY DECISION**, dated **2026-10-28**, and it is a decision
> rather than a measurement: **M14 is not being built, and this product ships for Chromium only.**
>
> **The two engines M14 named are not work.** **Edge runs the same Chromium engine the extension
> tier already drives**, so a cross-browser expansion has **no second engine to adapt for**; and
> **Firefox could not be measured at all** — **0 of 10 arms installed**, recorded in
> `docs/BROWSERS.md` §3. **⇒ And nothing was measured about Edge**, so this withdrawal **claims
> nothing about Edge's behaviour**: the decision is that **there is no second engine to adapt for**,
> not that a second engine was found to work. **An inference is not a run.**
>
> **And the three claims stay apart, because they are three different statements.** *The tier cannot
> reach Firefox* is **measured**. *Firefox compatibility is unmeasured* is **unchanged**, and
> `docs/BROWSERS.md` §3.3 still says so. *This product will not ship for Firefox* is **the decision**
> — **an unmeasured compatibility is not retired by a decision not to measure it**, and **dropped is
> neither unreachable nor unsupported**, which is the distinction `browser-verification`'s
> requirement exists to keep. **The probe, its reader's self-test and `docs/BROWSERS.md` §4 all stay
> where they are**, so the decision is legible as a decision rather than as a gap.
>
> **The roadmap's M14 section is marked SKIPPED rather than deleted, and its adaptation list is
> kept**, because **a milestone decided against is a record of a decision.** **M15 — Post-Beta
> Evaluation — is what remains, and it is an evaluation rather than a build.**
>
> **What this does not establish.** **Nothing about Edge**, which was never run. **Nothing about
> Firefox**, whose compatibility stays unmeasured. **And nothing about a second engine's namespace,
> side panel or notification behaviour** — all three remain unasked, because no extension context
> ever existed to ask them in.

> **`architecture-suite-cleanup` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-21-architecture-suite-cleanup/`. Proposal PR **#168**
> merged `4a1ee5e`; apply PR **#169** merged `474e3ae`; sync PR **#170** merged `887ca6b`;
> **the archive PR number is left unfilled here**, for the reason this file records above.
>
> **And the archive moved 4 files, every one byte-identical to a pre-archive digest taken
> programmatically**, and Git's own rename detection confirms it independently — **four renames
> at `100%`** and **`0 insertions, 0 deletions`**. All **16** files under `openspec/specs/` are
> byte-identical throughout, checked against **Git**. The promoted block re-verified
> **BYTE-IDENTICAL against the *archived* delta**, with the verifier pointed at the archived path
> **after being shown to fail loudly with `ENOENT` on the absent pre-archive one**, and its
> self-test **5 of 5** there in **both argument orders**. Counts **re-counted after the move** at
> **190 / 625 / 15**, unmoved by the archive, and `openspec validate --specs --strict` at
> **15 passed, 0 failed**. **This stage deliberately edited none of the archived files**, and
> the archive's own output said *Task status: ✓ Complete* — **so the digest table is a claim
> about the instant the archive command returned, and nothing moved after it.** That is the
> difference from `beta-diagnostics`'s archive, **whose `tasks.md` sat at `91%`** because a
> withdrawal was written under its unticked box after the move.
>
> **And the finding is that the architecture suite proves its rules by mutating the shipped tree,
> and a timeout outlives the `finally` that undoes it.** Two of the suite's rules are proved by
> writing into a **tracked, shipped file** — `apps/web/index.html` and the repository's own
> `package.json` — **and the mutation is undone in a `finally`, and a `finally` does not run in a
> process that was killed for exceeding its timeout.**
>
> **Measured, the suite's red under CPU contention is two of its own cases exceeding the shared
> 60 s budget** — *"catches a platform store or the URL in a client"* at **61.6 s** and *"keeps
> the spike unreachable from workspace code"* at **78.2 s** — **and the mutation sits on disk
> across the timeout**, because the rule's own full-tree scan is the slow part and the scan is
> what the budget measures. **So an interrupted run leaves the shipped tree modified**: after
> three runs, `apps/web/index.html` carried **three** injected `<link>` tags and `package.json`
> carried a stray `scripts` entry naming a quarantined probe **and had lost its trailing
> newline**.
>
> **And the leftovers make the NEXT run red**, because the rules that were proving themselves now
> find the previous run's artefacts — the stylesheet rule reports the leftover remote-origin
> stylesheet, the markup rule the leftover `<link>`, the custom-property rule the leftover
> local-token stylesheet, and the quarantine rule `package.json` naming a quarantined probe. **So
> a run's red is about the previous run, and the previous run was green.** **And this repository
> carried no remedy for it** — not in `AGENTS.md`, not in the roadmap, and not in the change's
> own record, whose *asserted* cause was *"the suite's own probes left in the tree by a cancelled
> run"*, **which is true and incomplete, because the probes are the lesser of the two and the
> shipped files are the ones that can be committed.**
>
> **And the repair is that the suite reads a disposable copy of the tree, so the shipped tree is
> never written.** `tests/architecture/scan-corpus.ts` holds the corpus's roots, **so every rule
> reads its roots from one place and the scan functions still take no argument** — the
> repository's recorded constraint honoured literally, and its purpose served, because there is
> exactly one list of roots. The copy is made once per test run by the vitest `globalSetup`, and
> **every vocabulary name is removed from it**, so **a probe left behind by an earlier run is
> not in the corpus and no rule ever sees it** — no rule needs to know which probes are
> leftovers, and no state is needed that a killed process could leave behind.
>
> **And the corpus is warmed, and that is not a performance detail — it is the difference between a
> gate that runs and a gate that times out.** The copy was *just written*, so every read the rules
> made was a disk hit, and the suite's own file took **60 seconds** against the shipped tree's
> **16**. **A vitest worker that takes 60 seconds to report on itself times out calling the main
> process** — and the failure reads *`Timeout calling "onTaskUpdate"`*, with **every one of the
> 1378 tests passing** and the run exiting `1`. **So the copy is read once, in the setup, and the
> page cache holds it**: 8.5 MB, and every rule after that reads from memory. **Measured:** the
> architecture suite's duration fell from **67.5 s to 46.0 s**, and `collect` from **65.5 s to
> 8.8 s** — **and the gate went from two reds in three runs to three greens.**
>
> **And the finding is that a copy is a copy, and the cost of it lands on the reader.** One walk of
> the whole tree costs **2.5 s** on this machine, warm — and the rules walk it many times, so **a
> corpus that is not warm pays that cost on every walk.** **The safety and the speed are the same
> decision**, and the decision was made in one place: *the suite reads a copy, and the copy is read
> once before anything reads it.*
>
> **And the check that the tree is unchanged is outside the suite**, in the `globalSetup`
> module's teardown: the shipped tree is fingerprinted before any test runs and compared after,
> and a difference **fails the run** and **names the paths**.
>
> **And three arms of falsification were caught by the assertion each was aimed at**, with the
> tree restored byte-identically: a suite that mutates the shipped tree is caught and
> `package.json` is named; a staged probe left behind in the shipped tree leaves the suite green;
> and the control's own probe is still found, which is the positive control for the second arm.
>
> **And three instruments were wrong before the work was right, and each is worth carrying.**
> **The first version of the falsification harness ran on a scratch copy of the repository, and
> the copy had no `node_modules`** — so the corpus was never made, the teardown never ran, and
> every arm read *"survived"* for the wrong reason. **A falsification that measures the
> instrument's own setup failing measures nothing.** **The first version of the reader-side
> exclusion made the control's own probe look like a leftover** when a leftover occupied the
> same path, and the control failed with *"Date.now should be caught: expected 0 to be greater
> than 0"* — **and the repair was to remove the exclusion rather than to fix it, because the
> corpus needs no exclusion.** **And the declared `globalTeardown` option does not exist in this
> Vitest** — it arrived in a later version — **and it takes the teardown from the `globalSetup`
> module**, so the option was silently ignored, the teardown never ran, and the check it carried
> never fired. **A declared option the runner does not have is a check that does not run**, and
> only the falsification arm found it.
>
> **What this does not establish.** The suite is **not** deterministic under every load — the two
> cases that timed out will time out again. **What changes is that a timeout is no longer
> destructive**, and the budget becomes a ceiling on a test's cost **and on its blast radius**.
> And the gate is **not** proven deterministic under every load; the measurement is a table of
> runs, not a proof.

> **`firefox-compatibility-spike` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-21-firefox-compatibility-spike/`, and its finding is that **a
> clean `main` could not reach Firefox at all, and that the obstacle is not the product's
> manifest.** Proposal PR **#176** merged `1998eb2`; apply PR **#177** merged `962c20c`; sync PR
> **#178** merged `1710021`; **the archive PR number is left unfilled here**, for the reason this
> file records above.
>
> **And the measurement is 0 of 10.** Nine manifest variants over the XPI route, plus the profile
> route over the positive control: **Playwright's Firefox — the only Firefox on this machine —
> launched, and installed nothing.** It **launches and reports 155.0**, so the absence of a Firefox
> is not the obstacle; **it looked** — it **rewrote its own `extensions.json`**, thirteen kilobytes
> holding **its own built-in add-ons and not this one**, over the record the measurement wrote, and
> it **consumed the XPI it was given**; **and the route's premise held**, with
> `xpinstall.signatures.required` read as **`false`** in Firefox's **own `prefs.js`**.
>
> **⇒ And the correction is the finding: the manifest is not what Firefox refused.** The obvious
> reading of a failed Firefox install is *"Firefox refused the manifest"*, **and the positive
> control refutes it** — a **`bare`** MV3 manifest (`manifest_version`, `name`, `version`, one
> `storage` permission, one background script) **failed identically to the shipped one**, and so did
> a `bare` manifest **with a gecko add-on id**. **⇒ So the `sidePanel` permission, the `side_panel`
> key and the `background.service_worker` are not what was refused**, and the manifest's
> compatibility with Firefox **remains unmeasured** — **and a refutation is not an endorsement.**
>
> **⇒ And the three things the change's proposal set out to measure came back differently, and the
> difference is the finding.** The **eleven platform capabilities** and the **side panel's shape**
> are **not measurable here at all**, because **no extension context existed to probe** — and the
> instrument says so in its own output: *"That is a measurement of this machine's reach, not of
> Firefox's capabilities."* **⇒ So M14's implementation cannot begin on the assumption that the
> manifest is the work**: the work is **either obtaining a Firefox that installs extensions — a
> real, unpatched one, driven by a mechanism this repository does not have — or shipping for
> Firefox unverified and saying so.** **And the second branch is a product decision.**
>
> **And the probe's arrival broke a rule, and the breakage was a real one.** The quarantine rule
> required **every** listed probe to spell Chromium's two load flags, because a plain `.mjs` cannot
> import the TypeScript helper that exports them, and **Chromium reports no error when an
> extension fails to load — it silently loads nothing.** **⇒ A Firefox probe cannot spell those
> flags, because Firefox does not take them, and requiring it to would be requiring a lie.** **⇒ So
> the rule was repaired, and the repair keeps one list**: the rule's subject is the **duplication**
> of two flags, and a probe that does not load an extension in Chromium has no such duplication. **The
> partition is derived from the probes themselves** — each is asked which engine it launches through,
> read from the probe's own call and **not from a comment** — **so there is no second list that could
> disagree with this one.** **And the discriminator is dotted** — `chromium.launchPersistentContext`
> and `firefox.launchPersistentContext` — **because the bare word `firefox` would not separate the
> probes**, and **a discriminator that does not discriminate is a rule that checks nothing.**
>
> **⇒ And the new assertion needed a control, because it cannot be reached by editing the list** —
> the list holds probes that exist. **The control is permanent and in the suite**, and it covers both
> arms the rule exists to report: a probe naming **neither** engine and one naming **both**.
> **The falsification was 3 of 3 caught by the assertion each was aimed at**, with `wrongcatch`,
> `green` and `noop` **all zero**, **every file restored byte-identical** against a SHA-256 taken
> **before** the mutation. **⇒ And the restoration was taken from an in-memory copy and never from
> Git**, because `boundaries.test.ts` carries the change's own uncommitted work — **and a restore
> from a commit would discard it, which is the recorded defect of a file restored from a commit.**
>
> **⇒ And the instrument carried its own reader defect from the exploration into the probe, and the
> probe now proves the reader first.** The first version read Firefox's record from
> `<profile>/extensions/extensions.json` rather than `<profile>/extensions.json`, **and so reported
> *the add-on was not installed* for a profile where the answer was simply not looked for.** **⇒ So
> the probe's reader is self-tested before any absence is reported** — **a reader that matches
> nothing reports the absence of the thing it looked for**, and that is the shape this repository has
> recorded more than once.
>
> **⇒ And `pnpm lint` caught the sharpest defect in the instrument, which was a second spelling of a
> set.** The eleven capabilities were **typed into the probe** while the module's own path sat beside
> it unused — **which would have drifted the first time the product gained a capability.** **⇒ The
> list is now read out of `extension-platform.ts`'s own source and checked against it**, and the
> instrument **refuses to run** if the two disagree: **a HARNESS-ERROR, not a measurement.** **⇒ And
> the boundary suite's declared case count moved from 54 to 55 with the control, and
> `security-audit.test.ts`'s figure moved with it** — **because that file reads the count out of the
> suite's own source rather than carrying it by hand**, and **a declared count that does not move
> when the thing it counts moves is a count nobody has re-read.**
>
> **And the record is a new document, `docs/BROWSERS.md`, and not a section in `docs/PROVIDERS.md`.**
> **`docs/PROVIDERS.md` is on this repository's do-not-touch list** — *the recorded measurement every
> provider decision cites* — **and the change's task says *a section in `docs/`, in the shape
> `docs/PROVIDERS.md` uses*, which is the shape and not the file.** **⇒ And the record says what
> Firefox has in general about nothing; it names what the *extension* needs**, and it says what the
> measurement does not establish.
>
> **⇒ And the gate produced a red, and the red was named, and the red is not this change's.**
> `pnpm verify` was green twice and red once, with **`[vitest-worker]: Timeout calling
> "onTaskUpdate"`** — **the failure `architecture-suite-cleanup` recorded**, which is a *worker*
> timeout rather than a test's own wait, **with every test passing**. **⇒ And because this change
> alters the tree, the rate was measured against the tree it would have run on anyway** — **the same
> machine, the same morning, twelve runs each**: **`main` at `1998eb2` was green in 11 of 12, and
> this branch in 9 of 12.** **⇒ So the failure is pre-existing and reproduces on `main` itself**,
> **and the two rates are not separable at twelve runs each** — one run against three — **so the
> honest reading is that this change did not measurably make the gate worse, and the record does not
> claim that it did not.** **⇒ And the A/B itself was taken safely**: the work was **stashed with
> `git stash push -u`, measured, and popped**, and **every one of the five files was verified
> byte-identical against a SHA-256 taken before the stash** — **because a file restored from a
> commit discards uncommitted work, and this repository has been bitten by that twice in this
> session.**
>
> **⇒ And the sync promoted one `MODIFIED` and moved the totals by zero requirements and three
> scenarios**, from **190 / 626** to **190 / 629** — **and the zero is the arithmetic working and not
> a promotion that missed**, because a `MODIFIED` block *replaces* rather than adds, so
> `browser-verification` went **5 / 12 → 5 / 15** and **every other capability is identical**,
> which is the measurement the count exists for. **The promotion was rehearsed in full on a
> throwaway copy of `openspec/` before it touched the real tree**, and **the real promotion produced
> the rehearsal's exact SHA-256** — so the rehearsal was faithful rather than approximately so.
> **The promoter and the verifier share no reader**: the promoter walks the text with `indexOf` and
> a search for the next heading, **and the verifier splits whole text by regex**, so neither can
> inherit the other's blind spot — **and the verifier's own self-test is 5 of 5 in both argument
> orders**, because **a reader that only parses one order is half a reader**. **And the promoter's
> three guards were falsified separately, and every one refused with exit `1` and left the file
> byte-identical**: a `MODIFIED` landing on a heading the promoted spec does not carry (**a silent
> substitution wearing the name of an addition**), the same heading twice (**and replacing one of
> two is a coin flip**), and a block carrying no scenario (**a requirement is not a heading**).
> **A guard that refuses and still writes is not a guard**, so each arm measured the file's digest
> and not the exit code alone.
>
> **⇒ And the archive moved 4 files, every one byte-identical to a pre-archive digest taken
> programmatically, and Git's own rename detection confirms it independently — four renames at
> `R100` and `0 insertions, 0 deletions`.** All **16** files under `openspec/specs/` are
> byte-identical throughout. The promoted block re-verified **BYTE-IDENTICAL against the *archived*
> delta**, with the verifier pointed at the archived path **after being shown to fail loudly with
> `ENOENT` on the absent pre-archive one** — **because a verifier pointed at a path that no longer
> exists would otherwise report nothing at all.** Counts **re-counted after the move** at
> **190 requirements and 629 scenarios across 15 capabilities**, unmoved by the archive, and
> `openspec validate --specs --strict` at **15 passed, 0 failed**. `openspec list` reports **no
> active changes**. **The archive's own output said *Task status: ✓ Complete*, and this stage
> edited none of the archived files** — so the digest table is a claim about the instant the
> archive command returned, and nothing moved after it.
>
> **What this does not establish.** **Nothing about Firefox's capabilities** — every row is a fact
> about **this machine's reach**. **Nothing about the manifest**, and the `bare` arm **refutes** the
> reading that the manifest is what Firefox refused. **Nothing about the namespace, the eleven
> capabilities, or the side panel** — all three are **not measurable here**, and the probe that
> would measure them exists. **No cause for the failure**: Firefox's own output named a **Juggler**
> error and three Windows-shell errors, `MOZ_LOG` wrote no file, **and the record does not name a
> cause it did not measure.** **And nothing about a real Firefox** — **there is none on this
> machine**, so every statement is about Playwright's patched build, **which is why the record names
> it rather than saying *"Firefox"*.**

> **`load-independent-results` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-21-load-independent-results/`, and its finding is that **a clean
> `main` had a unit suite that was red in 3 of 5 full runs, and the cause was a query's cost rather
> than a missing element.** Proposal PR **#172** merged `f2b8fe5`; apply PR **#173** merged
> `8ba2a69`; sync PR **#174** merged `920b9c8`; archive PR **#175** merged `2603a32`.
>
> **And the red had a name.** Every red was the same case — `apps/extension/src/Panel.test.tsx` →
> *"the panel renders the mailbox beside the page > names the mailbox this page resolves to and the
> provider that served it"* — and **the same file alone was green in 6 of 6**. **⇒ Load-sensitive,
> and the tree did not change between a red and a green**, which is the shape this file records as
> meaning nothing in either direction.
>
> **And the cause is measured, not guessed, and it is the opposite of what the failure message
> says.** The message reads `Unable to find role="heading" and name "guerrilla"`, which looks like
> *"the heading never arrived"*. **It always arrived.** The address section arrives in **42–108
> ms**; the accessible-name query for the heading, run *after* the answer was already on screen,
> costs **170–430 ms** — **and it succeeds every time**; and the case's old form took **366 ms to
> 1413 ms** against Testing Library's **default 1000 ms** budget. **⇒ The heading was never late.
> The query was slow, and the wait's budget was spent on it.** `getByRole(role, { name })` computes
> an accessible name for every candidate carrying the role, and this panel has six headings.
>
> **And the repair is not a larger number.** A hand-picked ceiling is this repository's recorded
> defect with a bigger constant, and **there is no ceiling that is right on a machine whose cost
> moves**. **So the wait establishes the precondition by the surface's own cheap handle — the
> panel's `panel-address` testid, the popup's address text — and the expensive question is then
> asked once, synchronously, unbudgeted.** **⇒ The budget is no longer the thing that has to
> fit.** **And no shipped file changes**: both surfaces already carried a cheap handle, and the
> product does not grow a hook for a test that has not earned it. **And the same shape was at a
> second site** in `apps/extension/src/Popup.test.tsx`, because **a defect that shows up at one site
> is evidence about the sites and not about the one.**
>
> **And the requirement it carries is the green half of a prohibition this repository already
> holds.** `build-and-verification`'s *"A passing test run asserts something"* already says that
> **a failure that appears and disappears without the tree changing SHALL NOT be reported as a
> result**, because a red that means only that the machine was busy is worse than no red at all.
> **⇒ The green half is the same defect and was not covered**, and **a green that means only that
> the machine was idle is a claim about nothing.** The amendment is a `MODIFIED` and not an
> `ADDED` sibling — **two requirements about one subject is the shape this repository has recorded
> as a second spelling of a set** — and it **carries all four of the requirement's existing
> scenarios forward byte for byte**, which was done by extracting the block from the promoted file
> and splicing the new material into it rather than by retyping it.
>
> **And the falsification is 5 of 5 caught by the assertion each was aimed at**, with
> `wrongcatch`, `green`, `noop` and `harness-error` **all zero** and **every mutated file
> restored byte-identical** against a SHA-256 taken **before** the mutation. **The table after the
> repair is 20 of 20 green**, and the branch's diff is **byte-identical to the patch the table was
> measured on** — SHA-256 `cf36eb5e…` on both — **so the table measured exactly this content and
> not a tree that changed afterwards.** `pnpm verify` exited `0` **three times** with
> `PLAYWRIGHT_BROWSERS_PATH` pointed at a directory measured to hold **0 entries**, and
> `openspec validate --specs --strict` is **15 passed, 0 failed**.
>
> **And two of this change's own instruments reported a confident wrong answer before they were
> repaired, and both are the shapes this file records.** **The reader that counted the runs
> recognised only the red shape** — its pattern required the word `failed` — **so five green runs
> were reported as five harness errors**, because **a reader that matches one shape of the answer
> reports the other shape as the absence of an answer**. **And the first version of the attribution
> reader expected a message Testing Library does not emit** — it looked for `Unable to find
> role="heading"` where the message is `Unable to find an accessible element with the role
> "heading"` — **so four arms were reported as `wrongcatch` when every one of them had been caught
> by the assertion it was aimed at**. **A confident wrong answer from an unnamed reader is
> indistinguishable from a real defect until the reader itself is read.**
>
> **And the sync promoted one `MODIFIED` and moved the totals by zero requirements and one
> scenario**, from **190 / 625** to **190 / 626** — **and the zero is the arithmetic working and not
> a promotion that missed**, because a `MODIFIED` block *replaces* rather than adds, so
> `build-and-verification` went **14 / 46 → 14 / 47** and **every other capability is identical**,
> which is the measurement the count exists for. **The promotion was rehearsed in full on a
> throwaway copy of `openspec/` before it touched the real tree**, and **the real promotion
> produced the rehearsal's exact SHA-256** — so the rehearsal was faithful rather than
> approximately so. **The promoter and the verifier share no reader**: the promoter walks the text
> with `indexOf` and a search for the next heading, **and the verifier splits whole text by
> regex**, so neither can inherit the other's blind spot — **and the verifier's own self-test is
> 5 of 5 in both argument orders**, because a reader that only parses one order is half a reader.
> **And the promoter's three guards were falsified separately, and every one refused with exit `1`
> and left the file byte-identical**: a `MODIFIED` landing on a heading the promoted spec does not
> carry (**a silent substitution wearing the name of an addition**), the same heading twice (**and
> replacing one of two is a coin flip**), and a block carrying no scenario (**a requirement is not
> a heading**). **A guard that refuses and still writes is not a guard**, so each arm measured the
> file's digest and not the exit code alone.
>
> **And the archive moved 4 files, every one byte-identical to a pre-archive digest taken
> programmatically, and Git's own rename detection confirms it independently — four renames at
> `R100` and `0 insertions, 0 deletions`.** All **16** files under `openspec/specs/` are
> byte-identical throughout. The promoted block re-verified **BYTE-IDENTICAL against the *archived*
> delta**, with the verifier pointed at the archived path **after being shown to fail loudly with
> `ENOENT` on the absent pre-archive one** — **because a verifier pointed at a path that no longer
> exists would otherwise report nothing at all.** Counts **re-counted after the move** at
> **190 requirements and 626 scenarios across 15 capabilities**, unmoved by the archive, and
> `openspec validate --specs --strict` at **15 passed, 0 failed**. `openspec list` reports **no
> active changes**. **The archive's own output said *Task status: ✓ Complete*, and this stage
> edited none of the archived files** — so the digest table is a claim about the instant the
> archive command returned, and nothing moved after it.
>
> **And this change produced FOUR instrument defects, every one of which reported a confident
> wrong answer before it was repaired — which is the most this repository has produced in one
> change, and the reason the record names them.** **The reader that counted the runs recognised
> only the red shape**, so **five green runs were reported as five harness errors** — **a reader
> that matches one shape of the answer reports the other shape as the absence of an answer.**
> **The attribution reader expected a message Testing Library does not emit**, so **four arms were
> reported as `wrongcatch` when every one of them had been caught by the assertion it was aimed
> at.** **A digest comparison ran against a shell whose hashing cmdlet does not exist**, so it
> compared **two empty strings** and printed **IDENTICAL** — **a comparison that cannot read its
> inputs reports an agreement it never measured.** **And the archive's own verifier kept the
> digest keys' path separators while the archive wrote the other**, so it reported **4 MISSING
> and 0 specification files** for a move that had changed nothing. **⇒ Every one of the four is
> the same shape: a reader that matches nothing, or that cannot read its inputs, reports the
> absence of the thing it looked for** — and **a confident wrong answer from an unnamed reader is
> indistinguishable from a real defect until the reader itself is read.**
>
> **What this does not establish.** **The suite is not proven free of load-dependence** — this
> change repairs the two sites the measurement named, and **a red that never named the others is
> not evidence that they are sound**, so the requirement says a result must not depend on the
> machine and a site that does is a failure of the requirement. **The table is a table of runs,
> not a proof.** And the numbers are **this** machine's **this** load: **the property the repair
> establishes is that the query's cost is no longer inside a budget**, which is a property of the
> test and not of the hardware.

> **`architecture-suite-isolation` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-20-architecture-suite-isolation/`. Proposal PR **#163**
> merged `5ae8977`; apply PR **#164** merged `05308df`; sync PR **#165** merged `7d57b75`;
> **the archive PR number is left unfilled here**, for the reason this file records above.
>
> **And the archive moved 4 files, every one byte-identical to a pre-archive digest taken
> programmatically**, and Git's own rename detection confirms it independently — **four renames
> at `100%`** and **`0 insertions, 0 deletions`**. All **16** files under `openspec/specs/` are
> byte-identical throughout, checked against **Git**. All **2** promoted blocks re-verified
> **BYTE-IDENTICAL against the *archived* delta**, with the verifier pointed at the archived path
> **after being shown to fail loudly with `ENOENT` on the absent pre-archive one**, and its
> self-test **5 of 5** there in **both argument orders**. Counts **re-counted after the move**
> at **189 / 620 / 15**, unmoved by the archive, and `openspec validate --specs --strict` at
> **15 passed, 0 failed**. **This stage deliberately edited none of the archived files** — and
> the archive's own output said *Task status: ✓ Complete*, with every one of the change's
> **21** tasks ticked, **which is the difference between this archive and `beta-diagnostics`'s**,
> whose `tasks.md` sat at `91%` because a withdrawal was written under its unticked box after
> the move.
> **And the change's finding is that the repository's own gate shared a mutable corpus, and
> the repair for it is a vocabulary rather than a pattern.** `boundaries.test.ts` stages a
> deliberately illegal module into `apps/` or `packages/`, runs the real rule over it, and
> deletes it; **sixteen assertions do this**, and `branding-audit.test.ts` walks the same tree
> in a **parallel vitest worker** to check that the public name reaches every surface it
> claims. **The vitest config sets no `fileParallelism`**, so file-level parallelism is the
> default, and the tree is **shared filesystem state between cases written to be independent**.
>
> **And the reader-side repair that was already there was a filename *shape*, and a shape is a
> guess.** The pattern `/^__.*probe\\.[cm]?tsx?$/` matched **three of the twenty-three** stems
> the writing side actually stages: it missed a staged name whose **case** differs
> (`__BoundaryProbe.tsx`), one whose **extension** it does not name (`__boundary-probe.css`),
> one whose **name** carries no marker word at all (`__exempt.spec.ts`), and one that is a
> **family** of names (`__write-probe-<label>.ts`). **And it was spelled twice** — once as a
> `const` and once as a string literal in the same file's own allow-list — which is the
> repository's recorded shape: *a second spelling of a set is the defect*.
>
> **So the repair is one vocabulary, spelled once, and the writing side names its files from
> it.** `tests/architecture/staged-probes.ts` holds the **23 stems**, by **stem** and not by
> name, because a stem covers the three cases a name cannot: a family, two extensions, and a
> case that differs. **The writer now holds 49 uses of the vocabulary and zero `__`-prefixed
> literals**, and the reader skips by the vocabulary **before touching the filesystem** — so a
> file another worker deleted can no longer turn the skip into a failure to read.
>
> **And the check that keeps it true is the change's most useful product, because it caught
> two things on its first run.** `boundaries.test.ts` now reads its own string literals through
> the **TypeScript AST** and reports any that look like a staged name but are not in the
> vocabulary, and reports any stem the vocabulary holds that the file does not stage. **The first
> run found two backtick-spelled forms of the exempt probe's names that a text-based
> substitution had missed** — and the second thing it found was that **the security audit's
> declared figure and its test's own title still said 53** after the boundary suite gained a
> case. **A declared count that does not move when the thing it counts moves is a count nobody
> has re-read**, and the record of that is now in the audit's own comment.
>
> **And the per-suite time budget is one shared decision, where it was one file's private
> copy.** `boundaries.test.ts` raised its own to 60 s on 2026-10-03 for a measured reason —
> *a rule that writes a probe file and then re-walks the whole of `apps/`* — and
> `branding-audit.test.ts` never raised one, **so its 5000 ms timeout was the one measured
> failure that was about the machine rather than about a race.** The constant now lives in
> `tests/architecture/scan-budget.ts` and both suites apply it the same way.
>
> **And the falsification pass caught seven arms, every one by the assertion it was aimed at,**
> with every file restored byte-identical against a digest taken before the first mutation.
> **One of the seven is worth naming, because it is this repository's own recorded defect wearing
> a new hat:** a harness that restores the tree *after* removing its plant, where the removal
> **throws** because the suite already deleted the file, **leaves the mutation in the tree** — and
> the tree it left was a *widened* reader that every subsequent run then agreed with. **An
> instrument that leaves the tree it measured is worse than no instrument**, and the repair is a
> `finally` that restores unconditionally.
>
> **What this does not establish.** The gate is **not** proven deterministic under every load —
> the measurement is a table of runs, not a proof. **The larger repair is not taken**: a
> disposable corpus per suite would parameterise every scan's roots, and this repository has
> recorded why the scan functions take no argument — *an argument would be a second spelling of
> which apps to scan*. **So the smaller repair is the one the repository's own constraints point
> at, and the larger one is recorded as the question this change does not settle.**

> **`beta-diagnostics` is M13's second slice, and it is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-20-beta-diagnostics/`. Proposal PR **#158** merged
> `4e77cca`; apply PR **#159** merged `4c2569e`; sync PR **#161** merged `6ff5a82`; **the
> archive PR number is left unfilled here**, for the reason this file records above.
>
> **Measured, four of the seven are already observable from what the product knows, and two are not
> observable at all.** Creation success is `session.open()` reaching `ready` or `failed` with one of
> the eight normalized codes; mail arrival is `InboxState` reaching `checked` with a listing; provider
> failure rates are those same eight codes; and email-field injection failures are **the in-page
> recogniser's own answers** — `noField`, `fieldHoldsText`, `notTopFrame`, `filled`, `notActedOn` —
> which the product already produces and already explains. **"OTP detection accuracy" needs ground
> truth this repository does not have**: it has never received verification mail from any service and
> its corpus is authored, so a number computed against it would measure the corpus. **"Extension
> compatibility issues" is a report, not a metric**, and a channel to receive one is a server, an
> account or an address — all three of which the product does not have.
>
> **And the collision that makes this a change and not a task.** `docs/PRIVACY.md`'s *does not
> collect* list ends with *"No persisted state anywhere outside the two areas named in sections 1 and
> 2"*, and its pointer resolves to a requirement that **permits exactly what the claim forbids** —
> *"a client SHALL reach its own persisted state only through the storage layer's contracts"*,
> **plural**, and amended to add a second and a third record kind as their own contracts. **The
> grounding check proves a pointer resolves; it cannot prove the requirement says what the claim
> asserts**, and the requirement's own note says *"Grounding is not completeness."* **This is not a
> completeness gap. It is a support gap**, and the check has no shape for it.
>
> **And the resolution reaches the one that makes the check unnecessary: the measurements are
> per-session.** Did creation succeed, did a message arrive and how long after, which provider code
> failed, was the field filled and why not — **none of that needs to outlive the tab.** So the product
> can show a person their own session's outcomes, **persist nothing, transmit nothing**, and the
> privacy claim **stays true as written** — no third area, no new record kind, no adapter, no
> migration. **A measurement that does not outlive the session it happened in does not need a place
> to be stored**, and the difference between this design and one that persisted counters is the
> difference between a feature and a schema.
>
> **Its sync promoted three `ADDED` requirements and no `MODIFIED` or `REMOVED`** —
> `website-client`, `extension-client`, `privacy-disclosure` — **moving the tree from 185 to
> 188 requirements and from 605 to 615 scenarios** across the same **15** capabilities:
> `website-client` 25 → 26 and 84 → 88, `extension-client` 16 → 17 and 83 → 86,
> `privacy-disclosure` 8 → 9 and 20 → 23, with `openspec validate --specs --strict` at **15
> passed, 0 failed** and `git diff --numstat -- openspec/specs` at **64/0, 48/0 and 74/0** —
> three files and **zero deletions**, so Git's own diff confirms nothing existing was touched.
> **The count is the seventh milestone to move by three requirements**, because every one of
> its three blocks is `ADDED`, and it is **re-counted by heading after the promotion** rather
> than carried forward.
>
> **And the promotion was rehearsed in full on a throwaway copy of `openspec/`** before it
> touched the real tree, and the **promoter and the verifier share no reader** — the promoter
> walks lines with a state machine, the verifier splits whole text by regex — so neither can
> inherit the other's blind spot.
>
> **And the promoter's two guards were falsified separately**, because an `ADDED` landing on a
> heading that exists and a `MODIFIED` landing on one that does not are two different ways to
> substitute silently, wearing each other's names. Run twice, the second run **exited 1** with
> *"REFUSING: website-client already carries a requirement headed … An ADDED block must not
> land on a heading that exists"*, and every specification file's SHA-256 was unchanged; and a
> planted `MODIFIED` for a heading no specification carries **exited 1** with *"A MODIFIED
> block must replace a requirement that exists, not add one"*, with all three unchanged. **A
> guard that refuses and still writes is not a guard**, so each arm measured the files' digests
> and not the exit code alone.
>
> **And the verifier's own self-test failed on a legitimate change**, which is the sixth time
> this repository has recorded that shape. Its fourth case looked for a `MODIFIED` block in the
> change's own delta and reported *"no MODIFIED block"* — **and this change's delta is entirely
> `ADDED`**, which is a perfectly legitimate change to promote. **A self-test that fails
> because its fixture is the wrong shape** is a self-test of the fixture, not of the reader,
> and the repair was to make the case **build its own** `MODIFIED` block and its own pair of
> specification texts, so it asks the same question whatever the change under test happens to
> contain. **The negative control is in the same case**: the unsabotaged text must report no
> retired scenario, or a reader that named one for everything would satisfy the case. It is **5
> of 5** in **both argument orders** — the flag first and the flag last — because a reader that
> only parses one order is half a reader.
>
> **And the apply stage's finding was that the repository's own gate fails at random on
> `main`**, which is why the reds in its gate record are not about it.
> `tests/architecture/boundaries.test.ts` proves its own rules by **planting violations in the
> shipped tree** — `packages/mailbox/__framework-rule-probe.ts`,
> `packages/core/__storage-import-probe.ts`, `apps/web/src/__BoundaryProbe.tsx` and more — and
> **vitest runs the architecture files in parallel workers**, so the tree is shared filesystem
> state between cases written to be independent. **Measured on a pristine `origin/main`
> checkout, two consecutive runs of the architecture suite fail, each with a different set of
> failures** — four `ENOENT`s on the boundary suite's own probe files, *"the rule should report
> all 5 packages: expected 4 to be 5"*, *"chrome storage should be caught in apps/web"*, and
> the `branding-audit` 5000 ms timeout.
> `git diff origin/main -- tests/architecture/boundaries.test.ts` is **empty**.
>
> **And the correction this stage owes the record.** *"`pnpm test` is a coin flip on `main`
> itself"* **was written above, and it is not reproducible.** Re-measured afterwards, on an idle
> machine at the same commit: pristine `origin/main` **3 of 3 green**, the current tree **3 of 3
> green**, the architecture suite alone **3 of 3 green**, and `--no-file-parallelism` **2 of 2
> green**. **So the red is real — named cases, real errors, a different set each time — and it is
> a function of timing rather than of the tree.** **A red that appears and disappears without
> the tree changing is a red that means nothing**, and that is the failure mode this
> repository's own standard forbids.
>
> **And a second correction, made by the change that followed this one, and it is the larger of
> the two.** The clause *"2 of 2 green under six spinning `node` processes"* **was written here
> and it is false.** Re-measured with the **same generator** — the same `Start-Process` inside a
> `Start-Job`, six spinning `node` processes — on the same machine, at the same commit:
> **the suite is red in every run.** **And the load was real:** the generator's process count
> was measured rather than assumed — **20 `node` processes before, 26 during**, CPU time
> climbing from **38.6 s to 65.1 s**. **A load generator that loads nothing produces a green
> that measures nothing**, and this one does load.
>
> **And the red is not the shared corpus this change repaired.** In every concurrent run
> `branding-audit.test.ts` — the *reader* — is green, and every failure is in
> `boundaries.test.ts`. **The red is two of the boundary suite's own cases exceeding the shared
> 60 s budget** — *"catches a platform store or the URL in a client"* at **61.6 s** and *"keeps the
> spike unreachable from workspace code"* at **78.2 s** — **and a timeout is a process that never
> runs its `finally`.**
>
> **And that is worse than a red.** The boundary suite proves two of its rules by **mutating a
> shipped file** — `apps/web/index.html` and the repository's own `package.json` — **and the
> mutation is undone in a `finally` that a timeout never reaches.** So an interrupted run leaves
> **`apps/web/index.html` carrying an injected `<link>`** — three of them, after three runs —
> and **`package.json` carrying a stray `scripts` entry naming a quarantined probe, without its
> trailing newline**. **Both are tracked files, so a leftover is a modification that can be
> committed.**
>
> **And the leftovers make the NEXT run red**, because the rules that were proving themselves now
> find the previous run's artefacts: the stylesheet rule reports the leftover remote-origin
> stylesheet, the markup rule reports the leftover `<link>`, the custom-property rule reports the
> leftover local-token stylesheet, and the quarantine rule reports `package.json` naming a
> quarantined probe. **So a run's red is about the previous run, and the previous run was green.**
>
> **And this repository carried no remedy for it at all** — not in `AGENTS.md`, not in the
> roadmap, and not in this change's own record. **This change's record asserted the cause
> without measuring it** — *"the suite's own probes left in the tree by a cancelled run"* —
> **and an asserted cause is not a measured one.**
>
> **And the narrowing is the finding rather than a softening.** The mechanism is measured and
> named: the architecture suites **share the shipped tree as their corpus**, `boundaries.test.ts`
> stages a probe file into it while `branding-audit.test.ts` walks it, in **parallel vitest
> workers**, and the reader-side repair `branding-audit.test.ts` already carries is **a filename
> shape matching three of the twenty-three stems the writing side actually stages** — and is **spelled
> twice**. **So a gate whose red is a function of timing cannot be trusted to have shipped
> anything**, and every stage in this milestone reported its gates as green on runs that were, on
> this evidence, partly luck. **The repair belongs to the instrument and not to this change** —
> `boundaries.test.ts` is on this change's forbidden list — and **it is the next change**,
> `architecture-suite-isolation`.
>
> **And the third shape was withdrawn rather than shipped**, because the page's own tests
> refused it twice and the page was right both times. The report's first shape carried an
> **elapsed duration**, and the page forbids any interval of the product's own — its own test
> says why: *"any figure here would be an invention presented as a measurement."* **And the
> report's own sentence used the word *gone***, which the page forbids in the state where a
> provider merely failed, because a word that reads as *"gone"* tells a person something false
> about the only copy of their address — **and a test cannot tell whose *"gone"* it is.** **The
> third shape is removed rather than kept and unused**, because *a shape with no consumer is a
> schema to migrate rather than a feature*, and the panel had never shown an interval of its
> own either — so **a report would have been the first place the product showed a figure of its
> own.** Mail arrival reliability is reported as **counts**, which is what the goal asks for.
> **And the archive moved 6 files, with Git's own rename detection confirming the move
> independently — six renames at `0 insertions, 0 deletions`** — and all **16** files under
> `openspec/specs/` byte-identical throughout, checked against **Git**. All **3** promoted blocks
> re-verified **BYTE-IDENTICAL against the *archived* delta**, with the verifier pointed at the
> archived path **after being shown to fail loudly with `ENOENT` on the absent pre-archive one**,
> and its self-test **5 of 5** there in **both argument orders**. Counts **re-counted after the
> move** at **188 / 615 / 15**, unmoved by the archive, and `openspec list` reports no active
> changes.
>
> **And the digest claim is a claim about the instant the archive command returned, and one file
> was edited after it.** Five of the six are byte-identical to a digest taken programmatically
> before the command ran; **`tasks.md` is not**, because it carries the withdrawal written under
> the unticked box. **This is the same shape as `extension-permissions-review`'s archive, whose
> `tasks.md` sat at `85%` for the same reason**, and the fix is the same: **the digest table says
> what it is a claim about, and the file that moved after the move is named.** Git's own rename
> detection names it too — **five renames at `100%`** and **`tasks.md` at `91%`** — **which is why
> the digest and Git's own answer are read together and not one instead of the other.**
>
> **And the archive's own output said *"1 incomplete task(s) found"*, and the one unticked box is
> the withdrawal rather than an oversight.** Task **4.2** — the UI-conflict clause — was
> deliberately not delivered, and `design.md` D9.6 says why: the content script is the only party
> that can see its own control, and **the extension has no message kind that asks it about
> anything but the host it is beside or a field to fill**; adding one is a protocol change, and
> **a protocol change is a different change from this one**. **The scenario was removed from the
> requirement rather than left in place**, because a scenario that says *SHALL* and is not met is
> a requirement the promoted specification would carry and the product would break — **and a
> requirement that breaks is worse than a requirement that was never written.** **A box left
> unticked with a withdrawal written under it is a record; a box left unticked with nothing is an
> oversight** — so the withdrawal is written under it, and the goal is recorded rather than
> dropped: `docs/BETA.md` says *site-specific UI conflicts* is **partly collectable** and says
> what would be needed to collect it.
>
> **And the gate's own flake is the change's finding, not its defect.** The architecture suites
> **share the shipped tree as their corpus** -- `boundaries.test.ts` stages a probe file into it
> while `branding-audit.test.ts` walks it, in **parallel vitest workers** -- and the
> reader-side repair `branding-audit.test.ts` already carries is **a filename shape matching
> three of the twenty-three stems the writing side actually stages**, and is **spelled twice**.
> **That is the next change's work**, `architecture-suite-isolation`, and **the measurement it
> starts from is corrected above.**

> **`mailbox-history` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-20-mailbox-history/` — proposal PR **#154** merged `c99f00c`,
> apply PR **#155** merged `df4776d`, sync PR **#156** merged `05401e7`, and the **archive PR number
> left unfilled here** to be filled by `gh pr view` at the next change's proposal stage.
>
> **The archive moved 5 files, every one byte-identical to a pre-archive digest taken
> programmatically, with Git's own rename detection independently confirming it — five renames at
> `0 insertions, 0 deletions`.** All **16** files under `openspec/specs/` are byte-identical
> throughout, checked against **Git**. All **2** promoted blocks re-verified **BYTE-IDENTICAL against
> the *archived* delta**, with the verifier pointed at the archived path **after being shown to fail
> loudly with `ENOENT` on the absent pre-archive one**, and its self-test **5 of 5** there. Counts
> **re-counted after the move** at **185 / 605 / 15**, unmoved by the archive. **This stage
> deliberately edited none of the archived files.**
>
> **And the verifier's self-test could not be run against the archived copy until it was repaired** —
> the self-test branch hardcoded the pre-archive path while the verify branch honoured
> `SSR_DELTA_ROOT`, so **two readers of one instrument looked in different places**, and the
> self-test reported a missing file for a file that was there. **The same delta, read from two
> places, is two readers**, and the fix was to make the self-test read from the same place the
> verify does.
>
> **What the apply and sync stages said, kept because the record of a decision is not the decision.**
> Proposal PR **#154** merged `c99f00c`; apply PR **#155** merged `df4776d`.
>
> **It is the first change whose product is a capability the roadmap named and the repository had
> already half-built.** The website held exactly one mailbox, and `SpectreMailboxes` — newest first,
> a `chrome.storage` adapter, **no IndexedDB one** — existed with the note that *"a record with no
> consumer is a schema to migrate rather than a feature."* **M13 gave it a consumer, and the
> sentence that had to be retracted is why it is a change and not a task.**
>
> **The measurement that decided the scope held: `packages/mailbox` is unmoved at 166.**
> `MailboxSession.restore()` already takes whatever mailbox it is handed — `session.ts:482` delegates
> straight to `adopt(stored, inbox.check)` — and `adopt` already maps `MAILBOX_EXPIRED` to `expired`
> and anything else to `restoreFailed`, **which is precisely the roadmap's phrase *"where the provider
> session still permits access"*.** **A rise would have meant the session layer needed something and
> the proposal was wrong.**
>
> **And the apply stage produced the finding of the milestone, which is that a suite can be green
> over a product that has changed.** `docs/PRIVACY.md` said the website keeps *"**one** kind of
> record"* while the product now creates two object stores — **and the suite that checks that
> enumeration did not say so, because its observer drove `createBrowserStorage()`, an entry point no
> client uses any more.** A reader that watches an entry point no client uses is a reader watching
> nothing. **The root repaired the reader first**, and it then reported **2 stores and 2 keys** and
> went red **on the document alone** — the right order for a failure, because it says the instrument
> measures the product and the *document* is stale. **Then the document was corrected and the suite
> went green.** That is the recorded shape of a precondition defect at the largest scale this
> repository has: **the reader's precondition — which entry point does the page use — was written
> when the page used a different one, and nothing re-asked it.**
>
> **And one duplication the stage could not merge was merged by the root.**
> `browser.ts` and `indexeddb-mailboxes.ts` each held a **private copy** of the database's name and
> the single store's name — *"exactly the duplication that produces two databases for one product the
> day one of them is edited."* **`indexeddb.ts` now owns both**, and **the two-directional test that
> guarded the duplication stays**, because a guard that outlived the thing it guarded is not a guard;
> it now proves the stronger claim that the two entry points still agree on one IndexedDB.
>
> **The sync promoted one `ADDED` and one `MODIFIED`, moving the totals by exactly one requirement
> and eight scenarios: 184 → 185 and 597 → 605 across the same 15 capabilities** — `website-client`
> 24 → 25 and 79 → 84, `spectre-storage` **16 → 16** and 58 → 61. **`spectre-storage` holding at 16
> is the arithmetic working, not a promotion that missed** — a `MODIFIED` block replaces rather than
> adds — and **58 → 61 is +8 replacing +5**. `git diff --numstat -- openspec/specs` is **60/0 and
> 68/41**: one file is a pure addition and **the forty-one deletions are all inside the replaced
> block**, which is what a modification looks like and what an addition never produces.
>
> **`pnpm test` is 1351 across 69 files** (from 1319/66), reconciled as **+17** in
> `packages/storage` (86 → 103) and **+15** in `apps/web` (125 → 140), with **every other package
> unmoved** — `packages/mailbox` **166**, `packages/providers` 92, `packages/core` 54,
> `packages/mail-parser` 149, `packages/ui` 42, `apps/extension` **487** — and
> **`boundaries.test.ts` still 53**. The browser tier is **48 website and 98 extension**, and
> **`PAGE_ORDER` still names five regions** and the per-region sweeps still find five, which is the
> claim `page-composition` was left untouched to make.

> **What the proposal said, kept because the record of a decision is not the same thing as the
> decision.** M12 is closed in scope;
> `openspec list` reports no active changes and all five of its listed items have run their whole
> lifecycle. M13 is next, and **measured against its own two release lists exactly one item has not
> shipped** — every website item and every extension item is delivered, and *mailbox history* is not.
> The roadmap defines it in one line: **"Allow multiple recent mailboxes where the provider session
> still permits access."**
>
> **The website holds exactly one mailbox, and the contract that would let it hold several already
> exists** — `SpectreMailboxes`, newest first, with a `chrome.storage` adapter and **no IndexedDB
> one**, deliberately, because *"a record with no consumer is a schema to migrate rather than a
> feature."* **M13 is the change that gives it a consumer**, and the sentence that must be retracted
> is why this is a change and not a task — `spectre-storage` ends that requirement with *"the current
> mailbox is left where it is rather than replaced by the collection's head … **nothing here changes
> what the website does**"*, **which was a decision about where the product was going, written by
> `site-associations`, and is now reversed.** So the block is **`MODIFIED`** rather than shadowed by
> an `ADDED` sibling, because `openspec/specs/` holding both that sentence and a requirement about
> the website holding several mailboxes would be two requirements saying opposite things.
>
> **The measurement that decides the scope is that `MailboxSession.restore()` already takes whatever
> mailbox it is handed** — `session.ts:482` delegates straight to `adopt(stored, inbox.check)` — and
> `adopt` already maps `MAILBOX_EXPIRED` to `expired` and anything else to `restoreFailed`, **which is
> precisely the roadmap's phrase *"where the provider session still permits access"***. So
> **`packages/mailbox` is predicted to be unmoved**, and that prediction is the change's falsifiable
> plan: **a rise would mean the session layer needed something and the proposal was wrong.**
>
> **`page-composition` is deliberately untouched, and that is the load-bearing decision.** Its
> requirement says **"no sixth region SHALL be added"**, so a sixth region for recent mailboxes would
> forbid itself. **The repository already answers this for the surface immediately beside it**:
> `App.tsx` renders `LocalData` at `:356` **inside** the `product` section that closes at `:358`, with
> its own comment — *"what this browser remembers has nothing to do with what the session is doing"* —
> **and that sentence is about removal where it needed to be about returning.**
>
> **Two consequences worth naming before the work starts.** The requirement's own scenario has been
> carrying **one word for two questions since the contract was written** — *insertable* is not
> *listed*, harmless while one client used it and not harmless now, so the amendment separates them.
> And **`clearAll` gains its first real proof**: removal has been proved with a **planted store this
> build does not recognise**, and once the single-mailbox store and the collection's store both exist
> in the shipped database, **the proof becomes the product's own shape rather than a fiction planted
> beside it** — arriving as a consequence rather than as a goal.

> **`provider-terms-review` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-16-provider-terms-review/` — proposal PR **#150** merged
> `ff7082c`, apply PR **#151** merged `bd34511`, sync PR **#152** merged `9557e68`, and the **archive
> PR number left unfilled here**, to be filled by `gh pr view` at the next change's proposal stage —
> **because the last one was written as a prediction before the PR existed and had to be corrected
> against `gh pr view` in the same sentence, which is this file's own recorded rule against a figure
> nobody counted.**
>
> **The archive moved 6 files, every one byte-identical to a pre-archive digest taken
> programmatically, with Git's own rename detection independently confirming it — six renames at
> `0 insertions, 0 deletions`.** All **16** files under `openspec/specs/` are byte-identical
> throughout, checked against **Git**. All **3** promoted blocks re-verified **BYTE-IDENTICAL against
> the *archived* delta**, with the verifier pointed at the archived path **after being shown to fail
> loudly with `ENOENT` on the absent pre-archive one**, and its self-test **5 of 5** there. Counts
> **re-counted after the move** at **184 / 597 / 15**, unmoved by the archive. **This stage
> deliberately edited none of the archived files.** **All 118 architecture cases are green with the
> change directory permanently at its archive path** — and that matters more here than anywhere else,
> because this change's whole subject is documents: `docs/PRIVACY.md` and `docs/PROVIDERS.md` both
> carry claims an instrument resolves, **neither cites a path inside the change directory**, and so
> **the archive needed no citation repair** where `security-surface-review`'s did.
>
> **`openspec list` reports no active changes, which means M12's five listed items are all done** —
> three tracked and two untracked — and **the milestone's own exit criteria are met in scope.**

> **Its finding is that the absence this repository leaned on for its whole life is half wrong, and
> the wrong half came from a method rather than from a document.** `docs/PROVIDERS.md:234` cited
> `https://mail.tm/terms` -> `404` as the basis for *no terms page exists* **and cited
> `https://mail.tm/en/faq/` -> `200` in the next line** — the repository knew the site prefixes its
> real paths and probed an unprefixed one anyway. Re-measured at both shapes:
> **`https://mail.tm/en/privacy/` serves a Privacy Policy where `https://mail.tm/privacy` does
> not.** **The conclusion about *terms* survived; the method did not.**
>
> **And Guerrilla Mail publishes Terms of Service at `/tos`, linked from its own homepage, which
> this repository had never read.** Verbatim, now in the record: *"Guerrilla Mail acts as
> **Software Service Provider**"*; the service prohibits *"**Over-use our resources by repeatedly
> making many requests to our servers**"*; the licence is *"non-transferable, subject to change"*.
> Its API document publishes two sentences the record did not have — *"The API may be rate limited,
> **but we do not publish our rate limits**"* and *"**The client should not check email too many
> times as to not overload the server**"* — **the second addressed to a client, which is what this
> product is**, while it polls that provider **every 5 seconds** while a mailbox's contents are
> changing. **Nothing changes the cadence and that restraint is the requirement**: a qualitative
> prohibition is not a limit, this repository does not invent figures it has not measured, and **the
> cadence has never run against a live provider**. What ships is the requirement that the cadence
> **state the guidance it was chosen against** — **the product's footer already renders Mail.tm's
> verbatim `30; w=60`**, so the mechanism exists and only the second provider's quote was missing.
>
> **And the apply stage produced the sharpest instrument finding of the milestone: a rule that was
> holding a falsehood in place.** The new suite reported `docs/PRIVACY.md`'s attribution rows as
> claiming two things now measured false, and **did not edit the document and did not weaken the
> instrument**. Correcting it then turned **that document's own suite** red, because
> `privacy-disclosure.test.ts` asserted the row must *contain* `"No terms page exists."` and
> `https://mail.tm/terms` — **so it would have failed any correction to that row's sentence,
> including the correction that was true.** **That is the mirror of `security-surface-review`'s
> "a rule that fires without a requirement behind it": here the rule fires against the correction,
> because the rule encodes the falsehood.** A rule guarding a claim is only as good as the claim,
> and one written in 2026-10-02 from a single probed path held a sentence in place ever since.
> **What replaced the sentences is the property**: the row must name **the routes tried** — true
> whatever any single route returns — the locale-prefixed routes, the date, and that the silence is
> **neither a permission nor a prohibition**.
>
> **The sync promoted two `ADDED` requirements and one `MODIFIED`, moving the totals by exactly two
> requirements and eight scenarios: 182 → 184 and 589 → 597 across the same 15 capabilities** —
> `provider-abstraction` 10 → 11 and 25 → 29, `mailbox-session` 24 → 25 and 65 → 68,
> `privacy-disclosure` **8 → 8** and 19 → 20. **`privacy-disclosure`'s requirement count holding at 8
> is the arithmetic working, not a promotion that missed: a `MODIFIED` block replaces rather than
> adds**, and the 19 → 20 is +3 replacing +2. **It is the first milestone in four to carry a
> `MODIFIED`, and the shape is the finding** — this is the first change whose own review falsified a
> sentence inside an already-promoted requirement. `git diff --numstat -- openspec/specs` is
> **51/0, 49/0 and 44/10**: two pure additions and **ten deletions, all inside the replaced block**,
> which is what a modification looks like and what an addition never produces.
>
> **And two guards were falsified separately, because a `MODIFIED` introduces a second way to
> substitute silently.** `ADDED` onto an existing heading and `MODIFIED` onto a missing one are both
> silent substitutions wearing the other kind's name, and the promoter now refuses each before
> writing anything — measured by running it twice (**exit 1**, specs **SHA-256 unchanged**) and by
> planting a `MODIFIED` for a heading the spec does not carry (**exit 1**, all three specs
> **unchanged**). **The first attempt at that second falsification was a NO-OP that produced a green
> run** — the PowerShell `-replace` omitted `(?m)`, so `^` matched only the start of the whole file,
> the plant never applied, and the instrument reported success while measuring nothing. **A mutation
> that did not apply is not evidence**, and that is the fifth time this session a reader said nothing
> in a way that looked exactly like a pass.

> **Current milestone state (reconciled against Git and OpenSpec 2026-10-16): M0-M11 are complete
> in scope, M12's three tracked items are done (`extension-permissions-review` PRs #134–#137,
> `privacy-document` PRs #138–#141), and **two of M12's two untracked items are now done as
> well** — `security-surface-review` (PRs #142–#145) and `branding-check` (proposal **#146**, apply
> **#147**, sync **#148**, archive **#149** merged `921858f` — **and that last number was a
> prediction written before the archive PR existed, corrected here against `gh pr view`**, which is
> this file's own recorded rule against a figure nobody counted, caught by the same reader that
> wrote it), both now
> **APPLIED, SYNCED and ARCHIVED**. **What remains in M12 is the provider review**, which
> `privacy-document` scoped as not blocking it, and it is now **PROPOSED** as
> `provider-terms-review` — whose finding is that **the absence this repository has leaned on for
> its whole life is half wrong**, and half wrong for a reason worth carrying. `docs/PROVIDERS.md`
> cites `https://mail.tm/terms` -> `404` as the basis for *no terms page exists* **and cites
> `https://mail.tm/en/faq/` -> `200` in the next line**, so the repository knew the site prefixes
> its real paths and probed an unprefixed one anyway. Re-measured at both shapes:
> **`https://mail.tm/en/privacy/` serves a Privacy Policy where `https://mail.tm/privacy` does
> not.** The conclusion about *terms* survived; the method did not -- **a `404` on a guessed path
> is evidence that that path is not served, and not evidence about the site.**
>
> **And the finding with teeth: Guerrilla Mail publishes Terms of Service at `/tos`, linked from
> its own homepage, and this repository has never read them.** Verbatim: *"Guerrilla Mail acts as
> **Software Service Provider**, granting you a license for the use of the software provided by our
> website"*; the service prohibits *"**Over-use our resources by repeatedly making many requests to
> our servers**"*; the licence is *"non-transferable, subject to change"*. Its API document
> publishes two sentences the record did not have -- *"The API may be rate limited, **but we do not
> publish our rate limits**"* and *"**The client should not check email too many times as to not
> overload the server**"* -- **the second addressed to a client, which is what this product is**, and
> this product polls that provider every **5 seconds** while a mailbox's contents are changing.
> **Nothing changes the cadence and that restraint is the requirement**: a qualitative prohibition
> is not a limit, this repository does not invent figures it has not measured, and **the cadence has
> never run against a live provider at all**. What ships is the requirement that the cadence
> **state the guidance it was chosen against** -- the product's footer already renders Mail.tm's
> verbatim `30; w=60`, so the mechanism exists and only the second provider's quote was missing.
>
> **Two `ADDED` and one `MODIFIED`, so the promoted requirement count moves by exactly two** --
> **the first milestone in four to produce a `MODIFIED`, and the shape is the finding.**
> `privacy-disclosure`'s *Provider attribution is stated in neither direction* says in its body
> *"Guerrilla Mail publishes nothing this repository found"*, **and that is now measured false**, so
> the block is amended rather than shadowed by a neighbour that contradicts it. **`openspec validate`
> forced the amendment to carry its own scenario forward in full** -- *"a MODIFIED requirement
> replaces the whole block, so archive refuses to drop them"* -- which is the recorded reason that
> scenario came forward at all.
>
> **`docs/PROVIDERS.md`'s do-not-touch condition is satisfied explicitly**: the active task requires
> it, and nothing else on that list is touched.

> **`branding-check` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-16-branding-check/` — proposal PR **#146** merged `e099ef5`,
> apply PR **#147** merged `76cd65e`, sync PR **#148** merged `41ed65a`, archive PR **#149** merged
> `921858f` — **and every one of those four numbers is measured, except that the archive number was
> first written as a prediction before the PR existed**, which is this file's own recorded rule
> against a figure nobody counted, broken by the reader that wrote it and corrected against
> `gh pr view` in the same sentence. **Left unfilled is the only honest default**, and it was not
> left unfilled.
>
> **The archive moved 6 files, every one byte-identical to a pre-archive digest taken
> programmatically, and Git's own rename detection independently confirms it — six renames at
> `0 insertions, 0 deletions`.** **This change carried no `.openspec.yaml`**, which makes it the
> **second** archived change in a row without one, after `privacy-document` — while every earlier
> archive that had one kept it, including this milestone's `security-surface-review`.
> **Nothing dropped it — none was ever created.** All **16** files
> under `openspec/specs/` are byte-identical throughout, checked against **Git** rather than
> against digests **I typed**. All **3** promoted blocks re-verified **BYTE-IDENTICAL against the
> *archived* delta**, with the verifier pointed at the archived path **after being shown to fail
> loudly with `ENOENT` on the absent pre-archive one**. Counts **re-counted after the move** at
> **182 / 589 / 15**, unmoved by the archive. **This stage deliberately edited none of the archived
> files**, so the digest table needs no expiry-date qualification.
>
> **And this archive carries the one thing M11's and M12's earlier ones could not: a check that the
> document survives the archive.** `docs/BRANDING.md` cites **no** path inside the change directory
> — the previous change had to have its two citations rewritten mid-sync, because at apply time a
> change-local path was the only honest citation available. **The whole architecture suite is 107 of
> 107 green with the change directory permanently at its archive path**, which is the measurement
> rather than a simulated move-and-restore, because nothing in the document needed rewriting for the
> move to be survivable.

> **`branding-check` is M12's branding check, and its verdict is that the name stands — while the
> one thing a mail product cannot do without is the one thing that is taken.**
> **`spectremail.com` is REGISTERED**: RDAP reports it created **2020-06-03**, expiring
> **2027-06-03**, last changed **2026-08-17**, with **no nameservers**, and a company directory
> lists a business of that name at that address describing itself as *"a cloud-based email
> management app"* whose features include **private domains, token assignment to emails, mailbox
> creation and syncing**. **The domain has no nameservers, so it resolves nowhere and every
> DNS-based availability check reports it as FREE** — only the registry's own RDAP endpoint says
> otherwise. **That is the fifth recorded instance in this repository of a substitute platform
> answering about the wrong question, and the first where the substitute was DNS itself.**
> Every other check came back clean, and **three of the six produced no measurement at all** — the
> trademark control `SPECTRE` never resolved, Bluesky answers `400` on a known-good handle, and
> Product Hunt returns `HTTP 200` with **exactly 16 occurrences of the query string for a nonsense
> query**. **A control that does not resolve means the reader is not established, and a zero from
> an unestablished reader is the absence of a measurement, not a finding.**
>
> **Nothing was renamed. What shipped is the record and the instrument that makes "public branding
> should be updated cleanly" a property of the tree** — the name is one exported value and every
> surface that renders it renders that value. **Ten surfaces, eleven map rows, fifteen renderings**,
> and the eleventh row is the value's own declaration because the requirement says the name is
> declared **exactly once**. **One of the ten already did it right**: `panel-copy.ts` holds the name
> as one copy constant that `Panel.tsx` renders three times, while `Popup.tsx` spelled the same
> heading as a bare literal three times in one component. The map's own reverse direction found
> **two surfaces the root's measured table had missed** — `main.tsx:81` and `panel-main.tsx:117`,
> each a heading in the branch taken when the client's storage could not be read — so **the figure
> in the proposal's table was a reading and the figure in the instrument is a measurement**, which
> is the difference this repository records most often.
>
> **The apply stage carried a defect only the root review could see, and it is the finding worth
> carrying.** Adding `import { PRODUCT_NAME } from "@spectre-mail/ui"` was **the first time either
> app had ever imported a value from that package** — verified on `main` with `git grep`, no
> matches — and it therefore dragged `index.ts`, and so `packages/ui/src/pairs.ts`, into both
> clients' typecheck programs, where `pairs.ts:31`'s `from "./contrast.ts"` (present since M7 slice
> 1) failed `TS5097` in each. The fix the implementation reached for was
> `"allowImportingTsExtensions": true` in **`tsconfig.base.json` — a compiler option widened for
> every workspace project, with no requirement behind it**. **The repair is the subpath the package
> had already documented a pattern for**: one line, `"./name": "./src/name.ts"`, in the same
> `exports` map as `"./tokens.css"`, so a client reaching one string pulls nothing else.
> **`tsconfig.base.json` is byte-identical to `main`.**
>
> **The sync promoted three `ADDED` requirements and no `MODIFIED` or `REMOVED`, moving the totals
> by exactly three requirements and twelve scenarios: 179 → 182 and 577 → 589 across the same 15
> capabilities** — `website-client` 23 → 24 and 75 → 79, `extension-client` 15 → 16 and 79 → 83,
> `build-and-verification` 11 → 12 and 32 → 36. **Requirements moving by three because every one
> of the three blocks is `ADDED` is the arithmetic working, not a promotion that missed** — the
> **sixth** milestone to produce that shape. Re-counted by heading **after** the promotion rather
> than carried forward, and `git diff --numstat -- openspec/specs` is **59/0, 81/0, 65/0** — three
> files, **zero deletions**, so Git's own diff confirms nothing existing was touched. The promotion
> was **rehearsed in full on a throwaway copy of `openspec/`** first, and the promoter and the
> verifier **share no reader**: one walks lines with a state machine and ends a block at the next
> `### Requirement:` **or** any `## `, the other splits whole text by regex.
>
> **And one requirement figure was wrong in the change's own delta and was amended before it was
> promoted, rather than promoted wrong.** `extension-client`'s new requirement said the extension
> names the product in **six** surfaces, two of them components; it is **eight**, four of them
> components. **The source of the wrong figure was the root's own table**, not the instrument —
> the two extra are the pair `main.tsx` and `panel-main.tsx` rendered above. **A requirement's
> count is a claim about the tree, and promoting a claim the apply stage had already disproved
> would have put a false figure into `openspec/specs/` permanently**; the amendment is written into
> the delta with its reason, which is the recorded practice and the reason an archived delta and a
> promoted spec are the same blocks.
>
> **`pnpm test` is 1308 across 66 files** (from **1290/64**), reconciled as **+4** in `packages/ui`
> (38 → 42) and **+14** in `tests/architecture` (93 → 107, of which **14** are the new
> `branding-audit.test.ts`). **`packages/storage` is still 86**, `apps/web` still **125**,
> `apps/extension` still **487**, and **`boundaries.test.ts` still 53** — the last because this
> change adds no boundary rule, since every property it introduces already had an instrument or
> got one here.
>
> **`pnpm test:browser`: thirteen runs, twelve green, one red, and the red is UNATTRIBUTED.** It
> failed the extension tier 1-of-98 once and did not reproduce in twelve subsequent runs, and the
> reader that would have named the failing case was written against the wrong output shape and
> matched nothing. **A red with no name is not a finding**, so it is recorded rather than rounded to
> thirteen green; it is *consistent with* the two pre-existing unattributed reds in
> `security-surface-review`'s `tasks.md` 6.4, and **consistent with is not an attribution**.

> **Current milestone state (reconciled against Git and OpenSpec 2026-10-14): M0-M11 are complete
> in scope, and M12's three tracked items are done — **two of them as of
> `extension-permissions-review` (PRs #134–#137) and the third as of `privacy-document`, which is
> APPLIED. SYNCED and ARCHIVED (PRs #138–#141).** The cursor is on **M12's security review**,
> which was never one of the three tracked items and is now **APPLIED, SYNCED and ARCHIVED** —
> `security-surface-review`, proposal PR **#142** merged `904a7a6`, apply PR **#143** merged
> `a02de19b`. **M12's security review is therefore done.**
>
> **`security-surface-review` is APPLIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-14-security-surface-review/` — proposal PR **#142** merged
> `904a7a6`, apply PR **#143** merged `a02de19b`, sync PR **#144** merged `3ac06f9`, archive PR
> **#145** merged `281265a` — **and that last number was filled in by `gh pr view` at the next
> change's proposal stage rather than predicted at the archive stage**, for the reason this file
> has recorded before: *a predicted PR number in a document other stages cite by name is a figure
> nobody counted.*
>
> **The next change is `branding-check`, M12's branding check, and it is PROPOSED.** Its six
> checks were run against the sources themselves on 2026-10-16, and **the name stands**: GitHub,
> npm, PyPI, crates.io, RubyGems, Packagist, Docker Hub and Mastodon all answer their own "this
> does not exist", **0** of **924** Firefox add-ons carry the name, and the **Chrome Web Store**
> returns its own *"No search results"* — with a `1password` control rendering **9** cards, because
> **a zero from a reader whose control did not resolve is the absence of a measurement and not a
> finding.** **The one loss is the one that matters: `spectremail.com` is registered**, since
> 2020-06-03, held, with **no nameservers** — so **every DNS-based availability check reports it as
> free** and only the registry's own **RDAP** endpoint says otherwise. That is the **fifth**
> recorded instance of a substitute platform answering about the wrong question, and the **first**
> where the substitute was **DNS itself**. **Three of the six checks produced no measurement at
> all** and are recorded as unmeasured with no verdict attached. Nothing is renamed; what ships is
> the record plus the instrument that makes *"public branding should be updated cleanly"* a property
> of the tree — and **one of the eight surfaces naming the product already does it right**, because
> `panel-copy.ts` holds the name as one copy constant that `Panel.tsx` renders in three places
> while `Popup.tsx` spells the same heading as a bare literal three times.
>
> **The archive moved 7 files, every one byte-identical to a pre-archive digest taken
> programmatically, with `.openspec.yaml` kept**, and Git's own rename detection independently
> confirms it — **seven renames at `0 insertions, 0 deletions`**. That is cleaner than
> `extension-permissions-review`'s archive, where `tasks.md` sat at 85% because that stage edited
> it after the move, **and cleaner than `privacy-document`'s**, which carried no `.openspec.yaml`
> at all because none was ever created. **This stage deliberately touched none of the archived
> files**, so the digest table needs no expiry-date qualification. **All 16** files under
> `openspec/specs/` are byte-identical throughout the archive — checked against **Git**, not
> against digests **I typed**, because a hand-transcribed digest once reported a file as differing
> that `git status` never listed as modified. All **3** promoted blocks re-verified
> **BYTE-IDENTICAL against the *archived* delta**, with the verifier pointed at the archived path
> **after being shown to fail loudly with `ENOENT` on the absent pre-archive one**. Counts
> **re-counted after the move** at **179 / 577 / 15**, unmoved by the archive.
>
> **`security-surface-review` is M12's security review, and its finding is that the one rule
> this repository never wrote is the one that matters most.** `chrome.storage.local` holds a
> provider **session token** under `current` and again under `mailboxes`, and
> `docs/PRIVACY.md:27` names it in one line — while **no requirement anywhere said where a
> credential may travel.** The boundary that kept it correct was a **comment** at
> `apps/extension/src/protocol.ts:160` explaining why a creation answer carries an address and
> an id rather than the whole mailbox. **A true comment, and a comment is not a requirement: it
> fails no gate and nothing notices its erosion.** Seven of the roadmap's **nine** areas were
> already required and instrumented, which is the review's second finding — most of M12's
> security work was already done, by changes written for other gaps. What ships is the
> **instrument** rather than a code change: **zero production edits**, a **test-owned** map in
> `apps/extension/src/protocol.test.ts` (**22** cases, the kind → may-it-carry-a-credential
> question, asserted **both ways**) rather than a boundary rule — D1's reason is that a scan
> would fire on that file's own forbidden-token list, the **fourth** recorded instance of this
> shape — and `tests/architecture/security-audit.test.ts` (**18** cases) which resolves every
> citation `docs/SECURITY.md` makes and **names one that resolves to nothing**.
> **`boundaries.test.ts` staying at 53 is the measurement D1 turns on**: two of this change's
> properties are about *values crossing a message boundary*, and a rule can only see which module
> may import which, so a rule here would have been decoration. `packages/storage` is still **86**
> with an **empty** `git diff --stat`, `packages/ui` still **38**, `apps/web` still **125**, and
> `manifest.json` **byte-identical by Git blob hash**. **`pnpm test` is 1290 across 64 files**
> (from **1250/63**), reconciled as **+22** in `protocol.test.ts` and **+18** in the new suite —
> **and the standing figure in the Testing block below read `1228 across 62` until this stage
> corrected it**, two changes stale, found by this change and *reported* rather than corrected
> because its task 6.3 forbids it writing this file.
>
> **The sync promoted three `ADDED` requirements and no `MODIFIED` or `REMOVED`, moving the
> totals by exactly three requirements and thirteen scenarios: 176 → 179 and 564 → 577 across the
> same 15 capabilities** — `provider-abstraction` 9 → 10 and 20 → 25, `extension-client` 14 → 15
> and 75 → 79, `build-and-verification` 10 → 11 and 28 → 32. **Requirements moving by three
> because every one of the three blocks is `ADDED` is the arithmetic working, not a promotion
> that missed** — the fifth milestone to produce this shape, after `incoming-mail-notification`,
> `panel-mailbox-choice`, `extension-permissions-review` and `privacy-document`. Re-counted by
> heading **after** the promotion rather than carried forward. The promotion was **rehearsed in
> full on a throwaway copy of `openspec/`** before the real tree, and **the promoter and the
> verifier share no reader** — one walks lines with a state machine and ends a block at the next
> `### Requirement:` **or** any `## `, the other splits whole text by regex.
>
> **And the verifier's own self-test failed on its first run, which is why its tally was not
> taken from it.** Case 3 built its mutation by replacing `"a "` inside its own **search
> string** — `### Requirement: `, which contains no `a ` — so the mutation was a **no-op** and
> the self-test reported *"one word changed inside a promoted block is reported by name"* as
> **FAIL** for the right reason and **PASS** for the wrong one once repaired. **A self-test
> whose mutation did not apply is a self-test that passed a comparison it never performed**, and
> the repair was to build the mutant from the block's own text and **assert it applied**. The
> repaired self-test is **4/4**, its first two cases being a known-resolving citation read before
> any failure is claimed and a `## ADDED Requirements` planted between two requirements.
> **The promoter's guard was falsified separately**: run twice, the second run **exited 1** with
> `REFUSING: provider-abstraction already carries a requirement headed …` and left all three
> specification files **SHA-256 unchanged** — because an `ADDED` block landing on a heading that
> already exists is a silent replacement wearing the name of an addition.
>
> **And the apply stage carried a defect only the root review could see, and it is the finding
> worth carrying forward.** `docs/SECURITY.md` cites two of this change's three requirements by
> their path **inside the change directory**, because at apply time they do not exist in
> `openspec/specs/`. Both resolve today and **only** today. **Measured, by performing the move
> and putting it back:** moving the directory to `openspec/changes/archive/2026-10-14-security-surface-review/`
> turned the suite **1 of 18 red**, naming both citations as `— no such file` — and **pointing
> them at the archived copies would not resolve either**, because an archived delta path has
> **seven** segments and the reader accepts **six**. **The promoted specification is the only
> citation form that survives the archive**, so the repair belonged to the sync stage alone.
> **The same one-command measurement re-run after the rewrite leaves it 18 of 18 green**, which
> is the evidence the obligation was discharged rather than merely re-pointed. **An instrument
> widened to accept a seven-segment path would have been the shape this repository records most
> often: a check loosened to accommodate a document pointing at the wrong thing.**
>
> **M10 is complete in scope, and the history below is kept in the order the milestones
> happened.** The `side-panel-runtime-facts` spike that unblocked
> **M11** is **APPLIED, VERIFIED and ARCHIVED** at
> `openspec/changes/archive/2026-10-11-side-panel-runtime-facts/` — proposal PR **#111** merged
> `dd4fc3f`, apply PR **#112** merged `e2e1611`, **no sync stage because the change declares
> `skip_specs` and promoted nothing** (the promoted counts stand at **163 requirements and 504
> scenarios across the same 14 capabilities**, re-counted by heading *after* the archive rather
> than carried forward, and **its archive moved 4 files every one byte-identical to its
> pre-archive original with `.openspec.yaml` kept**). **M11 slice 1 has since run its whole
> lifecycle as `side-panel-surface` and is APPLIED, VERIFIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-12-side-panel-surface/` — apply PR **#115** merged
> `11a415c`, sync PR **#116** merged `4c93975`, archive PR **#117**. **The archive PR number
> was left unfilled by the archive stage rather than guessed, because that stage was told not to
> open the PR and a predicted PR number in a document other stages cite by name is a figure
> nobody counted** — `gh pr view` filled it in one command afterwards, which is the honest
> order. **Unlike the spike it declares no `skip_specs`, so it had a real sync
> stage and the promoted counts stood at 166 requirements and 520 scenarios across the same
> 14 capabilities** — `extension-client` 10 → 12 and `in-page-integration` 16 → 17, **three
> requirements rather than five because two of its five blocks are `MODIFIED` and each
> replaces rather than adds, the fourth milestone to produce that arithmetic.** Re-counted by
> heading *after* the archive rather than carried forward: **166/520, unmoved by that stage**, with
> `openspec validate --specs --strict` at **14 passed, 0 failed**, the archive having moved **6
> files every one byte-identical to its pre-archive original with `.openspec.yaml` kept**,
> `openspec/specs/` byte-identical throughout, and all **5 promoted blocks byte-identical to
> the archived deltas** against a freshly written reader.
>
> **M11 slice 3 (`panel-verification-state`) and M12 slice 1 (`extension-clear-data`) have both
> run their whole lifecycles since, and the count neither of them wrote down was found by this
> change's own archive stage — so both are recorded here together.**
> **`panel-verification-state`** is APPLIED, VERIFIED, SYNCED and ARCHIVED at
> `openspec/changes/archive/2026-10-13-panel-verification-state/` — proposal PR **#124**, apply
> **#125** merged `28f1360`, sync **#126** merged `b569ff6`, archive **#128** merged `e723fba` —
> **and its sync promoted one `ADDED` requirement carrying seven scenarios in
> `extension-client`, moving the tree from 166/527 to 167/534.** That change recorded the
> figure correctly in its own narrative (`docs/ROADMAP.md`: *"the tree is 167 requirements /
> 534 scenarios / 14 capabilities"*), **so it is not accurate to say the step went unrecorded —
> what went stale was the standing headline at the top of the Project Status block, which still
> read 166/527 from `panel-mailbox-choice` and which nothing re-checks.** **That distinction is
> the whole finding, and it has a shape worth naming: the figure a reader copies is the headline,
> and the headline is the one number in the block no change has to touch to record itself.** The
> consequence was concrete — this change's own first draft of its entry inherited the stale
> headline, computed its deltas against it, and published **+2 requirements and +17 scenarios**
> where the tree says **+1 and +10**. **The error was caught only by counting the tree, three
> edits after it was written**, and a ledger whose headline can be two syncs stale while its
> body is correct has no way to notice.
>
> **`extension-permissions-review` (M12's permissions review) has since run its whole lifecycle
> and is APPLIED, VERIFIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-14-extension-permissions-review/` — proposal PR **#134**
> merged `7c9be91`, apply PR **#135** merged `3d9bd05`, sync PR **#136** merged `00be929`, archive
> PR **#137** merged `2b3ee7d` — **and that archive PR number was filled in by `gh pr view` after
> the merge rather than predicted**, because a PR number in a document other stages cite by name
> is a figure nobody counted. **Git's own rename detection confirmed the move's byte-identity
> independently of the digests that measured it, and it named the one file this stage edited
> after the move**: four renames at `100%` and `tasks.md` at **85%**, which is 6.4 ticked plus
> the archive record. **A verification that is true only before the work that follows it is a
> verification with an expiry date**, so the digest table is a claim about the instant the archive
> command returned and says so.
> **The finding it was built on was wrong in its reasoning, and that is the part worth
> reading.** `docs/PROVIDERS.md` §4.6 had recorded that the `side_panel` key and the
> `sidePanel` permission *"cannot be separated on this substrate"* — **which was two cells of
> a 2×2 with two never run**, and both were constructible with the staging the probe already
> had. All four cells are now measured, and the answer **contradicted the shape of the claim
> rather than its conclusion**: the key alone does **not** work without the permission
> (`chrome.sidePanel` is `undefined` with the key present and the permission absent), so
> **`sidePanel` stays and `apps/extension/static/manifest.json` is byte-identical**.
> **A measurement recorded as a limitation turned out to be a measurement that had not been
> taken.**
>
> **What ships is the instrument rather than the answer**: a test-owned permission map in
> `apps/extension/e2e/manifest.spec.ts` — `permission → the call that reaches it, or the
> manifest key that earns it` — asserted **both** ways, the new direction being the one that
> matters (**a permission declared with nothing behind it**). **It lives in a test file and
> nowhere else**, because a rule a comment can satisfy is not a rule. **`tabs` is why the map
> and not a scan**: read twice in shipped code and deliberately undeclared, so a scan would
> have reported it as a false failure and the repair would have been to declare it. **No
> boundary rule was added**, and **the boundary count staying at 53 is the measurement** — a
> rule added where an instrument already exists is not coverage.
>
> **Three false claims were corrected in the same change, and all three were one error in
> three files**: substituting *"does a module spell `chrome.<name>`"* for the requirement's
> *"no shipped surface **uses**"*. Measured on the shipped tree with comments stripped,
> **of 71 occurrences under `apps/extension/src`, 70 are inside comments**, and the single
> one in code is `service-worker.test.ts`'s own forbidden-token list. **Shipped code reaches
> the platform through `Reflect.get(globalThis, "chrome")` with member names as data**, which
> is the boundary rule this repository already enforces.
>
> **The sync promoted one block and moved the totals by zero requirements and one scenario:
> 168 → 168 and 544 → 545 across the same 14 capabilities**, `extension-client` 14 → 14 and
> 74 → 75. **Requirements moving by zero is the arithmetic working, not a promotion that
> missed** — a `MODIFIED` block replaces rather than adds, the fourth milestone to produce
> this shape. **Re-counted by heading after the archive rather than carried forward**, with
> `openspec validate --specs --strict` at **14 passed, 0 failed**, `openspec list` reporting
> **No active changes**, all **5** archived files byte-identical to pre-archive digests
> **including `.openspec.yaml`**, all **14** files under `openspec/specs/` byte-identical
> throughout the archive, and the promoted block re-verified **BYTE-IDENTICAL against the
> archived delta** — because archiving is a move, and a move is the operation most likely to
> quietly drop a file.
>
> **The counts that did not move are the measurement the change turned on**: `packages/ui`
> still **38**, `packages/storage` still **86**, `apps/web` still **125**, and
> **`apps/extension` still 465** — which is *required* to be identical, because the only case
> the change adds lives in the browser tier that no Vitest glob collects. `pnpm test` is
> **1228 across 62 files**; `pnpm test:browser` is **40 website and 98 extension**, 5/5 green.
>
> **Three instrument defects from this stage are recorded because each produced a confident
> wrong answer.** Two of them are the same defect in two instruments written independently:
> **Vitest writes its summary to stderr with SGR codes around every token**, so a regex
> written against clean text never matches — one reader reported **five green runs as five
> `HARNESS-ERROR`s**; and **Playwright's summary parentheses hold a duration, not a count**,
> so a second reader reported **four green runs as four `HARNESS-ERROR`s**. **Both repairs
> were in the reader and neither in the tally**, and both readers were then given self-tests
> (**6/6 each**) whose first case is the exact shape that broke them. **The sync's two
> block readers shared no code and no reader**, and the verifier was falsified before its
> verdict was trusted: one word changed inside the promoted block, and the counts stayed
> **14 / 75** while the whole-block comparison named the line — **a count cannot detect a
> wrong block, and that is now demonstrated rather than asserted**. And **`gh pr merge` exited
> `1` on a merge that had already succeeded**, so the state was read with `gh pr view` rather
> than taken from the exit code: **a command that reports a successful operation as a failure
> is the mirror of the one that reports a failure as a success**, and this repository has
> recorded the second shape four times.
>
> **`privacy-document` is M12's privacy-documentation item, and is APPLIED and SYNCED.** Proposal PR
> **#138** merged `86c2296`, apply PR **#139** merged `6c4d0f2`, sync PR **#140** merged `b86c9af`,
> archive PR **#141** merged `7476099` — **that last number filled in by `gh pr view` at the next
> change's proposal stage rather than predicted at the archive stage, for the reason this file has
> recorded before.** **`docs/PRIVACY.md` is 221 lines and
> ships the one record nobody had named**:
> `chrome.storage.local`'s `site-mailboxes`, a `hostname` → mailbox id map written at
> `content-script/controller.ts:348` and **only after an insertion lands**. It is **the only
> browsing-adjacent record this product keeps**, and no document named it — `README.md` stopped at
> *No backend / No account / Client-side storage* and §29 at the single word `local-first`.
> **A privacy document that omits the one record resembling browsing history is worse than none,
> because its presence implies the omission was considered**, which is why it leads the document.
>
> **What ships is the instrument as much as the document**, and it is at
> `tests/architecture/privacy-disclosure.test.ts` — **22 cases, 1734 lines**, a **test-owned map
> rather than a scan**, every enumerable claim compared against a constant **the code itself
> exports**, asserted **in both directions**. The file self-tests **four** of its readers and audits
> itself for pattern-freeness and for sharing no reader with the boundary suite.
> `boundaries.test.ts` staying at **53** is the prediction: this change adds no boundary, because
> every property it introduces is about a document and none is structural.
>
> **`pnpm test` was red on the shipped tree, and the cause was a reader in another file.** The
> first apply report said the new file's 22 cases passed on a first run — **it had never run
> `pnpm test`** — and `pnpm test` was red: *conﬁnes provider adapters to `packages/providers`*
> reported **six violations, every one naming the new file**. **`stripComments` tracks line
> comments, block comments and three string delimiters, and has no state for a
> regular-expression literal** — so a backtick inside one opened a template string that ran to the
> next backtick, the reader desynchronised for the rest of the file, and **the doc comment
> immediately below it — naming the three adapter identifiers while explaining this very defect —
> was emitted verbatim as if it were code.** Replicated rather than argued: the reader
> re-implemented byte-for-byte over **235** files, **one** containing the literal; restoring only
> the pattern turns that single case red with **3 identifier + 3 pattern hits**; repairing it
> returns the file to green with its SHA-256 **byte-identical**. **The remembered split was 4+2
> and the measured split is 3+3** — the total was right and the split was wrong, and **the split is
> what explains the mechanism.** **The cause was repaired on that branch, and the reader defect was
> left recorded and not fixed there**, because `boundaries.test.ts` is outside that change's write
> scope. **⇒ It is fixed now, by `fix/comment-stripper`, and that sentence is corrected rather than
> left to read as current state.** `tests/architecture/comments.ts` holds the reader and **parses
> the file with the TypeScript compiler instead of scanning characters**, so a backtick inside a
> pattern literal is a pattern literal and the desynchronisation cannot happen; its second argument
> is the **path**, required rather than defaulted, so a call site that forgets it throws instead of
> quietly reading nothing. **Measured over the whole corpus: 314 files read, 0 length mismatches, 0
> comments left visible** — and **7 of 262** shipped script files had been leaking comment text into
> "code" before the repair: `corpus.test.ts` 13 spans, `manifest.spec.ts` 12, `popup.spec.ts` 1,
> `service-worker.test.ts` 7, **`boundaries.test.ts` 52**, `design-record.test.ts` 7,
> `privacy-disclosure.test.ts` 34. **The 52 is the one worth reading twice**: the file that owns the
> reader had been reading its own comments as code, which is why a rule in it could fire on
> documentation and nothing in the repository could say so.
>
> **Two limits were recorded rather than engineered away, and the second is the one worth carrying.**
> A declared count guards a *silent* edit, not a deliberate one — **a decision is caught by
> nothing**, so the count establishes non-silence rather than completeness, and the reverse
> direction needs a name predicate over `PANEL_COPY` that **this change's own design forbids**
> (D3). **The instrument that would catch it is the instrument the design rules out**, and that
> trade is paid in public rather than hidden. And **`tests/architecture/` has no `tsconfig.json`
> and is not a workspace member, so `pnpm typecheck` does not check either architecture file's
> types** — recorded as a limit on what `pnpm verify` establishes here, and **not** repaired,
> because adding a `tsconfig` would move every future gate's typecheck scope.
>
> **And the orchestrator nearly recorded a false finding against the same class.** Spot-checking the
> document's *"does not collect"* pointers independently, a reader requiring `### Requirement: `
> immediately before the cited text returned **five MISS out of six** — **and all five resolved**:
> every heading carries a subject before the cited phrase, so the reader was **narrower than the
> rule it was checking**. Re-run against the heading lines, **all six resolve** and the slug
> `requirement-persistence-is-reached-through-one-contract` matches its heading exactly.
> **This is the most-recorded defect in this repository, and the instance that produced the
> instinct to record a finding here was caused by an instrument that could not fail in the
> direction it was aimed at** — so the lesson is not *check carefully* but that **a confident
> wrong answer from an unnamed reader is indistinguishable from a real defect until the reader
> itself is read.**
>
> **The sync promoted one new capability, `privacy-disclosure`, at 8 requirements and 19 scenarios,
> moving the totals from 168 → 176 requirements and 545 → 564 scenarios across 14 → 15
> capabilities**, with `extension-client` **unmoved at 14 / 75** and every other capability unmoved, which is *required*
> here because the delta is `ADDED`-only and a new capability has to touch nothing else.
> `openspec validate --specs --strict` is **15 passed, 0 failed**. The promotion was **rehearsed in
> full on a throwaway copy of `openspec/`** before the real tree, and the **promoter and the
> verifier share no code and no reader** — one reads blocks with a line-by-line state machine, the
> other splits whole text by regex — so **neither can inherit the other's blind spot**. The
> verifier's reader **self-test 4/4**, and it was **falsified before its verdict was trusted**:
> one word changed inside a promoted block left the counts at **`8 / 8`** while the whole-block
> comparison moved the digest and **named line 4**; a `## ADDED Requirements` planted between two
> requirements was caught; and **the verifier's own third self-test proves the block count is equal
> in exactly the shape that hides absorption**, so a count cannot detect a wrong block here either.
> **Two limits are stated rather than smoothed over: the promoted spec's `## Purpose` is prose
> written at sync and is not in the delta, so byte-identity covers the 8 requirement blocks and
> nothing else; and the promoter refuses to run over an existing spec**, because the first sync
> tool in this repository logged a deletion it never performed.
>
> **The archive moved 4 files, every one byte-identical to its pre-archive digest, and Git's own
> rename detection independently confirmed it: four renames at `100%` and `0 insertions, 0
> deletions`** — a cleaner result than `extension-permissions-review`'s, where `tasks.md` sat at 85%
> because that stage edited it after the move. **This stage deliberately touched none of the archived
> files**, so the digest table needs no expiry-date qualification. All **16** spec files byte-identical
> throughout, checked against **Git** rather than against digests **I typed** — because on the first
> attempt I transcribed one by hand, dropped a single character, and reported a file as differing that
> `git status` never listed as modified. **The promoted blocks re-verified BYTE-IDENTICAL against the
> *archived* delta**, with the verifier pointed at the archived path after being shown to fail loudly
> with `ENOENT` on the absent pre-archive one. `openspec list` → **No active changes**;
> `openspec validate --specs --strict` → **15 passed, 0 failed**; counts **re-counted after the move**
> at **176 / 564 / 15**, unmoved by the archive.
>
> **Two figures a copy from an earlier archive would get wrong.** This change carries **4 files and no
> `.openspec.yaml`**, where five changes before it carried five including the yaml — **nothing dropped
> it; it was never created.** And the archive raised a **non-blocking** warning that the proposal
> lacks a `## What Changes` section, which is **half wrong**: `## Why` **is** present and the second
> section is called **`## What ships`**, so it is a header-naming variance and not a missing section.
>
> **`M12`'s three tracked items are done, and M12 is not thereby closed.** Its section lists five —
> **the security review and the branding check were never among the three tracked ones** and have
> never been started. The cursor is on **the security review**.
>
> **`extension-clear-data` is M12 slice 1, and is APPLIED, VERIFIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-13-extension-clear-data/` — proposal PR **#130** merged
> `7e7fd81`, apply PR **#131** merged `62eb976`, sync PR **#132** merged `908e555`, archive PR
> **#133** merged `bc0be20`. **That archive PR number was left unfilled by the archive stage for
> the reason recorded above, and is filled in here by `gh pr view` — which is the honest order:**
> a predicted PR number in a document other stages cite by name is a figure nobody counted.
> **It was taken ahead of M12's permissions review because the gap was recorded *inside a
> promoted requirement* rather than merely suspected** — `spectre-storage` already required a
> whole-area removal through one contract and **no shipped surface called it**. The panel now
> offers a two-step confirmed removal mirroring the website's `LocalData.tsx`, reaching
> `clearAll` through the `SpectreStorage` contract **and naming none of the four keys
> `chrome.storage.local` holds**. **`packages/storage` is untouched at 86 tests and its
> `git diff --stat` is empty**, which is the measurement rather than a promise: `clearAll()`
> already existed, already meant the whole area, and its falsification already existed twice.
> **The sync promoted three blocks — one `ADDED` and two `MODIFIED` — and moved the totals by
> one requirement and ten scenarios: 167 → 168 and 534 → 544 across the same 14 capabilities**,
> `extension-client` 13 → 14 and 65 → 74, `spectre-storage` 16 → **16** and 57 → 58. **The
> requirement count holding at 16 is the predicted outcome, not a promotion that missed**: a
> `MODIFIED` block replaces rather than adds, and `+9 +1 = +10` accounts for the scenario
> delta exactly. **Re-counted by heading after the archive rather than carried forward**, with
> `openspec validate --specs --strict` at **14 passed, 0 failed**, `openspec list` reporting
> **No active changes**, all **5** archived files byte-identical to pre-archive digests,
> `openspec/specs/` byte-identical throughout the archive, and all **3** promoted blocks
> re-verified byte-identical against the **archived** deltas — because archiving is a move, and
> a move is the operation most likely to quietly drop a file.
>
> **`panel-mailbox-choice`'s sync has since moved the scenario count and the requirement count
> not at all: `openspec/specs/` now holds 166 requirements and 527 scenarios across the same
> 14 capabilities**, re-counted by heading across the tree after the promotion and counted
> twice, with `openspec validate --specs --strict` at **14 passed, 0 failed** — `extension-client`
> **12 → 12 requirements and 52 → 58 scenarios**, `in-page-integration` **17 → 17 and 67 → 68**.
> **Three blocks promoted and zero requirements added is the first time in this repository
> that every promoted block replaced rather than added**, so the block count (3) is not the
> requirement delta (0) and a reader expecting either figure from the other would be wrong. The
> scenario delta of **+7** is the sum of **+5, +1 and +1** and was measured rather than
> predicted. **Two `docs/ROADMAP.md` figures quote the superseded 166/520 and were left for
> the root orchestrator, which owns that file.**
>
> **The side panel is therefore no longer a surface `page-composition` declares absent by
> requirement — it ships.** It names the host of the page beside it and re-asks on a tab
> switch, and it does so over the route the spike priced as free: **the content-script round
> trip and not the `tabs` permission**, so `tab.url` stays withheld and no permission was added
> to read it. **The answer is a hostname and nothing else**, because a signup page's query
> string is where its tokens are. **The cursor moves to M11 slice 2, APPLIED, VERIFIED, SYNCED
> and now ARCHIVED as `panel-mailbox-choice`** — archived on 2026-10-12 to
> `openspec/changes/archive/2026-10-12-panel-mailbox-choice/`, with all **6** of its files moved
> SHA-256 byte-identical including **`.openspec.yaml`**, all **15** files under `openspec/specs/`
> byte-identical throughout, and the counts **re-counted after the move rather than carried
> forward** at **166 requirements and 527 scenarios across 14 capabilities** — unmoved by the
> archive, which is what a move should show. **All three archived delta blocks were then re-read
> from their archived copies and compared as whole blocks against the promoted specs, and each is
> byte-identical** — and **this change's own deltas could not exercise the block reader's end
> condition**, since each carries exactly one section heading placed *before* the first
> requirement; a requirement-only reader returns the same 2 and 1 blocks here. The condition was
> exercised against a real archived delta that does carry sections after requirements
> (`incoming-mail-notification`'s `extension-client`, 8 blocks), where the faulty reader absorbs
> `## MODIFIED Requirements` and `## ADDED Requirements` **while returning the same block count of
> 8** — so a count-based check can never catch it and only a whole-block content comparison does.
> And it is **one item, not the two `docs/ROADMAP.md`'s Project Status
> block names.** Exploration split them, because **both amend the same `extension-client`
> requirement heading**, and two unrelated amendments to one heading in one delta is the shape
> this repository records as where an amendment gets attributed to the wrong assertion. Slice 2
> takes **"recent mailboxes" is displayed and not offered** — the panel renders every held mailbox
> as inert `<span>` text with no control on any of them. **"Whether verification mail is pending"
> has no representation at all** and remains the one item on either of the M11 section's two lists
> slice 1 did not touch; it is a later slice because it needs a *definition* before it can be
> specified, **and a change cannot be designed on a guess about what "pending" means.** **What
> none of this measured is whether a person can reach
> the panel**: with `openPanelOnActionClick` unset, the panel is reachable only through
> Chromium's own side-panel entry point, and no instrument in this repository reads a browser's
> own UI.
> **The spike is also the third recorded instance of the "an artefact the measurement itself
> creates" defect — and the first two instances were both in the *instrument*, so this one
> being in the *rule* is the news**: its storage rule reported the probe's own staged copy in
> `apps/extension/test-results/` for the `chrome.storage.local` calls its **exempt source** is
> written with, so the same file was judged twice with only the directory differing. See the
> change's `design.md` D10, and D11 for the second gate failure, where `eslint.config.js`
> declares one environment per file and **declaring the union would have silenced both errors by
> teaching three existing worker fixtures that `document` exists**. **Ten deliberate violations
> were run against the instrument and the two new controls, all caught**, every file restored
> byte-identical by SHA-256 — **and one of the ten first reported as a survivor because the
> harness had the polarity backwards**, which is recorded because an arm written that way reports
> a correct configuration as broken and the obvious repair is to delete the thing that was right.
> **The `alarms-packing-interval` spike that unblocked M10's remaining work is
> **APPLIED, VERIFIED and ARCHIVED** at
> `openspec/changes/archive/2026-10-10-alarms-packing-interval/` — proposal PR **#104** merged
> `de00857`, apply PR **#105** merged `716049f`, **no sync stage because the change declares
> `skip_specs` and promoted nothing**. **M10 slice 4, the incoming-mail
> notification** (`incoming-mail-notification`), is **APPLIED, VERIFIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-11-incoming-mail-notification/` — proposal PR **#107** merged
> `788d742`, apply PR **#108** merged `6b80914`, sync PR **#109** merged `1b9da50`.
> **Which makes M10 complete in scope, so `docs/ROADMAP.md`'s M10 has no slice left open and the
> cursor moves to M11** — which owns the side panel, the surface `page-composition` has been
> declaring absent by requirement rather than by omission.
> **It was the first change in this repository to remove a permission-carrying requirement on
> measurement, and the removal is recorded rather than implied**: `extension-client`'s
> *"The background service worker carries no polling until its lifetime is measured"* is **REMOVED
> and re-ADDED**, because two of its three clauses still bind once the measurement that gated it
> exists — see `docs/PROVIDERS.md` §4.1.1 for the gate, §4.5 for the notification measurement
> that rewrote a clause before any implementation was written, and **§4.1.2 for what one firing
> costs**, which the first version of the delta stated as *one listing* and a browser case measured
> as **one listing plus one body read per message, re-read on every wake**. M10 slice 1
> (`verification-actions`) is **APPLIED, VERIFIED, SYNCED and ARCHIVED**
> at `openspec/changes/archive/2026-10-10-verification-actions/`** — proposal PR **#96** merged
> `421d56f`, apply PR **#97** merged `bdd13b6`, sync PR **#98** merged `550741f`, archive PR
> **#99** — and **M10 slice 2 (`in-page-fill`) is APPLIED, VERIFIED, SYNCED and ARCHIVED**
> at `openspec/changes/archive/2026-10-10-in-page-fill/`: proposal PR **#100** merged `11c28fa`,
> apply PR **#101** merged `99bc35c`, sync PR **#102**.
> (An archive's own merge SHA is not written here because a commit cannot contain its own merge
> commit; `git log --merges --oneline -1 main` is the record.)
> M9's three slices are
> all applied, verified, synced and archived, and M7's four
> slices are archived and M8
> (`extension-foundation`) is applied, verified, synced, and archived at
> `openspec/changes/archive/2026-10-07-extension-foundation/` - proposal **#75**, apply **#76**,
> sync **#77**. **M7 slice 4 (`extension-preview`) is applied, verified, synced and ARCHIVED** at
> `openspec/changes/archive/2026-10-07-extension-preview/` - proposal **#79** (`5062afa`), apply
> **#80** (`586d58a`), sync **#81** (`46ae462`), archive **#82**. **`in-page-address` (M9 slice 1)
> is applied, verified, synced and ARCHIVED** at
> `openspec/changes/archive/2026-10-08-in-page-address/` - proposal **#84**, apply **#85**, sync
> **#86**, archive **#87**. **`in-page-mailbox` (M9 slice 2) is APPLIED, VERIFIED, SYNCED and
> ARCHIVED** at `openspec/changes/archive/2026-10-08-in-page-mailbox/` - proposal **#88** merged
> (`c59bf79`), apply **#89**, sync **#90**, archive **#91**. **`site-associations` (M9 slice 3) is
> APPLIED, VERIFIED, SYNCED and ARCHIVED** at
> `openspec/changes/archive/2026-10-09-site-associations/` - proposal **#92** merged (`7755131`),
> apply **#93** merged (`1ff7c24`), sync **#94** merged (`18bbe00`), archive **#95** merged
> (`a886447`).
> **The promoted counts move at the sync stage and not before, and the distinction is recorded
> here because "applied and verified" and "synced" are not the same claim.**
>
> **`incoming-mail-notification`'s sync promoted eight blocks and the promoted counts are now
> **163 requirements and 504 scenarios** across the same 14 capabilities**, up from **157 and 478**:
> `extension-client` **6 → 10 requirements and 24 → 40 scenarios**, `mailbox-session` **23 → 24** and
> **61 → 65**, `spectre-storage` **15 → 16** and **51 → 57**. **Eight blocks promoted and six
> requirements added is the arithmetic working, not a discrepancy** — a `REMOVED` block subtracts and
> two `MODIFIED` blocks each *replace* rather than add, so `+5 +1 +1 − 1 = +6`. **That is the third
> milestone to produce this shape**, which is why the rule is stated here rather than left as a
> surprise: *a count of promoted blocks is not a count of added requirements*, and a reader expecting
> eight would be right about the blocks and wrong about the total. See the change's `design.md` D17.
>
> **`verification-actions`' sync ran and its archive ran, and before this one
> `openspec validate --specs --strict` stood at
> **14 passed, 0 failed, 157 requirements and 478 scenarios** across 14 capabilities** — measured
> by counting `### Requirement:` and `#### Scenario:` across `openspec/specs/` after the
> promotion, not transcribed, and **re-counted after the archive** because archiving is a move and
> a move is the operation most likely to drop a file. `website-client` went **21 → 23 requirements
> and 69 → 75
> scenarios**, and the requirement figure is exactly the **21 − 1 + 3 = 23** this file predicted
> before the promotion ran. **It is 23 and not 24 because a `REMOVED` block and a `MODIFIED` one
> each replace rather than add** — the third milestone to produce that arithmetic, which is why
> it is now stated as a rule rather than left as a surprise. Four blocks were promoted: the
> `REMOVED` requirement is **absent** from the promoted spec, and the `MODIFIED` and the three
> `ADDED` blocks are each **byte-identical** to the delta they came from — **and byte-identical
> again to the archived delta after the move**, with all **five** archived files SHA-256 identical
> to digests taken before the archive command ran and `.openspec.yaml` kept, which is where
> slice 1's archive lost it. **The scenario figure
> was not predicted** — it is what the sync measured, and it is recorded as a measurement rather
> than as a number worked out in advance.
>
> **The promotion was rehearsed in full on a throwaway copy of `openspec/` before it touched the
> real tree**, and that is how the promoter's own defect was caught rather than shipped. **It
> logged a deletion of the removed requirement and never performed it** — the span was computed,
> the three additions were inserted in its place, the file *grew*, and the log line still read
> `deleted lines 498..599`. **The instrument was not wrong in its arithmetic; it was wrong about
> what it had done, and its own output said otherwise.** Only the second, independently written
> block reader reported it, by counting 24 requirements where the arithmetic said 23. Four further
> defects were found the same way, including one in the **verifier**, which demanded the
> `REMOVED` block be present and byte-identical and would therefore have passed a spec still
> carrying a retired requirement. **A tool that also checks its own work cannot report its own
> defect**, so the promoter and the verifier share no code and no reader — the independence is
> structural rather than a promise.
>
> **M10 slice 1's delta is four blocks in one capability: `website-client` loses
> *"This slice shows what it found and does not act on it"* outright, has *"The page's limits are
> stated in its footer"* **modified**, and gains three requirements — *"A detection is acted on
> only when the user asks"*, *"A detected one-time code can be put on the clipboard"* and
> *"A detected verification link is opened only by the user"*. **The
> requirement is REMOVED rather than amended, and that is `design.md` D1:** an amended heading
> would have contradicted its own body, because the requirement's entire content was a
> prohibition of the two actions this slice adds.
>
> **The change is applied and verified on `feat/verification-actions`** — proposal PR **#96**
> merged `421d56f`, artifacts commit `e196b8d`. Nine deliberate violations were all caught by
> the assertion each was aimed at; `pnpm verify` exited 0 three times with no browser
> installed; `pnpm test:browser` ran thirty consecutive times in three blocks of ten, all green
> at **40 website and 56 extension cases**; and `pnpm test` is **895 tests across 52 files**.
> **Tasks 7.1 and 7.2 are deliberately unticked** — a human looking at the page, and a real
> clipboard in a real browser — and the reasons are the recorded ones: an agent opening a page is
> not the judgement the task asks for, and one substrate corroborated is not a general licence.
>
> **M10 slice 2 (`in-page-fill`) is APPLIED and VERIFIED on `feat/in-page-fill`** — proposal PR
> **#100** merged `11c28fa`. **Twenty-four deliberate violations across both tiers: 21 caught by
> the assertion each was aimed at, 3 recorded as evidence rather than counted, with `wrongcatch`,
> `green`, `noop`, `nocompile` and `harness-error` all zero**, restoration SHA-256 verified per
> mutated file, `dist/` rebuilt from the restored source, and the instrument living outside the
> repository. `pnpm verify` exited 0 with `PLAYWRIGHT_BROWSERS_PATH` pointed at an empty
> directory, and `pnpm test` is **1009 tests across 54 files**: `apps/extension` 151 → **262**,
> `packages/mailbox` 155 → **158**, and `apps/web` **125**, `packages/providers` **92**,
> `packages/ui` **38** and the boundary count **53** all unmoved.
>
> **Five findings in this slice are worth more than the feature, and the first three were found
> by instruments rather than by reading the requirements.** The fourth was found by reading one file
> against another, which is a different kind of instrument and a weaker one, and the fifth is a
> defect in the measuring instrument rather than in the code.
>
> **The requirement was right and the code was wrong, in the direction that is hardest to see:**
> `closeMessage()` called `reset()`, which cleared the reported state *and* dropped every reading —
> so closing a message and re-opening it cost a provider request. **The unit suite was green
> throughout**, because the case asserting `reset` sheds a reading passed and the case asserting
> close clears the state also passed; **the two methods were indistinguishable through everything
> either test could observe, and the only observable difference is a request this repository
> never made.** `OpenedMessages.close()` is now split out from `reset()`, and the browser tier
> found it by **counting requests across a close and a re-open**.
>
> **A product defect was found by the new cases, and it was in the code the change had just
> written**: the asking control removed itself from the page without telling the caller, so the
> controller's reference outlived it and a second fill request could be swallowed. The fix is
> `onDismissed`, called after `remove`, and `content-script-fill.test.ts` holds it — *reports no
> control on the page once one has been answered*.
>
> **And the falsification harness was wrong twice before producing that table, in shapes this
> file has recorded before.** Its vitest invocation omitted `--reporter=json`, so the report was
> never written and eighteen arms were filed as `harness-error` **while the same runs' own output
> was full of failing assertions naming the right cases**; and one browser arm pointed `-g` at a
> *different* case from the one it named as its catcher, so it read green and said nothing. **The
> second was repaired by hand first** — mutation applied, both builds run, the asking case failing
> — **and only then in the harness.** Three arms are recorded as evidence and not counted: **one
> was a broken mutant** (a logically identical rewrite, so green was correct) and **two were the
> prototype-setter measurement**, whose green is the *designed* result because `design.md` D6 holds
> that mechanism in a decision rather than in a requirement.
>
> **The boundary suite earned its place by failing on the shipped tree**: the new message list
> rendered `message__from` and `message__subject`, and the rule requiring every class hook a client
> renders to be selected by a stylesheet reported both — **and no test in the repository would
> ever have said so.**
>
> **And the tree changed after that pass, so the table above described a file that was no longer
> there.** Reading `fill.ts` against the repository's own idiom for a compiler-forced branch —
> `provider-config.ts`'s `primaryProviderName`, which *handles* the unreachable case instead of
> falling through — found that the single-candidate arm returned `{ kind: "filled" }` from
> **outside** the `!== undefined` guard: a path that writes nothing and reports that it wrote
> something, and `filled` is the one answer in the union that claims anything happened. **No
> mutation could have found it** — the branch is unreachable, and a mutation of unreachable code
> proves nothing. The five arms whose mutated file is `fill.ts` were re-run against the repaired
> tree and all five were caught by the assertion each was aimed at. See `design.md` D12.
>
> **And one run of the thirty repeated browser runs measured nothing at all, and the instrument said
> so rather than counting it.** The block runner prints `HARNESS-ERROR` instead of `passed` when a
> run's output carries no tier summary, because `pnpm test:browser` is `build && build:fixture &&
> web tier && extension tier` and such a run never reached Playwright. **Two explanations were tried
> and both were false**, so the third was a reproduction: two runs started at the same instant, and
> the loser printed `Process from config.webServer was not able to start` with zero tier summaries,
> because the website tier's `vite preview` runs with `--strictPort`. **The two streams existed
> because stopping a block stopped the block script and not its wrapper** — a discarded block series
> kept running against a tree that was being edited underneath it, and **its three red runs were
> thrown away rather than reconciled**. A measurement taken while the tree is moving is not a weak
> measurement; it is not a measurement. See `design.md` D13.
>
> **`site-associations`' sync promoted eight blocks - two `MODIFIED` and three `ADDED` in `spectre-storage`,
> one `MODIFIED` and two `ADDED` in `in-page-integration` - and the counts moved by five requirements
> and twenty-four scenarios: `spectre-storage` 12 → 15 and 36 → 51, `in-page-integration` 10 → 12 and
> 32 → 41.** That is **146 → 151 requirements and 422 → 446 scenarios**, counted by heading across
> `openspec/specs/` and not transcribed, and it is less than eight new requirements because three of
> the eight blocks **replaced** a requirement rather than adding one. **The promotion was rehearsed in
> full on a throwaway copy of `openspec/` before it touched the real tree**, which is how the sync
> tool's own defect was caught rather than shipped - see below.
> **Slice 2's sync promoted the delta, so the promoted specs then held what it asked for:** `openspec validate --specs --strict` is **14 passed, 0 failed**, across
> **14 capabilities holding 146 requirements and 422 scenarios** - measured by counting
> `### Requirement:` and `#### Scenario:` across `openspec/specs/`, not transcribed. That is
> **143 → 146 requirements and 408 → 422 scenarios**, all of it in `in-page-integration`, which went
> **7 → 10** and **18 → 32**: two `MODIFIED` blocks replaced rather than added to, so the requirement
> count rose by three and not five. **Each promoted block was verified byte-identical to the delta it
> came from, by copying the blocks programmatically rather than retyping them** - so identity is
> structural rather than a comparison performed afterwards - and the comparison **found a defect in
> the comparison itself** on its first run, which is the reason it is named: the verifier's block
> reader ended a block at the next `### Requirement:` and not at the next `## `, so in the delta file
> it swallowed the `## ADDED Requirements` heading into the block above it and reported one block as
> differing when the promoted copy was right. **A verifier that reports a difference is doing
> something; a verifier that reports a difference for the wrong reason is worse than no verifier**,
> and the fix was to end blocks at both headings. **And the archive moved six files, all SHA-256
> identical to digests taken before the command ran, with all five promoted blocks identical again
> after the move** - because archiving is a move and a move is the operation most likely to quietly
> drop a file. **This change's archive is the first one that kept `.openspec.yaml`**, where slice
> 1's did not and `docs/ROADMAP.md` records that defect.
>
> **And the fix named above did not work, which is the reason it is worth reading twice.** "End blocks
> at both headings" was implemented as **"only open a block inside a section"**, on the reasoning that
> this closes the previous block at the next section for free. **It does not**: refusing to *open* a
> block outside a section says nothing about *closing* a block that is already open, because the open
> block simply runs on to the next `### Requirement:` - which now sits inside the new section - and
> absorbs the heading whole. **Opening is not closing, and the same mistake was made twice in this
> repository.** Measured on 2026-10-09 while preparing `site-associations`' sync: promoting on a
> throwaway copy produced a promoted `spectre-storage/spec.md` of **676 lines** with a literal
> `## ADDED Requirements` at **line 518** and `in-page-integration/spec.md` with one at **line 165** -
> **delta-only markers inside promoted specs, sitting between two requirements**, in files that have
> `## Purpose` and `## Requirements` and no sections to add to. After the fix, **8 blocks checked, 8
> byte-identical**, and no `## (MODIFIED|ADDED|REMOVED) Requirements` anywhere under
> `openspec/specs/`.
>
> **What caught it was the second script and only the second script**, and that is the transferable
> part: the promoter and the verifier were written with deliberately different readers precisely so
> one could not inherit the other's blind spot. The independence is structural, not a promise -
> neither file imports the other and all four reader functions are separately defined. **A tool that
> also checks its own work cannot report its own defect**, so a sync whose copy step and comparison
> step share a reader has one reader and one opinion, and the comparison is decoration.
>
> **Read the milestone sections below as history rather than as current state.** They are kept
> in the order the milestones happened and each records the measured counts as they stood at
> its own stage; the counts in **Setup & commands** are the current ones.



## Project overview



<!--

Describe the project explicitly. Do not make the agent guess the product,

architecture, purpose, or current state from repository files alone.



For brownfield, migration, preservation, reconstruction, or replacement

projects, describe what the existing implementation represents and what must

remain preserved during development.

-->



**SpectreMail** is a temporary-email product: a disposable address you can read
without leaving the page or the signup flow you were on, delivered as a website and a
browser extension over one shared provider abstraction.

This is a **greenfield** project, so there is no legacy implementation, no reference
oracle, and no migration sequence. What exists instead is a **measured** foundation:
the M0 spike probed `api.mail.tm` and `api.guerrillamail.com` live and recorded what
they actually do, and every architectural rule below is a consequence of a recorded
observation rather than of an assumption about how such an API ought to behave.

**M0-M6 are complete in scope, and M7 slice 1 is complete through its whole OpenSpec
lifecycle — proposal, apply, verification pass with repairs, sync, and archive. No user has
ever seen this product — but a real browser has.**
The website creates an address, lists what arrives in it, opens a message, and - since
M6 slice 2 - **keeps that address in the browser and offers it back on a reload**.
`browser-verification` has since run that page in **real Chromium against real IndexedDB**,
and **the first thing it found was that a requirement this file had been stating as
delivered was false there**: measured `records=1 claimsStored=0 offersRemoval=0` — the page
wrote the record and never concluded it had, so the removal control `website-client`
requires **was never offered at all**. 152 unit tests had passed against that page.
The cause was a per-invocation unmount guard in `useMailboxSession.ts` that the save
effect's **own cleanup** cleared when the inbox published a new `state` mid-write; it is
now a `mounted` ref, cleared only on a real unmount. **This sentence replaces the one that
said "no live browser run of it has ever been made"**, which was true until this change
and is now false.

**What is now browser-verified, narrowly.** The built page in **Chromium only**, with
provider traffic served from recorded responses: boot reads real IndexedDB through
`createBrowserStorage()`, a created mailbox is written and read back through the
platform's own API, adoption is offered only after the provider confirms it, and removal
leaves `indexedDB.databases()` empty — including a store this build does not recognise.
**37** browser test cases in **4** spec files as of M7 slice 4 - **34** as of slice 3 - **21** as of M7 slice 2 - **12** as of M7 slice 1 -
`pnpm test:browser`, its own CI job. **The motion spec found a product defect on its first run**
and then found a defect in *itself* on the change's falsification pass; both are recorded below
and in the change's `design.md` D17 and D18.

**What is still unverified, and the list is the point.** **`use it externally` remains
unverified** — a recorded provider is not a provider. **The live polling cadence remains
unobserved**: nothing here has watched a real provider respond to being polled every five
seconds. **The browser tier's first CI run *with this change's specs* failed**, on a defect
in its own traversal, in a spec `pnpm verify` had already passed — and finding that out
required checking, because the claim this replaces was wrong in **both** directions.

**Corrected by measurement, not by reading.** `gh run list` shows the `browser` job
executing from run `37374154930` on 2026-10-05 and **passing** in `37374154930`,
`37376921511`, `37377218976` and `37426170806` — the last on `main`, hours before this
branch. So the sentence this replaces, *"the browser tier has never run in CI; the job is
committed unexecuted"*, was **already false before this change began**. A first correction
was written here claiming the job *"ran in CI for the first time during this change"* —
**that is also false**, and it was retracted against the run list rather than kept because
it was the newer claim. **A correction is not evidence either.**
**The blocked-`deleteDatabase` semantics remain a `fake-indexeddb` measurement** — one
behaviour was checked against both substrates and they **agreed**, which is a result about
that behaviour and not a general licence. `fake-indexeddb` `6.2.5` **is not a browser**,
and `packages/storage`'s **44 tests** are unchanged and still run against it.

The current state, in dependency order:

- A provider capability layer (`packages/providers`) behind one `MailProvider`
  contract, with two measured adapters and a conformance suite driven entirely by
  recorded responses, so **no test contacts a live provider**.
- A normalized domain model (`packages/core`) that both adapters and every client
  agree on, holding **no** provider wire format.
- A pure message-parsing package (`packages/mail-parser`) that turns `Message.text`
  into readable text plus ranked one-time-code and verification-link detections, with
  **no network, no clock, and no AI**.
- A mailbox lifecycle and polling layer (`packages/mailbox`) that both clients
  consume, and that **adopts a stored mailbox** since M6 slice 2.
- A persistence layer (`packages/storage`) holding a real `SpectreStorage` contract,
  an IndexedDB adapter, a browser entry point and a `chrome.storage` adapter — **which the
  website uses for its address and the extension uses for its own**, and **the extension uses
  from two different contexts**, which is the claim M9 slice 1 added a boundary rule for.
  **Since M9 slice 3 it holds two more contracts beside the first** —
  `SpectreMailboxes` for a **newest-first collection of mailboxes** and
  `SpectreSiteAssociations` for a **`hostname -> mailbox id` map** — **with `chrome.storage`
  adapters only and no IndexedDB adapter for either**, which is why `apps/web` gained no member:
  a contract the website cannot use is not one the website should be made to hold.
- A website client (`apps/web`) that renders all of it, with **persistence** and, since
  M7 slice 1, **the first styling in the product's history**.
- **An in-page client (`apps/extension/src/content-script/`), new at M9 slice 1**: it watches
  for an email field taking focus, offers a control inside a **shadow root**, and inserts the
  address **this device already holds**. **It reads `chrome.storage.local` directly** rather
  than asking the service worker — measured, not preferred: a content script injected with no
  `host_permissions` reaches the area on the `storage` permission alone, readable and
  writable, so the round trip this slice was designed to avoid is not needed and `activeTab`
  stays rejected. **It is a control inside somebody else's page, so two things follow that
  are worth stating rather than discovering.** Its styles live in the shadow root because the
  page's stylesheet can neither reach them nor be reached by them; and it acts on **nothing but
  the address the device holds or the one it can have made**: **since M9 slice 2 the control also
  offers creation, and the request is delegated to the service worker** — measured, not preferred:
  a content script's `fetch` obeys the **page's** CORS policy while the extension's
  `host_permissions` do not reach it (`docs/PROVIDERS.md` §4.4, measured 2026-10-08), so the
  provider is contacted from **exactly one context**. **Since M9 slice 3 the address it offers
  depends on the page's own host**: after a real insertion it writes
  `location.hostname -> mailbox id` into `chrome.storage.local`, and a later visit to that host
  is offered the mailbox it was last used with while any other host is offered the newest one
  this device holds. **The key is the exact `hostname` with no registrable-domain folding**, so
  `a.example.com` and `b.example.com` stay apart, and it is written **only** after an insertion
  lands — never because a control was offered. **This slice needed no delegation to the service
  worker, and that is measured rather than assumed**: `chrome.storage.onChanged` reaches a
  content script's isolated world when the worker writes the area, while the DOM `storage` event
  does not, so `protocol.ts` gained **no** message type and `service-worker.test.ts` is still 5.
  **The three limits are stated rather than left for M10 to discover**: no menu inside a
  stranger's page, so a host with an association cannot have a *different existing* mailbox
  chosen for it; a **stale** association is ignored and **left in place**, replaced only by an
  insertion with a different mailbox; and a document with **no host** reads and writes no
  association at all.
  **Since M10 slice 2 this content script has a second job, and it is the one the product exists
  for**: on a request carrying a code, it **writes that code into the page's own one-time-code
  field**. It reaches the field through a recogniser that answers from named signals only —
  `autocomplete="one-time-code"`, or a `name`/`id` that identifies a code, verification or
  one-time-password field, or a numeric `inputmode` **together with** such a name — so a quantity
  or a postcode or a discount box is not a target. **The write happens only because a person
  pressed something**: the control is in the **popup**, so the chain is *popup →
  `chrome.tabs.sendMessage` → content script*, and **the service worker is not in it at all** —
  `chrome.tabs.query({active: true, currentWindow: true})` needs no `tabs` permission (measured),
  and a `notActedOn` answer is this extension's own message coming back. **The decision table is
  the claim**, and each arm is one the page can earn: not the top frame → `notTopFrame`; a field
  that already holds text → `fieldHoldsText` and nothing inserted, because that is the field the
  browser autofilled; **exactly one empty candidate → filled, and several → the fields are put to
  the person**, each named by the page's own label, one of them marked preferred when the page
  declared it. **Preferring is not a licence to fill**, so the declaration only orders the list.
  **Nothing is submitted and no control in the form is pressed**, which is the whole difference
  between filling a field and completing a form on somebody's behalf.
  **And since M10 slice 4 the extension announces mail that arrives while nothing is open**, which
  is the capability the whole product exists for and the first thing it does that the website does
  not. It is an **alarm in the service worker**, not a timer in a page: the wake lists the head of
  the mailboxes this device would hand a visitor, compares the ids against a stored seen-record,
  and raises **one notification per new message, naming the sender and the subject and nothing
  else**. **A one-time code is not filtered out of those two lines - `MessageSummary` carries no
  body, so a code was never in the value**, and the wake's own session exposes only
  `restoreSummaries` and `destroy`, which is what makes *"reads no body"* a property of its type
  rather than a promise. **The record is only advanced once the platform has answered with an id**,
  because a wake that remembered a message it could not announce would never announce it at all.
  **And nothing about a notification being *seen* has been measured** - see the limit below.
  **Still no polling in-page, no copy control and no side panel** — and the *copy* control in the
  popup is deliberately still absent: this slice fills, it does not put anything on the clipboard,
  and a capability that offers a control a person cannot use from the page they are looking at is
  the fake-UI defect `page-composition` already forbids.
- A design-token layer (`packages/ui`) that both clients will consume, holding colour for
  **two declared schemes**, type, spacing, radius, two **measures**, and motion, and **no**
  layout and no component styles. **"No layout" is qualified, and the qualification was
  added by the verification pass because the sentence was false as it stood**: `METRICS`
  holds `measure-page` and `measure-prose`, which are line-length decisions and therefore
  layout decisions. What the layer does not hold is any position, grid, or breakpoint — the
  page's single `@media` query and its one grid are written in `apps/web/src/styles.css`,
  not named here. **And the correction is not a loosening**: a token layer that grew a
  `--grid-columns` would be the thing that ends it, and the honest form of "no layout" has
  to be able to survive one group of measure tokens existing.

The target state is two clients (website, extension) over that shared core. **M7 slice 1
(`spectral-swiss-foundation`) is applied, verified, synced, and archived** at
`openspec/changes/archive/2026-10-06-spectral-swiss-foundation/`, merged as proposal **#62**,
apply **#63**, verification-pass repair **#64**, sync **#65**. Its two claims are verified
by two different instruments, deliberately: **contrast** is pure WCAG arithmetic over two
hex values in `packages/ui/src/pairs.test.ts`, and **focus** is a **resolved** outline read
in real Chromium on the built page, compared against the same control unfocused. **No test reads a
rendered pixel's colour**, so how the product *looks* is still a human judgement and no
document in this repository claims otherwise.

**M7 slice 2 (`motion-and-reduced-motion`) is applied, verified, synced, and archived** at
`openspec/changes/archive/2026-10-07-motion-and-reduced-motion/`, merged as proposal **#67**,
apply **#68**, sync **#69**. **Its sync added nothing**, which is the state the amendment rule
exists to produce: every amendment was written into the change during apply, so the archived
delta and the promoted spec are the same requirement blocks — verified **verbatim, as whole
blocks and not by title**, with each archived copy re-checked after the archive rather than
trusted, because archiving is a move. `visual-system` went **5 → 8** requirements and
**14 → 24** scenarios; `mailbox-session` went **22 → 23** and **57 → 61**. `openspec list`
reports **No active changes**. It is also where the
sentence above
stopped being true — **"Motion is declared and used by nothing" was correct through slice 1 and
is deleted rather than reworded.** Three entrances now animate, on three hooks that already
existed (`.address__value`, `.inbox-row`, `.code`), each a single `@keyframes materialise`
whose **final frame is what the element already computes to** — which is what makes
`prefers-reduced-motion: reduce` a *removal* rather than a substitute timing, and why no fill
mode was needed. The block naming all three selectors sits **below** the entrances, and that
order is load-bearing: equal specificity means source order decides.

**M7 slice 3 (`website-sections`) is applied, verified, synced, and archived** at
`openspec/changes/archive/2026-10-07-website-sections/`, merged as proposal **#71**, Apply
**#72**, sync **#73**, archive **#74**. Its sync **added nothing beyond the delta**, the same
state slice 2 reached: every amendment was written **into the change** during apply, so the
delta and the promoted spec are the same requirement blocks — verified **verbatim, as whole
blocks and not by title**, **and re-verified against the archived copies after the archive**
rather than trusted, because archiving is a move: 7 blocks identical both times, and all 7
archived files byte-identical to their pre-archive originals by SHA-256. **`page-composition`
is a new capability** at **5 requirements / 14 scenarios** — the first to constrain what the
page *is made of* rather than what it does; `visual-system` went **8 → 9** and **24 → 28**, and
`website-client` **20 → 21** and **66 → 69**. `openspec list` reports **No active changes** and
`openspec validate --specs --strict` is **12 passed, 0 failed**.

**M7 slice 4 is applied, verified, synced and archived, so M7's exit criteria are met in scope and
M7 is closed**, and this file
does not say otherwise. It was taken rather than carried forward because M8 removed its only block:
an unbuilt `apps/extension` would have made the section fake UI, and with a manifest, a worker and a
popup it is simply work. **The section ships a depiction that renders no interactive element at
all** - not a `<button>`, not a `<a>`, not a `role`, and not a disabled version of one - because a
`Copy address` control inside a picture of a popup would be a control on the page that does nothing
when pressed, which is the same defect `extension-client` removed from the popup itself. **The two
whole-page sweeps `sections.spec.ts` used to enforce its absence were rescoped per region** rather
than deleted, each with a negative control planting the forbidden word into the running page, and a
new case reads Chromium's accessibility tree **at the region's own DOM object** over CDP to require
that nothing inside it is operable. **`packages/ui` is untouched at 38 tests**, which is the
measurement that matters: a rise would have meant the preview had introduced visual surface no
capability describes. **Its sync promoted four blocks and moved the counts by one requirement and
nine scenarios** — `page-composition` **5 → 6** and **14 → 20**, `extension-client` **6 → 6** and
**17 → 20** — each verified byte-identical against its delta, **and re-verified against the
archived copies after the move**, because archiving is a move and a move is the operation most
likely to quietly drop a file. **All six archived files are SHA-256 identical to their pre-archive
originals.**

**And the defect slice 3's own work produced is worth more than the sections.** The first version
put the footer **inside `<main>`**, and `App.test.tsx` **passed** — Testing Library maps `footer`
to `contentinfo` unconditionally. Chromium, asked over CDP's `Accessibility.getFullAXTree`,
reported **`sectionfooter` with zero `contentinfo` landmarks**: zero, while jsdom said one. That
is the **twenty-ninth** instance in this repository of a substitute platform hiding a defect the
real platform names, and the first one a change made *after* `website-client` recorded the
lesson. The footer is a sibling of `<main>` now, and `sections.spec.ts` reads the tree through
CDP **and plants the nesting into the running page as its own negative control** — without which
a reader answering `contentinfo` for any page at all would satisfy every landmark assertion in
the file.

**It is also the slice whose own browser spec found a product defect on its first run**, and
the finding is worth more than the feature. `InboxState`'s `checking` variant carried no
listing, so it was the one variant that could leave a client with nothing to show for the
length of a request, and `Inbox.tsx` rendered it as its own branch — **every poll unmounted
the inbox list and rebuilt it**. Measured in Chromium on the built page, with a
`MutationObserver`:

```text
5153ms DOM -[UL.inbox-rows]
5153ms DOM +[P.]
5156ms DOM -[P.]
5156ms DOM +[UL.inbox-rows]
5187ms START materialise on inbox-row
```

So the row re-materialised **every five seconds, for as long as the tab stayed open** — and
focus inside the list was destroyed, hover and text selection were lost, and the flash was
already visible to a user who had asked for no motion at all. `checkFailed` already kept the
last known listing and `state.ts` gives the reason — *"a failed check is a condition of the
inbox, not the loss of it"* — so `checking` now keeps it too, through one helper shared with
`refusalOf`. **This widened the change to a second capability**, and that was a real fork put
to the user rather than decided silently: `Inbox.tsx` disclaims judging what is true, so the
alternative was a client-side cache duplicating what the session already owns.

**Nothing about how the motion looks is verified, and the list is the point.** The browser
spec reads a **computed style** and an **event log**: it asserts that each entrance's
`animation-name`, `animation-duration` and `animation-timing-function` resolve to declared
tokens; that a `MutationObserver`-free element-identity marker survives a second identical
listing; and that `prefers-reduced-motion` changes what an element resolves to **without a
reload**. **No test reads a rendered pixel**, so whether the blur and the rise look right is
still a human judgement, and a human opening the page is the only instrument for it.

**M6, Website Hardening, is complete in scope**: its three slices are archived, and its
fourth candidate was **audited rather than built** — three of its four items were already
delivered and specified, and its two genuinely undelivered accessibility items (`visible
focus states`, `reduced-motion handling`) are CSS that M7's own Accent and Motion blocks
already place inside M7, so no fourth change was opened. **One of those two has now
landed**, at M7 slice 1: every interactive control draws a visible focus indicator, and it
is asserted rather than claimed. `reduced-motion handling` has **not**, and M7 slice 2 is
where it is owed. `docs/ROADMAP.md`'s slice table
records the audit with a file or a promoted requirement named for every claim. **The
earlier sentence in this file — "the roadmap's next milestone is M6, Website Hardening —
storage behind a shared `SpectreStorage` contract, the privacy controls, and the
error-state work" — was deleted rather than reworded**, because the error-state work it
named was already delivered by M3 and M5 and never owed by M6. **That audit also leaned on
a promoted requirement header which no longer exists** — *"This milestone builds structure,
not visual design"* — and M7's sync **renamed and amended it**, removing its
"SHALL NOT have introduced a design token or theme system" clause, which became false the
day slice 1 landed. The audit's conclusion is unaffected and `docs/ROADMAP.md` now says so
explicitly rather than quoting a heading that has been replaced.
**M6's first live browser run was delivered by `browser-verification`**, which closed the
real IndexedDB path and found the defect recorded above; it got its own change because at
the time there was no browser-automation suite in this repository. **One thing it did not
close: `use it externally`** and the unobserved polling cadence, and neither does anything
in M7. **M5 is complete in scope**: all four of its slices are archived, and the three
acceptance lines it could not deliver itself (`copy the OTP`, `return to a recent mailbox`,
`clear local SpectreMail data`) are M10's and M6's, as `docs/ROADMAP.md`'s table now
records. Reading M5 as unfinished is what kept three blocked slices being selected; that
correction is recorded in the roadmap's Project Status block. The extension build is M8
and the verification workflow (notifications, OTP copy/fill) is M10. Those numbers come
from `docs/ROADMAP.md` and must be read from there, not recalled: an earlier draft of this
file put storage at "M5–M6", which named a milestone from the layer it felt should come
next rather than the one the roadmap schedules.



---



## Stack



<!--

List it explicitly. Don't make the agent guess or infer from package.json,

go.mod, Dockerfiles, etc. alone.



Remove fields that do not apply and add project-specific fields when required.

Pin versions when exact versions matter.

-->



- Language(s): TypeScript `5.9.3` (verified). Strict mode plus
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, inherited by every
  workspace project from the shared `tsconfig.base.json`. ESM throughout.
  JavaScript `.mjs` remains only inside the disposable `tests/provider-spike/`
  harness, which is deliberately excluded from type checking because it is
  hand-rolled and has no types.

- Framework(s): React `19.3.0` with Vite `7.3.6` for **both** clients, verified building,
  type checking, linting, and serving. The extension client is React **and** has a real
  Manifest V3 manifest, an unpacked `dist` that Chromium loads, **44** browser cases, and
  **25** unit tests for the content script alone plus **17** for its creation path - as of M9
  slice 2. It was a placeholder with
  **no framework and no manifest** until M8, and that sentence is **deleted rather than
  reworded** because it became false the moment `static/manifest.json` landed. **Its entry points
  were a popup only, and that sentence is deleted too: M9 slice 1 added a content script**, so
  there is still no side panel and no options page, and **each of those two remaining absences is
  a requirement** (M11 owns the side panel), because a declared surface that renders nothing is
  fake UI. **The content script is built by its own `vite build`**, because a content script is
  loaded by Chromium as a single classic script: an `import` in it is a runtime failure on every
  page rather than a build warning, so `dist/content-script.js` carries no module specifier and
  needs no second file — asserted against the **built** artefact, not the source.

- Runtime(s): Node.js `v26.10.0` (verified).

- Frontend / client: `apps/web` creates a mailbox, renders its address, lists that
  mailbox's messages while polling for new ones, and opens one, reached through the
  shared session layer and **one** provider — Guerrilla Mail, for the measured CORS
  reason in `apps/web/src/provider-config.ts`. **That provider is configured by one
  list, and the factory derives from it.** `WEBSITE_PROVIDER_IDS` is the single source,
  the adapter registry beside it is typed `Record` over that list so an id with no
  adapter does not compile, and a boundary rule fails the build if a client's exported
  id list is never read as a value. Until M5 slice 4 the list documented an indirection
  that did not exist, so this is a corrected claim rather than an inherited one.
  **The website offers no provider selector, and `website-client` now requires that
  absence rather than merely permitting it**: the page names the provider it reaches,
  offers no control for choosing one, and does not describe the absence as missing or
  forthcoming. A control over one reachable option cannot act. **It is styled, since M7
  slice 1, and every value it uses comes from the token layer.** `packages/ui/src/tokens.ts`
  is the single source; `packages/ui/src/tokens.css` is **generated** from it and
  `tokens-css.test.ts` asserts the committed stylesheet is byte-for-byte what its source
  renders, and **not one colour, radius, spacing step, type size, or duration is a literal
  in `apps/web/src/styles.css`** — a **measurement**, repeated by inspection on 2026-10-06,
  and since M7 slice 2 only its three motion-related categories are asserted, by the browser
  tier rather than by a boundary rule (see Setup & commands for exactly what each one does).
  **It moves, since M7 slice 2, on three hooks it already had.** `.address__value`,
  `.inbox-row` and `.code` each carry one `@keyframes materialise` whose `to` frame is
  the value the element already computed to, which is what lets
  `prefers-reduced-motion: reduce` be a **removal** — the block below the entrances sets
  `animation: none`, and no fill mode is needed anywhere. **Entry motion is what shipped,
  and only entry motion**: the roadmap's word was *"materialize/disappear"*, and an element
  React has unmounted is gone before any exit transition could run, so nothing here claims
  a disappearance. There is **no `transition` in the stylesheet at all**, deliberately, and
  the browser tier carries that as a tripwire rather than the requirement claiming it.
  The claims this
  establishes are narrow and are stated so: the page's colours are declared values with
  computed ratios, its controls are reachable with a **resolved** outline this product
  drew, and each entrance's `animation-name`, `animation-duration` and
  `animation-timing-function` resolve to a declared token. **It establishes nothing about
  how any of it looks** — no test in this repository reads a rendered pixel's colour, and
  none reads a rendered pixel's position either, so whether the blur and the rise read as
  right is a human judgement. The line above's "**no styling**" sentence was true
  through M6 and is **deleted rather than reworded**; styling is absent at slice 3's
  successor for a different reason, recorded there.
  **It keeps this device's address and can be made to forget it.** One mailbox is written
  to the browser's own storage and offered back on the next visit **after the provider
  confirms it**. M6 slice 3 added `LocalData`, a region of its own, which states what is
  kept and where and offers a **two-step confirmed removal** of the whole database - not
  of one key, so a record kind added later is removed with it. **The claim that no button
  anywhere deletes it, which this file carried through two earlier drafts, was true until
  this slice and is now false**; the sentence was **deleted rather than reworded**, and
  the comment beside it records why, because a stale claim that reads like a security
  guarantee is the most damaging kind of wrong on a page. The mailbox **stays on screen
  and stays usable** afterwards, and the page says a later visit will not offer it back -
  removal deletes this device's note of the address, not the address. A **refused**
  removal is reported as refused, in the platform's own words, and is forbidden from
  claiming either that the data is gone or that it is safe: a blocked removal stays
  **queued** and completes on its own once the holding connection closes, so both halves
  would be promises the product is about to break. The control is offered **only where it
  can act**, and the region renders **only once the boot read has finished** - before
  that the page knows nothing, and claiming nothing is kept would be a claim it cannot
  support. A stored address is **never** shown as working before
  the provider says so, and that is not caution: `docs/PROVIDERS.md` §3 records a dead
  Guerrilla Mail session answering `HTTP 200` with an empty inbox, so "nothing has
  arrived" and "this address is gone" are the same response. The page therefore
  distinguishes an address the provider confirmed from one it merely could not check, and
  says the second is unconfirmed rather than gone. The page deliberately displays **no polling interval** — the
  cadence is the product's own choice and no provider limit was measured for this
  provider, so a figure on screen would be an invention presented as a measurement;
  a provider's own verbatim limit statement *is* shown, attributed, with its scope
  disclaimed. **The sentence that said `apps/extension` "remains an empty placeholder" became
  false at M8 and is deleted rather than reworded** - it now holds a manifest, a worker, and a
  popup. **The reason the M7 `Extension preview` section was absent has since changed twice over,
  and the second change is why the section is here:** it was first blocked on an unbuilt client,
  then **unbuilt work on a client that existed**, and now it is built. **The section describes the
  popup and acts on nothing** - seven labels the popup itself renders, no interactive element of
  any kind, no provider named, and no polling interval, since the popup's count comes from a check
  somebody asked for. **The parenthetical this replaces listed "no content script, no side panel, no
  notification, no code copy or fill" as capabilities the extension has declared absent, and three of
  the five stopped being absent long before this change** - the content script landed at M9 slice 1,
  the fill at M10 slice 2 and the notification at M10 slice 4. **Only the side panel is still
  declared absent**, so the list is deleted rather than trimmed: a list of absences is a claim about
  the extension's whole surface, and half of it had gone false without anybody re-reading it. **The
  browser case that holds this is the one that matters** - every label the built preview shows is
  required to be a string the popup itself renders, which is a check that stays true however the
  extension's surface moves.
  **Opening a message displays what it found and acts on it only when the user asks.**
  `MessageView` renders the sender, subject, arrival time, readable text, the codes in
  the parser's rank order, and each link with its host visible. **Since M10 slice 1 every
  detected code carries its own `Copy <value>` control and a detected link is a real
  `<a href target="_blank" rel="noopener noreferrer">`** — and neither is reachable except
  by an explicit activation. **The sentence this replaces said there is no copy control
  for a code and no `href` on a detected URL, and that copying an OTP is M10; it was true
  through M9 and is deleted rather than reworded**, because the boundary rule that enforced
  it (`findCodeClipboardWrites`, `DETECTED_LINK_HREF_PATTERN`) is **deleted with its
  requirement** rather than exempted, and a retired rule left in place would forbid the two
  actions this product exists for. **One control per code rather than one for the top-ranked
  code**, because the parser never reports a detection as certain; `noreferrer` because the
  page's own URL carries a mailbox address; a per-code result in component-local state; and
  the page's failure vocabulary **imported from `Address`** rather than invented a second
  time. **Copying the mailbox address stays legal and a boundary rule says so.** Confidence is
  never rendered as a number, and an unreadable message says so and offers a retry
  rather than reporting that it holds no code.

- Shared domain model: `packages/core` has real content since M2. It defines the
  normalized `Mailbox`, `MessageSummary`, `Message`, `VerificationCode`,
  `VerificationLink`, and discriminated `ProviderCredentials` types, plus the
  closed set of normalized error codes. It contains **no provider wire format and no
  runtime behaviour**: no adapter, no `MailProvider` contract, no mailbox lifecycle,
  no expiry evaluation, and no HTTP. It is consumed as TypeScript source and has no
  dependencies. **Unchanged by M3**, which consumes the model rather than widening
  it — no provider field name and no field added for a value no measurement
  produced.

- Provider layer: `packages/providers` has real behaviour since M3. It declares the
  `MailProvider` contract and implements it twice — a Mail.tm adapter and a
  Guerrilla Mail adapter — plus a provider manager, an injected transport seam, and
  one shared conformance suite both adapters pass. The contract has **no
  subscription method**, because no provider serves a push transport (five SSE paths
  and two WebSocket paths were probed; none connected). **89 tests**, of which 24 are
  the shared conformance suite run once per adapter. All are driven by recorded
  provider responses, so **no test contacts a live provider**. Its one workspace
  dependency is `@spectre-mail/core`.
- Message parsing: `packages/mail-parser` has real behaviour since M4. It is a
  **pure function of `Message.text`** - safe text extraction, one-time code detection,
  and verification-link detection - with **no network, no clock, and no AI**, which is
  what makes the whole milestone verifiable without contacting a provider.
  **149 tests** across 5 files: 23 extraction, 37 codes, 30 links, 11 composition, and
  48 driving a 14-fixture corpus end to end (28 of those generated, two per fixture, and
  20 hand-written).
  The corpus is **authored, not captured**: this repository has never received
  verification mail from any service, so every fixture carries a `synthetic: true`
  field, the two named after services carry an explicit statement that no mail from
  that service was received, and every address uses a reserved `.example`/`.test`
  domain. It proves **nothing about any real service's mail**, and it deliberately
  includes misleading messages, because a corpus of only verification mail cannot
  measure a false-positive rate.
  Two properties are worth knowing before changing any number here: a reducing shape
  is a **penalty, never an exclusion** (a copyright year is still returned, ranked
  last), and **no detection is ever reported as certain** (maximum `0.85` for a code,
  `0.70` for a link, by construction rather than by clamp alone).
  It must never gain a network call; `tests/architecture/boundaries.test.ts` asserts no
  module in it reaches the global `fetch`, and `corpus.test.ts` proves zero requests by
  observation with an instrumented transport. **No client consumes it yet.**

- Client orchestration: `packages/mailbox` has real behaviour since M5 slice 1. It is
  the **fourth shared package**, and it exists because the roadmap's shared-package
  list assigns "mailbox lifecycle" to `packages/core` while `shared-domain-model`'s
  approved Purpose states that package describes "the model and its invariants only"
  and excludes lifecycle behaviour. A roadmap sentence cannot amend an approved spec,
  so a new package took the behaviour and `docs/ROADMAP.md`'s list was amended to
  match. It is **framework-free and DOM-free by compiler, not by convention**: its
  `tsconfig.json` sets `lib: ["ES2023"]` with no `"DOM"`, so `document`, `window`,
  and `location` fail to *compile*. That is the enforcement. **The compiler does
  not block everything the claim implies, and the limit is measured rather than
  assumed:** measured name by name on 2026-10-02, `navigator`, `localStorage`, and
  `sessionStorage` all compile there, because `@types/node` declares them, and
  `"types": []` does not exclude it. Node v26.10.0 additionally *defines*
  `navigator` and `sessionStorage` on `globalThis` at runtime. So "no DOM" and "no
  storage" are two separate properties, only the first of which the compiler
  enforces; a separate boundary rule forbids the second and states that it is the
  only thing doing so. The architecture scan for framework imports is likewise a
  supplementary backstop which states its own limits.
  **134 tests**, all driven by stub providers or the real Guerrilla adapter over a
  recording transport — no test contacts a provider, and no test needs a browser.
  It is consumed by the website now and by the extension at M8; placing it outside
  `apps/web` is what keeps that from becoming a rewrite.
  **M5 slice 2 gave it polling**, and the numbers in that cadence are the **product's
  own and are defended as such**: 5s while a mailbox's contents are changing, doubling
  per unchanged check, capped at 30s, declared in `cadence.ts` as exported constants
  with the reasoning attached. No provider limit was measured for the only provider a
  browser can reach — `docs/PROVIDERS.md` records Mail.tm's `30; w=60` **measured
  unauthenticated only** and Mail.tm is unreachable from a web page at all, while
  Guerrilla publishes nothing. So a limit a provider *does* declare is honoured as a
  **floor** rather than parsed into a schedule, a throttled listing **stops the loop**
  rather than retrying quietly, and the client must not call `destroy()` on unmount
  because React StrictMode would then never poll again.
  It holds **no persistence of its own** - a stored mailbox is handed to it as a value,
  which is the whole point of the boundary - and it never invents a mailbox
  lifetime. **M6 slice 2 gave it `restore`**, so adoption is
  `restore(stored: Mailbox | null)`: `null` is the first-visit path and it delegates to
  `open()` rather than running a parallel create, because two implementations of "create
  a mailbox" drift into first visits behaving differently from retries. A stored mailbox
  is reconciled by **one listing through the provider that owns it**, which is the
  request that decides the question; `MAILBOX_EXPIRED` becomes `expired`, anything else
  becomes `restoreFailed`, and success makes that listing the inbox's own first listing so
  a restored mailbox arrives already analysed. `SessionState` now has **seven** variants
  - `idle`, `creating`, `adopting`, `ready`, `expired`, `restoreFailed`, `failed` - and a
  session **starts at `idle`**. `restore` never saves; the client owns persistence
  entirely.
  **The cadence has never been exercised against a live provider**, and the
  website has **never been run in a real browser**; every assertion about either is
  about this repository's own logic. **No restored mailbox has ever been reconciled
  against a real Guerrilla Mail session**, which is the operation slice 2 added.
  **M5 slice 3 gave it ownership of the opened message**, in `opened.ts` and a
  `SessionState.opened` on both `ready` and `creating`. The design decision worth
  knowing is retention: the analysis the inbox's verdict pass already produced is
  **retained**, so clicking an already-read message costs **no** provider request.
  That is asserted over a recording transport with a positive control that does
  issue a request, so the zero is a measurement and not an inert assertion. Retention
  is pruned to the current listing — **except after a failed listing**, which taught
  it nothing and must not shed a reading. An id absent from the listing is refused
  locally with `MESSAGE_NOT_FOUND` and **no request at all**, because asking a
  provider about a message it never reported would be a request made on a guess. A
  failed read is retried on the next attempt rather than served from a cached failure,
  and it is **never** reported as `opened` with nothing found.

- Backend / server: none. Intentionally `$0` paid backend infrastructure; see
  `docs/PROVIDERS.md` for why a SpectreMail-operated proxy is not a permitted
  workaround for Mail.tm.

- Database / storage: **`packages/storage` has real behaviour since M6 slice 1, the
  website has used it since M6 slice 2, and M6 slice 3 gave it a removal.** It holds the
  `SpectreStorage` contract - `loadMailbox`, `saveMailbox`, and `clearAll` - an IndexedDB
  adapter behind it, and a `createBrowserStorage()` entry point, with **44 tests** (7 for
  the versioned stored record, 30 for the adapter, 7 for the browser entry point).
  **Two ways in, separately
  named**: `createIndexedDbStorage` takes a required `IDBFactory` and needs no global,
  while `createBrowserStorage()` reads `globalThis.indexedDB` and **throws where the
  platform provides none** - a store that quietly kept nothing would let a page report
  "nothing is saved on this device" on a device where saving is blocked. **What deletion
  there is**: `clearAll` is the **third** contract member and calls `deleteDatabase` -
  the **whole database**, deliberately, not `CURRENT_MAILBOX_KEY`. The narrow version
  would pass every test written against today's single record and would quietly stop
  clearing everything the moment a later build added a second record kind, so the adapter
  test plants a store this build does not recognise and requires it to go too. Removal is
  **idempotent**, and **a blocked removal rejects rather than waiting** - and the reason
  is *not* that it would hang, which is what an earlier draft of this file said and which
  was wrong. Measured properly, a blocked `deleteDatabase` is **queued**: it fires
  `onblocked`, a fresh `open` is blocked while it is pending, and **it completes on its
  own** once the holding connection closes. The real reason to report is that the wait
  ends when some *other* tab closes, which a page can neither cause nor predict. So
  rejecting does **not cancel** the removal, which is what forces the page's wording.
  `apps/web` has used all three since slice 3; the **extension's adapter is still
  later**. `fake-indexeddb` **is not a browser**, and it remains the substrate for all
  44 of these tests — but **one of its behaviours has now been corroborated by Chromium**
  through the browser tier: that removing "everything this device holds" means
  `deleteDatabase` and not clearing `CURRENT_MAILBOX_KEY`. That is a fact about that
  behaviour, established by deliberately breaking it and watching both tiers go red.
  The blocked-`deleteDatabase` semantics above have **no** such corroboration. Two
  properties are settled and worth knowing before anything is built on it:
  **`loadMailbox` returns `null` for "nothing stored" only** and every other failure
  rejects, because a read reported as absent would make a client believe it is a first
  visit, create a mailbox, and overwrite the user's stored identity; and a stored
  record this build cannot narrow is **neither surfaced nor deleted**. `IDBFactory` is a
  **required** option with no global default, and writes resolve on
  `transaction.oncomplete` rather than on request success. `fake-indexeddb` `6.2.5` is
  the test substrate and **is not a browser**.

- ORM / data access: none yet.

- Package manager: pnpm `12.6.0` (verified). A pnpm workspace **is** initialised,
  covering `apps/*` and `packages/*` with a single root lockfile. pnpm 12 blocks
  dependency build scripts by default; `esbuild` is allowed via `allowBuilds` in
  `pnpm-workspace.yaml`. `tests/provider-spike` is **deliberately not a workspace
  member** — see `docs/ARCHITECTURE.md`.

- Build tooling: Vite `7.3.6` with `@vitejs/plugin-react` `5.2.0` for both clients,
  verified building to `apps/web/dist` and `apps/extension/dist` and serving the website on
  `127.0.0.1:5173`. Shared packages are consumed **as TypeScript source** (each `exports`
  points at `./src/index.ts`), so there is no per-package build and no bundler at M1.
  **`pnpm build` built the website only through M7**, so it said nothing about the shared
  packages; their correctness is established by `pnpm typecheck`, which is a separate gate.
  **Since M8 `pnpm build` builds both clients** —
  `pnpm --filter @spectre-mail/web build && pnpm --filter @spectre-mail/extension build`, with
  `build:web` and `build:extension` for one at a time — **and it still emits nothing for the
  shared packages**, which is the fact to carry: a green build is not a typecheck. **The
  sentence that said "There is still no extension build step — that is M8" became false at M8
  and is deleted rather than reworded.**

- Testing: Vitest `3.2.7` at the workspace root, verified running **1439 tests across
  80 files** via `pnpm test` (**re-measured 2026-11-20 at `release-packaging`'s apply stage from a
  fresh `--reporter=json` run grouped by package**: 1439 = 500 `apps/extension` + 176
  `tests/architecture` + 149 `packages/mail-parser` + 143 `apps/web` + 172 `packages/mailbox` +
  103 `packages/storage` + 93 `packages/providers` + 54 `packages/core` + 49 `packages/ui`, across
  80 files. **The +17 are all this change's three new architecture files**, 11 in
  `packaging.test.ts`, 3 in `document-metadata.test.ts` and 3 in `release-record.test.ts`; **every
  other package is unmoved**, which is the measurement that a packaging-and-documentation change
  added no client or shared-package behaviour. **`1422 across 77` was accurate one stage
  earlier**, at `guerrilla-liveness-detection`, counted from a JSON reporter **grouped by project**
  rather than read off a summary line, and **re-measured at this stage from a fresh run rather than
  carried forward** - because the count a ledger carries is only worth what the last person to re-run
  it made it worth, and this repository has now had a standing figure in its own status block go stale
  by a whole milestone for exactly that reason. **`1421 across 77` was accurate one stage
  earlier**, and this stage moved it by exactly its own one case, in `packages/providers`:
  `guerrilla.test.ts` 27 → 28, the case requiring a live listing that names **no address at
  all** to stay live. **Every other package is unmoved, including `packages/mailbox` at
  172** — which is the measurement that matters for a change that repaired two of that
  package's test files, because **a repair that changes fixtures and prose must not move the
  count, and a movement there would have meant a case was added rather than a body
  corrected.** **`1411 across 77` was accurate one stage before that**,
  and that stage moved it by exactly its own ten cases, **every one of them in `apps/extension`**:
  `Popup.test.tsx` 25 → 29, `Panel.test.tsx` 53 → 56 and `provider-config.test.ts` 9 → 12.
  **Every other package is unmoved**, which is how a change that restyles two clients shows it
  added no test outside the client whose surfaces moved — and the three moved files are each a
  claim the change made rather than a case added to keep a count company.
  **`1403 across 76` was accurate one stage before that**,
  and this stage moved it by exactly its own eight cases: a new
  `tests/architecture/comments.test.ts` at seven, and the eighth added under it after CI ran the
  tree cold. **And the paragraph was one
  change stale when it
  was re-read here, which is the same defect one size smaller:** it read `1379 across 74`,
  which was accurate at `firefox-compatibility-spike`, and **PR #189 took it to `1398 across
  75`** by adding `tests/architecture/design-record.test.ts`'s **19** cases **without
  touching this paragraph**, which is why a stage that changes no shipped behaviour still
  owes this line a measurement. **The figure this paragraph replaced read `1308
  across 66`**, which was accurate at `branding-check` and **two changes stale by this
  one** — `provider-terms-review` added **11** and this change added **7** without either
  touching this paragraph — and before that it read `1290 across 64` and `1228 across 62`.
  **The record is now six deep in the same defect**, which is the argument for
  re-measuring at every stage rather than every few:
  54 in `packages/core`, 93 in `packages/providers`, **149 in `packages/mail-parser`**,
  **172 in `packages/mailbox`**, **143 in `apps/web`**,
  **103 in `packages/storage`** (7 stored record, 11 mailbox collection, 31 IndexedDB adapter,
  16 IndexedDB mailbox collection, 11 site associations, 7 browser entry point,
  12 `chrome.storage` adapter, **8 seen-message record** — and **the parenthetical did not add
  up to its own total until this correction**, because it was written before the second
  IndexedDB adapter existed and never re-summed: 7 + 11 + 31 + 16 + 11 + 7 + 12 + 8 = 103,
  while the version before it summed to **86**. **A breakdown that does not add up to the
  total beside it is a breakdown nobody read**),
  **49 in `packages/ui`** (**38** until `branding-check` added **4** and this change added
  **7** — the shared diagnostic's own cases — so the package's count is no longer the flat
  **38** this file has carried through nine milestones, and **a figure that stops moving is
  a figure nobody re-ran**),
  **176 in `tests/architecture`** (56 boundaries, 22 privacy-disclosure, **19**
  design-record, 18 security-audit, **14 branding-audit**, 11 provider-terms, **11 packaging**,
  **8 comments**, **7** beta-diagnostics, **4** accent-inventory, **3** document-metadata,
  **3** release-record —
  **the 159 this line carried was one stage stale**, and the movement is this change's three new
  architecture files: 56 + 22 + 19 + 18 + 14 + 11 + 11 + 8 + 7 + 4 + 3 + 3 = **176**. **None of the new
  cases was added to `boundaries.test.ts`**, which stays at **56** — a packaging change adds an
  instrument where none existed rather than a rule where one already holds, which is the measurement
  this file records in `design.md` D10.
  **500 in `apps/extension`** across **22** files (**25** in `content-script.test.ts`,
  **123** in `protocol.test.ts`, **70** in `extension-platform.test.ts`, **23** in
  `content-script-fill.test.ts`, **22** in `code-field.test.ts`, **29** in `Popup.test.tsx`,
  **56** in `Panel.test.tsx`, **17** in `panel-copy.test.ts`, **17** in
  `content-script-create.test.ts`, **9** in `content-script-associations.test.ts`, **11** in
  `create-mailbox.test.ts`, **9** in `storage.test.ts`, **12** in
  `provider-config.test.ts`, **17** in `background-check.test.ts`,
  **11** in `notification.test.ts`, **7** in `alarms.test.ts`,
  **10** in `content-script-handlers.test.ts`, **12** in `content-script-host-context.test.ts`,
  **5** in `popup-copy.test.ts`, **8** in `service-worker.test.ts`, **4** in `scheduler.test.ts`,
  **3** in `diagnostic.test.ts` — **and the breakdown is re-summed rather than adjusted in place**:
  25 + 123 + 70 + 23 + 22 + 29 + 56 + 17 + 17 + 9 + 11 + 9 + 12 + 17 + 11 + 7 + 10 + 12 + 5 + 8 + 4
  + 3 = **500**. **The three moved files are the change's three claims**: `Panel.test.tsx` +3 for
  the four fields of an opened message and the removal's order, `Popup.test.tsx` +4 for the same
  four fields plus the absent subject's fallback, and `provider-config.test.ts` +3 for
  `providerDisplayNames` / `providerDisplayName` and the identifier fallback. **`popup-copy.test.ts`
  and `panel-copy.test.ts` are unmoved**, which is the measurement that the change rewrote no copy —
  `PANEL_COPY.addressHeading` still decides the heading's text and now takes a name,
  **56 architecture boundary assertions** — **a figure that has moved three times since M1**,
  at **53**, then **54** with `architecture-suite-isolation`'s vocabulary check, then **55**
  with `firefox-compatibility-spike`'s discriminator control, and now **56** with this
  change's disabled-control paint rule, **and each move was a case that had to be
  falsifiable** — so the earlier claim on this line, that the figure had *not* moved
  since M1, **was stale and is corrected here rather than left**, and it is stated separately
  because **it is the number several changes below use as the measurement that no rule was
  added where an instrument already exists.** **And the instrument this line names is what
  keeps it honest**: `security-audit.test.ts` reads the count out of `boundaries.test.ts`'s
  own source, so a case added without this figure moving fails the suite — which is how this
  line was updated here rather than remembered.
  **This figure was stale by a milestone and is corrected here rather than left, and the reason
  matters more than the number:** it read **1093 across 58 files**, which was accurate at
  `incoming-mail-notification` and at `side-panel-runtime-facts`, and **`side-panel-surface`
  moved it to 1187/61 without this paragraph being updated** — so the figure a reader would have
  compared against was two milestones stale, and **a count nobody re-ran is a count nobody
  checked**. Every figure above was therefore taken from a `--reporter=json` run **grouped by
  project**: the current tree's totals from the runs this change made, and the **baseline** they
  are compared against from a **`git worktree` at `7a6e875`** — and in both cases by
  running the reporter, never by reading this file or a previous session's summary.
  **`AGENTS.md` is listed in `.prettierignore`, so `pnpm format:check` is not a gate over
  this paragraph at all**, which is recorded here because a green `pnpm verify` says nothing
  about the lines it is standing on. **`pnpm verify` is not absent from this file, though, and
  the distinction is worth a sentence because a commit message on this branch overstated it**:
  `tests/architecture/provider-terms.test.ts` reads `AGENTS.md` — its `DECISION_DOCUMENTS` list
  names this file, and that file's own reader must find at least one sentence here for its
  non-vacuity check, so a document carrying none fails rather than passes — which means **a
  green gate does cover what this file says about a provider's published conditions, and covers
  none of the figures below it**; those are checked by re-running the reporter and by nothing
  else.
  **`panel-mailbox-choice` moved `apps/extension` 424 -> 438 and moved nothing else**, and the
  arithmetic accounts for all fourteen: **`panel-copy.test.ts` is new at 5** and **`Panel.test.tsx`
  went 29 -> 38**, +9. `apps/web` is still **125**, which is how the change shows it touched no
  website at all; `packages/storage` is still **86** and `git diff --stat` over that package is
  **empty**, which is what makes its note-correction a measurement rather than a promise; **`packages/ui`
  is still 38 for the eleventh time**, because the change adds no token and no motion; and **the
  boundary count is still 53** — the same *no rule was added because every property already had an
  instrument* result `incoming-mail-notification` reached, with the table naming each instrument in
  the change's own `tasks.md` 4.3 rather than in a note here.
  **`side-panel-runtime-facts` moved no total at all, and that is the whole claim.** It is a
  measurement spike: it ships one `.mjs` and one fixture, **zero files under `apps/extension/src/`
  and a byte-identical `apps/extension/static/manifest.json`**, so `apps/extension` is still
  **330**, `apps/web` still **125**, `packages/ui` still **38 for the tenth time**, and the
  boundary count still **53**. **53 staying at 53 while two boundary rules were edited is the
  measurement worth reading twice**: the edits were an entry in `SKIP_DIRECTORIES` and a control
  pair, both added *inside* an existing test, so **the count says nothing about whether the work
  happened — the diff does** — and a change that had added a fourth rule to "prove" the probe was
  quarantined would have added a rule where an instrument already existed, which is not coverage.
  **`panel-verification-state` moved the extension's browser tier 82 → 89 and moved nothing else** -
  seven new cases in `side-panel.spec.ts`, of which **two are the ones that make the shared component
  falsifiable**: *"renders no marking in the popup for the mailbox the panel marks"* and *"states the
  marking without costing a request the session was not already making"*. **The first exists because
  `MessageList` is one component serving both surfaces and a panel-only check would pass with the
  prop's default flipped on** - which is the shape of a mutation that reads green while the thing it
  exists to catch is true. `packages/ui` is still **38**, and here that is stronger than usual: **the
  change declares adding a token, a class hook or a CSS rule to be a failure of itself**, the marker
  being a bare `<p>` that `styles.css` already styles.
  **`extension-clear-data` moved `apps/extension` 451 → 465 and the browser tier 89 → 97, and
  moved nothing else — and every number that did not move is the measurement this change's plan
  turned on.** `packages/storage` is still **86**, and `git diff --stat` over that package is
  **empty**: `clearAll()` already existed, already meant the whole area, and its falsification
  already existed twice, so the gap was that **no shipped surface called it** rather than that
  the adapter was wrong. `apps/web` is still **125**, `packages/providers` still **92**,
  **`packages/ui` still 38**, and the **boundary count still 53** — the last because
  `design.md` D5 made a new token, class hook or CSS rule a declared *failure* of the change,
  and a rise would have meant visual surface no capability describes. The arithmetic is the
  check that the movement is accounted for: `Panel.test.tsx` 44 → **53** (+9) and
  `panel-copy.test.ts` 12 → **17** (+5), which is 451 + 9 + 5 = **465**, and the other nineteen
  extension files unmoved. **Both per-file figures were re-measured from a fresh
  `--reporter=json` run at this archive stage rather than carried forward from the apply
  stage's record** — the arithmetic reconciled exactly, and a figure that reconciles is still
  a figure somebody could have transcribed wrong.
  **`pnpm test:browser` is now 40 website and 98 extension cases**, which is the other half:
  the fixture directories are not collected by any suite, and the rule requiring every shipped
  `*.spec.ts` to be collected by exactly one browser suite is what says so rather than a note.
  The **eight** new cases are `side-panel.spec.ts`'s **B1–B8**, added to a file that stood at
  **20**, and two of them are the ones that make the shared component falsifiable rather than
  merely exercised: *"removes nothing until a second press confirms it"* and *"reports the
  removal as done only after the platform's own area reports itself empty"* — the second
  because a control that reported completion on `clearAll()` returning would pass with the
  removal silently not having happened.
  **`incoming-mail-notification` moved `apps/extension` 262 → 330, `packages/storage` 78 → 86,
  `packages/mailbox` 158 → 166, and moved nothing else - and the four numbers that did not move are
  the measurement this change's plan turned on.** `apps/web` is still **125**, which is how the
  change shows it touched no website at all; `packages/providers` is still **92**; **`packages/ui` is
  still 38 for the ninth time**, because `design.md` D8 commits this change to **no new token and no
  new motion**, and a rise would have meant visual surface no capability describes; and **the
  boundary count is still 53**, which is task 6.1's claim made by the suite rather than by a note:
  every property this change introduced already had an instrument, so **no rule was added, and 53
  staying at 53 is the measurement that says the decision was right.** A rule added where an
  instrument already exists is not coverage.
  **The arithmetic is the check that the movement is accounted for**: `apps/extension` 262 + 7
  (`alarms.test.ts`, new) + 11 (`notification.test.ts`, new) + 17 (`background-check.test.ts`, new) +
  17 (`extension-platform`, the alarm and notification seams) + 3 (`service-worker`, the third
  listener and the reconcile answer) + 1 (`Popup`, the alarm request) + 12 (`protocol`, the third
  message kind) = **330**; `packages/mailbox` 158 + 5 (`adoption`) + 3 (`inbox`) = **166**.
  **And one number in that arithmetic was itself the finding.** `protocol.test.ts` held **52 before
  and after** a change that added a third message kind to the module - so `RECONCILE_ALARM_REQUEST`,
  `RECONCILE_ALARM_REQUEST_KIND` and `isReconcileAlarmRequest` were read by **no case**, while every
  other kind in the file has its own narrowing table. **A count says how many and not which**, so
  the arithmetic across two changes, not the moved count, is what reported it; it is now **64**.
  **`in-page-fill` moved `apps/extension` 151 → 262, `packages/mailbox` 155 → 158, and moved
  nothing else — and the three numbers that did not move are the measurement this slice's plan
  turned on.** `apps/web` is still **125** and `packages/providers` still **92**, which is how the
  change shows it touched neither the website's message view nor a provider adapter, and **the
  boundary count is still 53**, which is task 2.2's claim made by the suite rather than by a note:
  the delivery reads `chrome.tabs` through the module that already owns the extension's platform
  global, so the rule is **worked with and not widened** — a second reader planted in a shipped
  module is still reported by name (`B01` in the falsification record below).
  **`packages/ui` is still 38 for the eighth time**, because `design.md` D8 commits this change to
  **no new token and no new motion**; a rise would have meant visual surface no capability
  describes.
  **The arithmetic is the check that the movement is accounted for**: `apps/extension` 151 + 22
  (`code-field.test.ts`, new) + 23 (`content-script-fill.test.ts`, new) + 26 (`extension-platform`,
  the tab seam) + 24 (`protocol`, the fill pair) + 16 (`Popup`, the listing, the opened message and
  the per-code control) = **262**; `packages/mailbox` 155 + 3 = **158**, the three being `close()`'s
  two cases and the session's re-open case. `Popup.test.tsx` went **8 → 24** and
  `extension-platform.test.ts` **21 → 47**, which is where a slice that puts a control in a popup
  and a message channel into a content script necessarily lands.
  **And one boundary failure was this change's own, found by that suite and by no test**: the new
  message list rendered `message__from` and `message__subject`, and the rule requiring every class
  hook a client renders to be selected by a stylesheet reported both. The repair was **two rules
  written in tokens the popup already used**, in line with D8's "no new token", rather than deleting
  the hooks the way `website-sections` deleted three that no stylesheet was ever meant to select.
  **`verification-actions` moved `packages/providers` 89 → 92, `apps/web` 120 → 125, the
  boundary count 57 → 53, and moved nothing else - and the two directions are both
  deliberate and both load-bearing.**
  **The boundary count went *down* because two rules were deleted rather than exempted**, and
  each one's property was given a named replacement instrument inside the tombstone comment in
  `tests/architecture/boundaries.test.ts`: `findCodeClipboardWrites` and
  `DETECTED_LINK_HREF_PATTERN` both enforced the `website-client` requirement
  *"This slice shows what it found and does not act on it"*, which this change REMOVES because
  the two actions it forbade are what the product is for. **A rule retired with its
  requirement is not the same event as a property dropped, and a diff cannot tell them
  apart**, so the comment names what each rule held and what holds it now. **The `MESSAGE_VIEW`
  control fixture went with them**, because a control no rule reads is not a control - and
  `pnpm lint` reported it as assigned and never used, which is the shape a retired rule leaves
  behind.
  **`apps/web` rose by exactly the five new `MessageView` cases (17 → 22), and that is how the
  change shows it added a control and an anchor to the message view and changed nothing else**;
  **`packages/providers` rose by exactly the three `fixtures.test.ts` cases** recording where
  the new `SYNTHETIC` step came from and why it is not a recording.
  **`packages/ui` is still 38 for the seventh time**, because `design.md` D8 commits this slice
  to **no new token and no new motion**; a rise would have meant visual surface no capability
  describes.
  **The baseline was measured rather than read**, on this branch, from this merge-base: **891
  across 51 files**, with `providers` 89, `apps/web` 120, `MessageView.test.tsx` 17 and the
  boundary count 57. 891 + 3 + 5 - 4 = 895, and one of the two new files is a browser spec,
  which the Vitest globs do not collect at all - so 51 → 52 files is the arithmetic and not a
  deleted test.
  **`site-associations` moved `packages/storage` 54 → 78, `apps/extension` 130 → 151 and the
  boundary count 56 → 57, and moved nothing else.** **The two unmoved numbers are the
  measurement this slice's plan turned on**: `apps/web` is still **120**, which is also how the
  change proves it added nothing to the website - `SpectreStorage` keeps its three members and
  the IndexedDB adapter gained none - and `packages/ui` is still **38** for the **sixth** time,
  because `design.md` D7 commits this slice to **no new token and no new motion**; a rise would
  have meant visual surface no capability describes. **All four new files are new**, so nothing
  was edited: `mailboxes.test.ts`, `site-associations.test.ts`, `storage.test.ts` and
  `content-script-associations.test.ts` did not exist at the baseline, and `protocol.test.ts` is
  25 → 28 for the `mailboxId` amendment. **`service-worker.test.ts` is still 5**, which is the
  measurement that carries design.md D7 - this slice reached no message seam at all.
  **`content-script-associations.test.ts` is 9 rather than the 8 the falsification run measured,
  and the ninth case was added after that run** - so a count that moves once a suite has been
  falsified is a count that was measuring a tree before its last repair, and it is recorded here
  rather than left for the next reader to reconcile.
  **And the baseline was measured rather than read**: a `git worktree` at the merge-base
  (`7755131`) was installed **offline** and measured with the same reporter, giving **845 across
  47 files** - which is the figure this paragraph already carried, and which is now a
  measurement rather than a number transcribed from an earlier session's summary.
  **`in-page-mailbox` moved `apps/extension` 50 → 130 and moved nothing else - including the
  boundary count, which stayed at 56, and that is a finding rather than an omission**: the rule
  slice 1 added was **rewritten rather than added to**, because the absence check it was born as
  could not see either of the two forms the defect actually takes (see the retention paragraph
  below). **The five files are new, so nothing was edited** - `protocol.test.ts`,
  `extension-platform.test.ts`, `content-script-create.test.ts` and `create-mailbox.test.ts` did not
  exist at the baseline, and `service-worker.test.ts` is 3 → 5. **`packages/ui` stayed at 38 for the
  fifth time**, and the boundary count for the first time moved by nothing at all, on a slice that
  added both a new surface inside somebody else's page and a new rule about what that page may ask
  for. **And the baseline itself was measured rather than read**: a `git worktree` at the merge-base
  (`c59bf79`) was installed and measured with the same reporter, giving **765 across 42 files** -
  which is the figure `AGENTS.md` already carried, and which is now a measurement rather than a
  number transcribed from an earlier session's summary.
  **`in-page-address` moved `apps/extension` 25 → 50 and the boundary count 54 → 56, and moved
  nothing else.** **Every other total is identical to the baseline it recorded before proposing,
  and `packages/ui` stayed at 38 for the fourth time** - which is the measurement that mattered,
  because this slice adds a control inside a third party's page and `design.md` D7 commits it to
  **no new token and no new motion**: a rise would have meant visual surface no capability
  describes. **The two new boundary assertions are one rule: the extension's platform global is
  confined to a single module.** The pattern matches the bare identifier `chrome` *including inside
  string literals*, because `Reflect.get(globalThis, "chrome")` - the reflective spelling the
  shipped code uses - contains no `chrome` token outside quotes, so a pattern skipping strings
  would leave the only form this repository writes unguarded, silently. **The single permitted
  module had to be renamed** for it: while it was called `chrome-platform.ts` the rule fired on
  `import … from "./chrome-platform"` and reported two violations of the very requirement that
  mandates that import, and the fix chosen was the file, not a carve-out - a pattern exempted for
  any specifier containing the word would exempt a future one that reached the global.
  **`extension-preview` moved `apps/web` 114 → 120, `apps/extension` 20 → 25, and the boundary
  count 53 → 54, and moved nothing else.** The six client cases are the new region's own file;
  the five extension cases are the popup copy's exported module, and **`Popup.test.tsx` stayed at
  8** because the copy *moved* rather than changed - a string changing here would have shown as a
  movement there. **The one boundary assertion requires every label the website depicts to be a
  string the popup renders**, reported by name in both drift directions.
  **`packages/ui` stayed at 38 and that is the number that mattered most in this paragraph**,
  because `design.md` D6 committed this change to adding no token and no motion; a rise would have
  meant the preview had introduced visual surface no capability describes. Every package is
  untouched.
  **`pnpm verify` was run three times at this stage, not once, and the two reds found real
  things**: `format:check` failed on three files committed earlier in the change without Prettier
  having been run over them, and `lint` failed on the falsification harness itself - four temporary
  scripts in the repository root, which were **deleted rather than fixed**, since a measuring
  instrument is not a shipped file.
  **The paragraph below is `M8`'s and is kept because the deltas are only readable
  against each other.**
  **`M8` moved `packages/storage` 44 → 54, `apps/extension` 0 → 20, and the boundary count
  51 → 53, and moved nothing else.** The two new boundary assertions are the live-check
  quarantine rule and the rule stopping a client restating a value `packages/providers` owns.
  **`apps/web` was required to stay at 114 and did**, which is the same check M7 slice 1 used
  to show styling had moved no element: a movement there would have meant the website changed,
  and M8 has no business changing it.
  **The paragraph below is `M7 slice 2`'s and is kept because the deltas are only readable
  against each other.**
  **`M7 slice 2` moved `packages/mailbox` 153 → 155 and `apps/web` 113 → 114, and moved
  nothing else.** The two mailbox tests are the requirement that a check in flight keeps
  what is already known and the unit-tier half of the row-identity claim; the client test is
  the matching assertion that the row element on screen is the same node while a further
  check runs. **`packages/ui` stayed at 38 and the boundary count stayed at 51, and the
  second is a decision rather than an omission** — D14 records why no rule was added for
  literal motion values, and the requirement is enforced in the browser tier against a
  resolved duration instead. `packages/core`, `packages/providers`, `packages/mail-parser`
  and `packages/storage` are untouched by this slice.
  **`packages/ui` went 36 → 38 at slice 1 and the two tests are not that slice's own
  work** — the
  verification pass found that the generated compliance table mislabelled every non-text
  pair, and one test asserts the standard's name survives two standards sharing a ratio
  while the other asserts the emitter's file exclusion is honest. Both are recorded under
  `design.md` D15; a count that moves after a change is merged is a count that was wrong
  before somebody measured it again.
  **`At slice 1` `apps/web` was 113 and that was the number that mattered most in that
  paragraph.** M7
  slice 1 adds `className` to twelve components and changes **no** element, no accessible
  name, and no `data-testid`, so the client suite's count is **required** to be unchanged; a
  movement would have meant markup moved and would have to be explained before anything else
  was looked at. The boundary count went 47 → 51 for the four new CSS rules, and
  `packages/storage`, `providers`, `mail-parser`, `mailbox`, and `core` are untouched.
  **The two preceding figures in this paragraph are the previous stage's**, and they are
  kept here rather than replaced so that the deltas are readable: 649 across 31 with 47
  boundary was the `browser-verification` measurement, where `apps/web` went 112 → 113 for
  the regression test that holds a write open across an inbox transition and the boundary
  count went 46 → 47 for the rule requiring every shipped browser spec to be collected by
  the browser suite and by nothing else.
  **The previous figures in this paragraph were wrong in two ways, and both were found
  by measuring rather than by reading**: it recorded `apps/web` at 96 when the real count
  was 108 before this slice, and it recorded 3 provider-configuration tests when there
  have been 4. The split was never checked against the file. Counts here are now taken
  from `--reporter=json` and grouped by project, so the next reader is measuring rather
  than adding up.
  **Those counts cover one tier only.** There are now **three runners**: Playwright
  `1.63.0` in **two configurations**.
  **The website's tier: 40 test cases in 5 spec files** in `apps/web/e2e/` - `storage.spec.ts` (**6**,
  count **unchanged by M7 slice 1**), `focus.spec.ts` (**6**, added by slice 1),
  `motion.spec.ts` (**9**, added by slice 2), `sections.spec.ts` (**16**, added by slice 3
  and **13 → 16 at slice 4**, whose three new cases are the non-operable depiction read from
  Chromium's own accessibility tree at the region's own node, the labels-are-the-popup's-own
  case, and the declared-absent-capability case - **and whose only two edited cases are the two
  whole-page sweeps slice 4 rescoped per region**, each now carrying a negative control) and
  **`verification-actions.spec.ts` (3, added by M10 slice 1)**.
  That the storage six kept their count is
  the evidence styling changed no behaviour that tier already covered: had a `className`
  altered a control's role or accessible name, one of those six would have stopped finding
  its target. **Slice 2's nine are new cases in a new file, so nothing that tier already
  covered was replaced** — and the one storage spec that changed at all (`storage.spec.ts`)
  changed only its gate's spelling, with its assertions untouched. **A "13 specs" figure
  appears in this change's own `tasks.md` and was a miscount** — 12 cases predate slice 2
  and the motion file adds nine — corrected against Playwright's own "Running 21 tests".
  **The extension's tier: 16 cases in 4 spec files** in `apps/extension/e2e/` — `manifest.spec.ts`
  (**6**), `popup.spec.ts` (**8**), `measurement.spec.ts` (**1**) and `alarm-floor.spec.ts`
  (**1**), added by M8. **Both are run by the one documented `pnpm test:browser`**, which
  builds both clients and then runs the website's tier followed by the extension's.
  **The extension's tier has its own `playwright.config.ts` and its own `testDir`, and a
  boundary rule requires every shipped `*.spec.ts` to be collected by a browser suite **and
  by exactly one** — with one per-client negative control, because a rule that watched only
  `apps/web` would have passed with all sixteen of the extension's specs uncollected.**
  It is a separate suite because two tiers execute
  different code against different platforms, and a single runner claiming both would let
  a browser-free `pnpm test` report as covering a browser suite — a boundary rule asserts
  they are disjoint in both directions.
  `passWithNoTests` is **off** by design - a
  green run that inspects nothing is worse than no run. The `include` globs name
  `tests/architecture/**/*.test.ts`, `packages/*/src/**/*.test.ts`,
  `apps/*/src/**/*.test.ts`, and `apps/*/src/**/*.test.tsx` explicitly, so
  the root test command can never execute the spike harness. The package glob is
  deliberately package-shaped: a test placed at the repository root or under
  `tests/` outside `architecture/` is **silently skipped**, verified 2026-10-02 by
  observing the collected count stay unchanged with such a file present. An
  undiscovered test reads as covered, so a test that must run at the root belongs in
  the architecture glob.
  **The `apps/` globs were missing until M5 slice 1**, which reintroduced that exact
  failure one directory over: a client test was silently skipped, which reads as
  covered. The collection is now asserted — `boundaries.test.ts` resolves the
  configured globs against the real test files, so narrowing the list reports the
  uncovered file rather than passing. The global `environment` stays `"node"`; a
  client test opts into jsdom with a per-file `@vitest-environment jsdom` docblock,
  because setting jsdom globally would hand `packages/mailbox` a DOM its own
  `tsconfig` exists to withhold. `jsdom` `30.1.1` and `@testing-library/react`
  `16.3.3` are `apps/web` **dev** dependencies, added only because a requirement
  about what is *rendered* cannot be verified without a DOM.
  Also installed: a disposable Node.js probe harness at `tests/provider-spike/`
  (`node:test`-free, hand-rolled, self-tested at `pnpm spike:selftest`, 16/16
  passing). Playwright `1.63.0` is **now a workspace dev dependency of `apps/web`**,
  matching the version the spike already used, because the browser tier needs it; the
  spike's own copy stays outside the workspace and is still not imported by
  application code. **There is still no Playwright suite for the M0 spike's own
  live host-permission check** — that probe remains deferred, and the new suite is
  offline by design and does not cover it.

- Infra / deploy: none. A GitHub Actions workflow exists at `.github/workflows/ci.yml`
  and runs the same root commands a maintainer runs, with no divergent flags. It
  **ran green on 2026-10-02** (run `36935477321`; the `verify` and
  `spike self-test` jobs both SUCCESS), which also confirms the pinned action
  majors and Node version resolve on a clean Linux runner.
  Action majors were looked up rather than assumed — an earlier draft of this
  workflow named checkout `v5`, setup-node `v6`, and action-setup `v4`, and all
  three were wrong. It has never yet been made to *fail*, so its ability to catch
  a regression is unproven.
  **A third job, `browser`, was added by `browser-verification`: it installs Chromium
  and runs `pnpm test:browser`, as a sibling of `verify` with its own timeout.** It is
  **not** folded into `pnpm verify` or into the `verify` job, because
  `build-and-verification` requires `pnpm verify` to run with no browser installed and
  that is verified — with `PLAYWRIGHT_BROWSERS_PATH` pointed at an empty directory, and
  by reading every script `verify` names.
  **That job hung five times and the cause is now measured, and it was this repository's
  own `webServer` command.** Five runs produced `Running 6 tests using 1 worker` and then
  silence. Two repairs were spent on the wrong theory and are recorded because each was
  reasonable: raising the job ceiling 20 → 30 was **measured to be useless** (the second
  silence was *longer*, 29m34s, which refutes "merely slow" and establishes an
  indefinite hang), and `--disable-dev-shm-usage --no-sandbox` was **measured false** —
  Chromium launched on the same runner in **250ms** and `/dev/shm` there is **7.9G**.

  **What finally diagnosed it was per-step ceilings, because a job-level one names no
  step.** Under them the job printed the finding the earlier kills had destroyed: **all
  6 specs passing in 2.6 seconds, then no `6 passed` summary line at all**, and the
  following step failing with `http://127.0.0.1:4173/ is already used`. So the tests
  were never the problem and **the summary's absence was never evidence about them** —
  Playwright hangs shutting the webServer *down*. `pnpm preview` spawns `vite` as a
  child, so killing what Playwright spawned kills the wrapper and orphans the real
  server, which then holds the inherited stdout pipe open and port 4173. The fix is to
  **invoke `vite` directly**, so Playwright owns the process it started.

  **Two lessons are recorded because both cost real time.** With `CI=true` Playwright
  picks the **dot** reporter, which prints progress without newlines, and a killed step
  discards it — so *four runs of missing test output were the reporter, not a hang*. And
  a diagnostic is only worth its cycle if it can fail for the reason it exists: the first
  version ran before the build and died in two seconds on `dist` not existing. **The
  `browser` job passes in 58 seconds.**

  **And it has since been run repeatedly and passed**, which was checked rather than
  assumed, because this file previously carried a claim that the job *"has never run in
  CI"* and that claim was false: runs `37374154930`, `37376921511`, `37377218976` and
  `37426170806` (2026-10-05/06) each show a `browser` job with `conclusion: success`.
  **The first run of that job hung five times, and it has been green on GitHub-hosted
  runners ever since** — the 58-second figure above is a CI measurement, not a local one.

  **`spike self-test` is cancelled for an unrelated reason, and the JSON is the only
  instrument that says so.** That job is untouched by this change — no browser, no
  Playwright, 26 seconds when it runs — yet it was cancelled on four runs, each at almost
  exactly 15 minutes with **no log archive at all** (a 22-byte empty zip). The API is
  what distinguishes this from a hang: **`runner_name` is empty and `steps` is 0**, so the
  job **never received a runner**. One rerun waited **1215 seconds** in queue before its
  own 10-minute `timeout-minutes` expired, which is exactly where the repeated 15-minute
  duration comes from. **This is GitHub-hosted runner capacity being exhausted**, not a
  defect in anything under test — recorded because a job reporting `cancelled` with no
  logs is indistinguishable from a hang unless you read the JSON.

  No deployment, hosting, or release pipeline exists or is planned for V1.

- External services: `https://api.mail.tm` and `https://api.guerrillamail.com`.
  Both are exercised live by the M0 spike. See `docs/PROVIDERS.md` for measured
  behaviour, rate limits, and terms.

- Specification workflow: OpenSpec `1.13.2` (verified CLI version)

- Optional later infrastructure: none. Any own-domain mail infrastructure is
  explicitly a M15 decision, not a V1 requirement.



<!--

For migration / brownfield projects, additional fields may include:



- Legacy server:

- Legacy storage:

- Legacy client:

- Modern client:

- Compatibility layer:

- Target server:

- Target database:

-->



## Frontend design skills



The installed Taste skills under `.agents/skills/` define durable frontend design and implementation guidance for this project. **The design workflow that consumes this repository's two design records — `impeccable` — is installed in the environment's own skill directory rather than vendored into `.agents/skills/`**, so what this repository owns is the records it reads and not the tool: `PRODUCT.md` and `DESIGN.md` at the root, in that order of authority.



### Required skill usage



For frontend, UI, UX, visual-design, or styling work, use the installed skills in this order:



1. `design-taste-frontend`
   - Use as the default frontend design-quality and anti-slop baseline.
   - Apply its rules for hierarchy, spacing, composition, visual consistency, responsive behavior, accessibility, and avoidance of generic AI-generated UI patterns.
   - Use it for every nontrivial frontend design or redesign task.



2. `minimalist-ui`
   - Use as SpectreMail's primary visual-style skill.
   - Favor restrained composition, strong typography, generous negative space, clear information hierarchy, minimal decoration, and functional interfaces.
   - Keep the interface quiet, precise, trustworthy, technical, and product-focused.



3. `industrial-brutalist-ui`
   - Use only as a **secondary structural influence**, not as SpectreMail's full visual style.
   - Borrow compatible Swiss / International Style qualities such as strong grids, typographic hierarchy, asymmetrical balance, precise alignment, crisp borders, and confident structural contrast.
   - Do **not** let this skill turn SpectreMail into a harsh, intentionally ugly, cyberpunk, hacker-themed, or full-brutalist interface.
   - When this skill conflicts with `minimalist-ui`, the approved SpectreMail design direction, or the project design system, prefer the restrained SpectreMail direction.



4. `full-output-enforcement`
   - Use for frontend implementation tasks to ensure requested work is complete rather than partially scaffolded.
   - Do not leave placeholder sections, fake UI, TODO-only implementations, unfinished interactions, omitted responsive states, or knowingly broken visual states unless the active task explicitly scopes them out.
   - Complete the requested slice end-to-end while still respecting Change scope and OpenSpec boundaries.



### The two design records, and the workflow that reads them



**`impeccable` is the design workflow, and it opens by loading two files this repository owns.** Run its `context` verb once per session before any design work; it reads `PRODUCT.md` and `DESIGN.md` and returns the directives for the surface in hand. Follow those directives rather than re-running it.



- **`PRODUCT.md`** says what the product is, who it is for, what it refuses to do, and what would count as winning. It is the input to a design decision, not a description of the interface.
- **`DESIGN.md`** says what the interface already is: the palette in both declared schemes, the nine type roles, the measures, the radius scale, the flat depth model, the component character, and the named rules that survive a restyle.
- **Neither is generated.** Both are prose a person owns, because design work has to be able to rewrite them. What is machine-checked is the one part that can drift silently: `DESIGN.md`'s frontmatter.



**Every value in that frontmatter is a value `packages/ui/src/tokens.ts` declares, and `tests/architecture/design-record.test.ts` asserts it in both directions** — thirty colour entries across two schemes, nine type roles, four radii, ten spacing steps, the eight canonical sections in their canonical order, and a ban on hex literals in the body. So a token change and its frontmatter entry land in the same commit, and an entry naming a token that does not exist fails the build rather than waiting to be noticed.



**The key rule is stated once and applied mechanically: the project's own token name with only the `--` removed**, so `surface-page`, `radius-sm` and `space-1` resolve against the layer without a lookup table. Renaming a scale step renames its entry.



**The body carries no value at all, and that is enforced rather than asked for.** A hex literal in the prose is how a design document becomes a second source of truth for a palette its own frontmatter already declares; the body names the token instead.



**A value change has three homes and they move together**: `tokens.ts` declares it, `DESIGN.md`'s frontmatter records it, and `docs/DESIGN_SYSTEM.md`'s generated region re-renders from it. Any two of the three is a drift, and each has its own instrument.



**There is deliberately no `.impeccable/design.json` sidecar.** The format offers one for what its eight component properties cannot express — shadows, motion, focus rings — and this system needs all three. A sidecar written for it would carry tonal ramps nobody chose and a third hand-maintained copy of two stylesheets, so components are described by token name in prose instead, beside the rule that explains them.



**`DESIGN.md` is Prettier-formatted; this file and `docs/ROADMAP.md` are not.** That is a fact about `.prettierignore` rather than a preference, and it is why a `format:check` red can name the design record and never this file.



### SpectreMail visual direction



The approved project visual direction is **Spectral Swiss Utility**.



Use:



- Swiss / International Typographic Style as the structural foundation.
- Minimalism as the dominant visual treatment.
- Strong modular grids and deliberate alignment.
- Large, clean grotesk typography for primary interface text.
- Monospace typography selectively for email addresses, OTP codes, provider state, and technical metadata.
- Generous whitespace and restrained density.
- Thin or precise borders instead of heavy depth effects.
- A mostly neutral palette with one restrained spectral-violet accent.
- Functional Bento-like grouping only where real application state benefits from modular blocks, such as inboxes, mailbox lists, or provider status.
- Subtle materialize/disappear motion for mailbox creation, incoming messages, and OTP appearance.
- Clear interaction states, keyboard focus, responsive behavior, and accessible contrast.



Avoid:



- Generic AI-SaaS landing-page composition.
- Purple mesh gradients, decorative gradient blobs, or unrelated color accents.
- Giant centered hero copy with a badge, two generic CTA buttons, and three equal feature cards by default.
- Excessive rounded cards, pills, floating glass panels, or glassmorphism.
- Putting every piece of content inside a card.
- Decorative dashboards, fake graphs, fake statistics, or fake product UI.
- Fake terminals, Matrix/cyberpunk styling, glitch effects, or stereotypical hacker aesthetics.
- Cartoon-ghost overload or novelty decoration that reduces trust.
- Random floating shapes, decorative status dots, meaningless labels, and ornamental section numbering.
- Heavy shadows, excessive 3D effects, or animation without functional purpose.
- Inconsistent radius, spacing, border, typography, or color systems.
- Copying a Taste skill's stylistic extremes when they conflict with the approved SpectreMail identity.



### Design authority and conflicts



For frontend design decisions, use this precedence:



1. Explicit user/task requirements.
2. Approved active OpenSpec design requirements.
3. `DESIGN.md`, `docs/DESIGN_SYSTEM.md` and other approved project design documentation when present — with `packages/ui/src/tokens.ts` as the authority on any value either one records.
4. Existing approved SpectreMail UI patterns.
5. `design-taste-frontend`.
6. `minimalist-ui`.
7. Compatible structural guidance from `industrial-brutalist-ui`.



`full-output-enforcement` governs implementation completeness, not product scope. It must never be used to expand an OpenSpec change, add unrelated features, or override Change scope.



Taste skills do not override architecture, security, privacy, testing, provider, Git/PR, OpenSpec, or repository-boundary rules in this file. **Neither does `impeccable`**: its two records describe what the product is and what the interface already looks like, so a record that disagrees with a specification is the thing to correct, and no rule in this file is relaxed by one.



Do not manually edit the installed generated skill files under `.agents/skills/`; update or replace skills through their supported installation/update workflow.



---



## Architecture rules



<!--

Define durable architectural constraints here.



Keep rules explicit. Do not rely on the agent to infer architectural boundaries

from the current implementation alone.



Replace the placeholders below with project-specific architecture rules.

Remove only rules that genuinely do not apply.

-->



- Follow the project's primary architectural sequence: **provider adapter → shared domain model → parser → storage → client**, in that order, because each layer is only useful once the one below it exists and is verified. Do not build a layer ahead of the one it consumes.

- Do not rewrite multiple major system boundaries simultaneously unless the approved change explicitly requires it.

- Client code must depend on the shared abstraction, never directly on a provider adapter or a low-level wire format.

- Separate a definition from the state derived from it: a `MailProvider` capability list describes what a provider offers, while `supports()` is the runtime query a caller uses to read it.

- Standard HTTPS/JSON is the default for ordinary request/response APIs. Add WebSockets or another real-time transport only for genuinely real-time behavior — and only after the transport is **measured to work**, since Mail.tm advertises SSE and serves none.

- Reference material may live outside the runtime, but it must never silently become a runtime dependency. Concretely: `tests/provider-spike/` is disposable research and is **deliberately not a workspace member**, so it can never be imported by application code. `tests/architecture/boundaries.test.ts` asserts no workspace file references it.

- Keep transport, domain logic, persistence, and presentation boundaries explicit.

- Do not bypass an established abstraction merely because direct access is easier.

- All temporary-mail provider access goes through the provider abstraction. Presentation code must never interpret a provider's HTTP response or contain a provider JSON field name. See the `provider-abstraction` capability.

- Provider roles are assigned per client, not globally. The website uses Guerrilla Mail only; the extension uses Mail.tm primary with Guerrilla Mail fallback. Do not add a provider to a client whose environment cannot legally or technically reach it.

- **Never proxy a provider API.** Do not relay a provider through a SpectreMail-operated server, or any other intermediary, to work around a provider's CORS policy or origin restriction. This is a policy of the product, not a terms-compliance judgement: Mail.tm grants no CORS to third-party origins, so the correct response is to exclude it from the website, not to add a backend. Note that no Mail.tm terms page could be located, so no terms-derived justification may be cited for any provider decision.

- **Do not cite provider terms that were not verified.** Where a provider's terms could not be located, do not quote them, do not rely on them for an architectural decision, and do not assume a required obligation is absent. Mail.tm publishes **no terms page** (verified 2026-10-02); attribution, resale, and quota obligations are therefore all unverified in both directions.

- Do not trust a provider's declared message content type, and never render raw message content as HTML. Guerrilla Mail was measured returning `content_type: "text"` with an HTML body, and its real delivered message arrived as raw HTML. Only Mail.tm's delivered message has been observed as plain text, so the plain-text case is **not** evidence that Mail.tm's content typing is trustworthy either.

- Do not depend on a provider push transport that has not been verified against the live API. Mail.tm advertises SSE and serves none; message retrieval is adaptive polling.

- Surface provider throttling to the user rather than silently retrying or queueing. Mail.tm caps account creation at `1; w=60`.

- Do not assume a mailbox or session has a known lifetime, and do not derive a countdown from provider documentation. Mail.tm publishes a 7-day message retention and states a mailbox lasts until deleted, but neither value appears in any API response and neither was measured live; Guerrilla publishes nothing equivalent. Expiry must follow an observed signal, never an elapsed guess.

- Extension manifest host permissions for provider origins must use the wildcard path form (`https://api.example.com/*`). A slash-less pattern (`https://api.example.com`) is silently a no-op and must be covered by a test that exercises the declared pattern.

- Avoid shared mutable global state unless explicitly required and documented.

- Cross-cutting services must stay focused on their defined responsibility.



<!--

Keep or adapt this example for authoritative systems.

Remove it if the project does not use an authoritative server.

-->



```python

# Good: client sends intent.

perform_action(actor_id, action_id, target_id)



# Bad: client dictates authoritative outcome.

apply_client_state(resource=999999, progress=5000)

```



---



## Setup & commands



<!--

Document commands that were actually executed successfully for this repository.



Do not invent commands.



Replace every placeholder below with verified commands as the project develops.

Delete sections that genuinely do not apply.

-->



Current entry point:



```bash

pnpm dev:web

```

Starts the website client on `http://127.0.0.1:5173`. Verified 2026-10-02: it
returned HTTP 200 serving the application, and `/src/main.tsx` was confirmed to
return Vite-transformed JSX, so the server really serves the app rather than a
static shell.

The website creates a mailbox, renders its address, lists that mailbox's messages
while polling for new ones, opens one, and - since M6 slice 2 - **reads its own storage
first and offers a stored address back after the provider confirms it**. Since M6 slice 3 it
**offers a two-step confirmed control that makes this browser forget that address**, with
the mailbox left on screen and the page saying a later visit will not offer it back.
`LocalData.tsx` is the only new component; the limits bullet that said no button could
delete the stored address was **removed rather than reworded**, because it became false the
moment the button landed. **It is styled as of M7 slice 1**, and that sentence's former
form - *"It has **no** styling - that is M7"* - was true through M6 and is **deleted rather
than reworded**. **What the styling changes here is worth stating precisely, because
"styled" is the weakest claim in this file**: the page's colours are **declared** values
whose pairs are asserted as WCAG ratios in both schemes; every control is keyboard-reachable
with a **resolved** outline this product drew, read in real Chromium on the **built** page;
and not one colour, radius, spacing step, type size, or duration is written as a literal in
`styles.css`, so every colour and size it uses is one a test can name. **The narrower
wording replaced a false one**: this file said *no literal value appears in `styles.css`*,
and literals do appear. **Measured 2026-10-06 by scanning the shipped stylesheet with
comments stripped: six**, and this file's previous sentence named five of them correctly —
`translateY(1px)` (303), `max-height: 28rem` (458), the single breakpoint
`@media (max-width: 34rem)` (653), `grid-template-columns: 1fr auto` (344) and
`width: 100%` (346) — plus a sixth the previous sentence missed, `grid-template-columns: 1fr`
(666). **A first draft of this correction claimed the last two "are gone, reworded out with
this sentence", which was false**; they are in the file, and the reason the draft got it
wrong is that its scan pattern covered `px|rem|em|ch|vh|vw|ms|s` and so counted three
lengths while the paragraph talked about six literals. **The pattern's coverage is stated
because a measurement that silently measures less than the sentence beside it is the same
defect as a check that is narrower than its rule.**

Those six are lengths, fractions, percentages and `auto` — **not one of them is a colour, a
radius, a spacing step, a type size or a duration**. That is precisely why a blanket "no
literal" rule would be wrong rather than merely broad: it would fire on six legitimate
declarations and still say nothing about the five categories above.

**"A boundary rule enforces the categories above and not the rest" was false, and it was
false in the direction that reads like a guarantee.** `stylesheetViolations()` in
`tests/architecture/boundaries.test.ts` was read on 2026-10-06 and it applies exactly three
things: the three `REMOTE_CSS_PATTERNS` (`@import` of a URL, `@import` of a bare string, a
`url()` pointing at an origin), the two `FOCUS_SUPPRESSION_PATTERNS` (`outline: none|0` and
`outline-width: 0`), and `collectUnresolvedTokens`, which requires every `var(--…)` in the
stylesheet to resolve against the token layer or a local declaration. **No rule anywhere in
this repository checks that a colour, a radius, a spacing step or a type size is a declared
token.** Those four categories are **measured, not asserted** — and a claim broader than its
own rule is the defect this file exists to catch, not a nicety, so the sentence is deleted
and the measurement it was standing in for is stated in its place.

**Two of the categories gained a real assertion in M7 slice 2, in the browser tier and not in
a boundary rule.** `apps/web/e2e/motion.spec.ts` reads the **built** stylesheet and requires
that it name no duration, no easing function and no motion distance literally. That is a
different instrument from a boundary rule: it runs on what a browser actually loaded, and
it covers exactly the three categories motion introduces. **The remaining three — colour,
radius, type size — are still only measured**, and this file now says so instead of implying
otherwise.
**None of that is a claim about appearance.** A human opening this page is the
only thing that can say whether it looks right, and no gate in this repository stands in for
that. The
page's provider configuration is reachable and testable without a network
(`apps/web/src/provider-config.test.ts`), but **nothing has been verified against the
live Guerrilla Mail API from a browser**, so no claim is made about what a real page
does on a real network - and in particular **no claim is made about how a real
provider responds to being polled every five seconds**, because that has never been
run. The polling loop is asserted by reading the delay the scheduler was
asked for, which proves the cadence this repository computes and nothing about a
provider's tolerance.

**The sentence this replaces said the removal had never been run in a browser. It has,
and it found the control was not there.** `jsdom` implements no IndexedDB, so the whole
delete path a user would take used to be exercised only against `fake-indexeddb`; the
browser tier now runs it against real Chromium and real IndexedDB, via
`pnpm test:browser`. Two claims survive unchanged: **the live provider is still not
involved** — every provider response is a recorded one — and **the blocked-removal
semantics are still only a `fake-indexeddb` measurement**, because the browser suite
does not produce that event.
**There is now a third build in the extension's chain, and it is not optional.**
`pnpm --filter @spectre-mail/extension build` runs `vite build` for the popup, then
`vite build --config vite.content.config.ts` for the content script — **and the content build
must be able to run after the popup build without erasing it**, which is why
`vite.config.ts` sets `emptyOutDir: false`. **That setting has a cost worth stating rather than
discovering: no build ever removes an artefact a previous build emitted.** A stale
`content-script.bundle.js` survived a restored source *and* a correct rebuild beside it during
this change's falsification pass, and was read as evidence about a mutation long after it was
built. **`pnpm test:browser` removes `dist/` before building**, and that is the only place the
repository does so.

`pnpm dev:extension` still does not exist, and is not documented, because nothing in this
repository has run the extension from a dev server.



Current dependency manifest / install command:


```bash

pnpm install

```

The root `package.json` is the workspace manifest. It installs `apps/*` and
`packages/*` from the single root `pnpm-lock.yaml`.

`tests/provider-spike/` is **deliberately not a workspace member**, so the root
install does not install it. To install and run the spike separately:



```bash

pnpm --dir tests/provider-spike install
pnpm --dir tests/provider-spike exec playwright install chromium

```

**The root install now brings a browser requirement with it for the first time.**
`@playwright/test` `1.63.0` is a dev dependency of `apps/web`, so `pnpm install` resolves
the package but downloads **no browser**: `pnpm test:browser` needs

```bash

pnpm --dir apps/web exec playwright install chromium

```

which is why `pnpm verify` is untouched by any of this — it must keep working with no
browser present. `--dir apps/web` rather than plain `playwright`, because pnpm does not
put a workspace member's binaries on the root's `PATH`.



Current baseline syntax / compile check:



```bash

# Parses every spike module without executing it. This is a syntax check only.
node --check tests/provider-spike/src/run.mjs
node --check tests/provider-spike/src/probe-runner.mjs
node --check tests/provider-spike/src/probes/mailtm.mjs
node --check tests/provider-spike/src/probes/guerrilla.mjs
node --check tests/provider-spike/src/probes/browser.mjs
node --check tests/provider-spike/src/probes/delivery.mjs
node --check tests/provider-spike/src/probes/cors-headers.mjs
node --check tests/provider-spike/src/senders/smtp.mjs
node --check tests/provider-spike/src/senders/index.mjs
node --check tests/provider-spike/src/browser/extension-fixture.mjs
node --check tests/provider-spike/src/report.mjs
node --check tests/provider-spike/src/selftest.mjs

```

Verified 2026-10-01: all 12 spike modules parse.

**This proves the spike parses. It proves nothing about behaviour, and nothing at
all about providers.**

It is now only the spike's lowest-level check. Since M1 there are real workspace
gates; see the workspace verification gates entry below. This block remains because
the spike is outside the workspace and so is not covered by them.



<!--

Optional project/runtime installation prerequisite.



Removed: SpectreMail has no prerequisite beyond the toolchain documented above
(Windows 11, Node.js v26.10.0, pnpm 12.6.0). There is no database, no container
runtime, no OS-level package, and no cloud CLI in the path to any gate in this
repository. Playwright's Chromium download is a prerequisite of the **disposable**
spike only, is already listed as its own verified step, and is deliberately outside
the workspace so a contributor who never runs it needs nothing.

-->



Important:



- The supported development/runtime environment is **Windows 11, Node.js v26.10.0, pnpm 12.6.0** (all verified 2026-10-01).

- Executed dependency/package consistency checks, both verified: `pnpm install` at the
  root (2026-10-02, lockfile committed and unchanged after re-installing with exact
  pins) and `pnpm --dir tests/provider-spike install --frozen-lockfile` (2026-10-02).

- Run risky, state-mutating, legacy, or preservation checks in an appropriate disposable environment when required.

- No verified automated test, lint, type-check, build, or runtime command exists unless
  it is explicitly listed in this section. A CI workflow is **not** a substitute for a
  locally verified command: a green CI run proves the command works on a clean Linux
  runner, which is a different fact from it working on this machine.

- Do not invent commands in this file.

- When new tooling is added, update this section only with commands that were actually executed successfully.

- Document what each verification command proves and what it explicitly does ****not**** prove.

- Do not convert a successful syntax/build command into a claim that behavior or tests passed.



<!--

Add verified project-specific tool commands below.



Repeat the following pattern for each important tool, validator, migration

utility, generator, test suite, asset processor, schema checker, etc.



Do not retain examples that do not apply to the project.

-->



### Verified project tool: the browser tier

Verified on `Windows 11 / Node.js v26.10.0 / pnpm 12.6.0` on 2026-10-06, and again on
2026-10-07 for both tiers:

```bash

pnpm test:browser

```

Playwright `1.63.0`, **two configurations, 21 spec files and 170 test cases** - **Chromium
only**. The command builds **both** clients, then the in-page fixture, and then runs the two
suites in order: the website's **61** in `apps/web/e2e/`, and the extension's **109** in
`apps/extension/e2e/`.

**Both figures were re-measured on 2026-11-20 at `release-packaging`'s apply stage** by running
each tier separately after rebuilding both clients and the in-page fixture: **`61 passed (15.7s)`
website and `109 passed (1.7m)` extension, both exit `0`**. The movement is accounted for and is
only this change's cases: the website's 58 → 61 is the new `document.spec.ts` at 3; the extension's
106 → 109 is `packaged.spec.ts` at 1 and `manifest.spec.ts` 13 → 15 (the notification-icon case
rewritten and two new icon-family cases). **No other spec file moved in either tier.**

**The stage before measured 58 and 106**, at `guerrilla-liveness-detection`, both unmoved:
**`58 passed (13.3s)` website and `106 passed (1.6m)` extension, both exit `0`** — **and the
absence of movement is the measurement**, because this change repaired a fixture body both
tiers read and would have been expected to move a count only if it had added or removed a
case. The tiers are run **separately** here rather than through `pnpm test:browser`, for the
reason this block records below: the extension's own script is `playwright test` with **no
build**, so it runs whatever `dist` holds, and a chained command that failed before the
extension's build would run the old bundle against the new source.

**Both figures were re-measured on 2026-11-12 at `surface-hierarchy`'s stage**, from
Playwright's own `--list --reporter=json` output walked recursively and attributed to each
case's enclosing `file` - the instrument this block already names - and then corroborated by a
full `pnpm test:browser` run: **58 passed and 106 passed**. **The 52/99 this block carried was
stale by one change**: `surface-hierarchy` added `apps/web/e2e/surface-hierarchy.spec.ts` at
**four** cases, took `mailbox-history.spec.ts` **8 → 10**, took `popup.spec.ts` **9 → 13** and
took `side-panel.spec.ts` **28 → 31** - **six cases in one tier and ten in the other, and no
other file moved.** **The re-measurement before that was on 2026-10-28 at
`fix/disabled-primary-fill`**, and it moved two of its own: PR #188 added
`apps/web/e2e/primary-action.spec.ts` and one case to `popup.spec.ts`, which is **one** case in
each tier and nothing else.

**The website's 9 spec files and 58 cases** - `storage.spec.ts`
(**6**), `focus.spec.ts` (**6**, added by M7 slice 1), `motion.spec.ts` (**9**, added by
M7 slice 2), `sections.spec.ts` (**16**; **13** added by M7 slice 3 and **three** added by
M7 slice 4), **`verification-actions.spec.ts` (3**, added by M10 slice 1**)**,
`mailbox-history.spec.ts` (**10**; **eight** added by M13's first slice and **two** by
`surface-hierarchy`), **`diagnostic.spec.ts`
(3**, added by M13's second slice**), **`primary-action.spec.ts` (1**, added by PR
#188**)** and **`surface-hierarchy.spec.ts` (4**, added by `surface-hierarchy`**)**.
**Re-measured 2026-11-20 at `release-packaging`'s apply stage: 61 cases in 10 files**, the new
`document.spec.ts` at **3** (the served description, the icon after render, and no image/font
request); every other file in the list above is unchanged. The command serves `apps/web/dist` with `vite preview` on
`http://127.0.0.1:4173` with `--strictPort`, because the page under test is the **built**
`<App />` with no props - the page a user receives, not a composition mounted by a test.

**Slice 4's three, and the one thing about them worth carrying.** They are: the depiction exposes
**nothing operable**, read from Chromium's accessibility tree **at the region's own DOM object**
over CDP's `Accessibility.queryAXTree` rather than from `getFullAXTree` - a whole-tree read cannot
answer *"does this region expose anything operable"* without substituting this repository's
judgement about which buttons belong elsewhere, so the scoping is the platform's; every label the
**built** preview shows is one the popup itself renders, read from the served page and checked
against `POPUP_COPY` so the chain declared → rendered → the popup's own value is whole rather
than a proxy; and the preview names no capability the extension has declared absent and no
polling interval. **The two whole-page sweeps slice 3 used to enforce the section's *absence*
were rescoped per region rather than deleted**, each with a negative control planting the
forbidden word into the running page - without which a sweep matching nothing would satisfy every
assertion above it, and the exemption would be indistinguishable from a pattern that had silently
stopped firing. **The extension's 16 did not move**, which is the check that this change did not
touch the extension client.

**`verification-actions.spec.ts`'s three, and why the file is new rather than folded into
`sections.spec.ts`.** The cases are: the anchor is a **real link in Chromium's own
accessibility tree**, read at the anchor's own DOM node over `Accessibility.queryAXTree`
rather than by a role query, because a role query answers *"is there a link on this page"*
and the page has several buttons whether or not the anchor is one; the anchor **draws a focus
indicator this product declared** - present, non-zero, not `auto`, and **different from its
own unfocused reading**, because a permanent ring and a ring the browser invented both satisfy
every other line; and **opening a message carrying a link navigates nowhere and asks its host
for nothing**, read from the page's own URL and from its recorded request log, **with a
negative control on the reader itself** - the forbidden URL planted into a copy of the record
the page actually produced - because a sweep matching nothing satisfies the claim above it for
ever, and **a second control in the other direction** so a reader that returned every URL
cannot pass the first one for the wrong reason. **The file is its own because these three need
one way to open a message carrying a link**, and `open-mailbox.ts` exists for exactly that
reason: two copies of "load the page and wait for a mailbox" is a defect this repository has
recorded twice, one of them two boundary rules sharing an allowance constant so that widening
it silently silenced the other.

**Two things in that file measured false before it was correct, and both are shapes already
recorded here.** Its first focus case reached the anchor with `element.focus()` and read
`outline-style: "none"`, because Chromium applies `:focus-visible` only when focus arrived
from a keyboard - so the case would have passed with `.link__anchor` **deleted from the
stylesheet's focus list**, and with the whole focus rule deleted. It now tabs to the anchor,
bounded, and reports what focus last rested on when it gives up. And the synthetic fixture it
depends on **did not work as first written**: with the destination as plain text in the body,
the page said *"No verification link was found in this message"* on a message whose readable
text plainly contained the URL.

**The extension's 10 spec files and 106 cases** - `side-panel.spec.ts` (**31**; **20** added by
`side-panel-surface`, M11 slice 1, **eight** by `extension-clear-data` and **three** by
`surface-hierarchy`),
`in-page.spec.ts` (**17**, added by `in-page-address`),
**`in-page-associations.spec.ts` (**12**, added by `site-associations`)**,
`manifest.spec.ts` (**13**; **6** added by M8, **three** by `in-page-address`, **one** by
`incoming-mail-notification`, and **one** by `extension-permissions-review`),
`popup.spec.ts` (**13**; **eight** added by `extension-preview`, **one** by PR #188, which
reads the primary control's hover the way the website's new spec does, and **four** by
`surface-hierarchy`),
`in-page-create.spec.ts` (**8**, added by `in-page-mailbox`),
**`in-page-fill.spec.ts` (**8**; **seven** added by `in-page-fill` and **one** by
`incoming-mail-notification`)**,
**`background-check.spec.ts` (**2**, added by `incoming-mail-notification`)**,
`measurement.spec.ts` (**1**) and `alarm-floor.spec.ts` (**1**) - **106 in 10 files, against the
99 in 10 that `fix/disabled-primary-fill` recorded, the 98 in 10 that
`extension-permissions-review` recorded, the 97 in 10 that
`extension-clear-data` recorded, the 89 in 10 that `panel-verification-state` recorded,
the 67 in 9 that `in-page-fill` recorded before M11 added the side-panel file,
the 63 in 8 that `in-page-fill` recorded, the 56 in 7 that `verification-actions` recorded,
the 36 in 5 at slice 1, and the 16 in 4 that `extension-preview` recorded**.

**Re-measured 2026-11-20 at `release-packaging`'s apply stage from `playwright test --list
--reporter=json`**: the tier is now **109 in 11 files** — `packaged.spec.ts` is new at **1** and
`manifest.spec.ts` went **13 → 15** (the notification-icon case rewritten for the family and two
new icon-family cases). **Every other file is identical to the list above**, which is the
measurement a packaging change adds no client behaviour: the one new spec loads the archive the
packager writes, and the two new manifest cases read the icon family it declares.

**Every figure in that list was re-measured again on 2026-11-12 at `surface-hierarchy`'s stage**,
and **three moved and seven did not** — the tier **99 → 106**, `popup.spec.ts` **9 → 13** and
`side-panel.spec.ts` **28 → 31**, with every other entry identical. **The re-measurement
before that was on 2026-10-28 at `fix/disabled-primary-fill`**, and it moved two of
its own — `popup.spec.ts` **8 → 9** and the tier **98 → 99** — **and the one before that was at
`extension-permissions-review`'s archive (2026-10-14)**, which moved `manifest.spec.ts`
**12 → 13** and the tier **97 → 98**. So **this list has now been re-measured at four stages
rather than transcribed**; the first
re-measurement was at `extension-clear-data`'s archive (2026-10-13)
from Playwright's own collection list rather than read off a file or carried forward from the
proposal's record, and it agrees — which is the outcome worth stating, because the same list
was wrong in two places two stages earlier.** The instrument is `playwright test --list
--reporter=json`, walked recursively and attributing each spec to its nearest enclosing `file`,
because a `describe` block does not carry one and a reader that assumed otherwise read **zero**
cases in nine of the ten files and one in the tenth. **`stats` in that same report is not the
count and must not be used for it: `--list` runs nothing, so it reports `expected: 0` and
`skipped: 106`** — a figure that looks like a total failure and is in fact the correct
description of a run that deliberately executed nothing.

**The per-file figures above were re-measured at `extension-clear-data`'s proposal (2026-10-13)
rather than carried forward, and two of them were wrong: `manifest.spec.ts` was recorded at **10**
where it holds **12**, and `side-panel.spec.ts` was absent from the list entirely** - although
`panel-verification-state` had already raised the tier to 89 and this file's own top block said so.
**Both are the recorded defect in its exact form: a count nobody re-ran is a count nobody
checked.** The correction is in the *current* list only; the historical chains beneath it are left
as the figures their own milestones recorded. **Counting `test(` at a line start does not measure
this tier at all**: it read `manifest.spec.ts` at **16**, because `test.beforeAll`,
`test.afterAll` and two `test.describe` lines are not cases, and summed the whole tier to **136
against a real 89**.

**`background-check.spec.ts`'s two are the first cases that observe a wake, and the second one
existed because the first could not measure what it claimed.** The first waits for **two** wakes and
counts provider requests across them, which is what turned *"reads no body"* into *"re-reads it
every wake"* - a shipped defect rather than a test gap. **The repair changed the instrument rather
than the threshold**: `recorded-provider.ts` now records `requestedAt` beside `requested`, and the
case requires the two requests to be **`INBOX_POLL_PROMPT_MS / 5`** apart. **A count cannot tell two
wakes listing once from one wake listing twice** - both produce the same log of URLs - so a case
named for a *per-wake* cost was measuring a *total*, and the gap is what makes the two
distinguishable. **The threshold is derived from the shared cadence rather than chosen here**, for
the reason this file has recorded about every hand-picked constant: a number picked in a spec is a
number picked to be large enough.

**And the eighth is the positive control for a precondition, and it earned its place on its first
block by catching a defect in the repair it was written to falsify.** `incoming-mail-notification`
made creating an address arm a 5 000 ms alarm, so a wake could add a listing to a case asserting an
**exact count** of provider requests. The repair was an isolation rather than a threshold -
`background-check.spec.ts` is where the alarm is the subject, so the other specs disarm it - because
raising a ceiling or relaxing an assertion is the recorded defect with a larger constant. **A disarm
that is only ever cleared can be deleted and nothing fails**, so this file gained a first case that
requires no alarm armed, arms one deliberately, reads it back, and requires a listing nobody asked
for.

**The thirty-run block meant to confirm that decision came back `passed=18 failed=12`,
`harness-error=0`, and every one of the twelve reds was that same case failing on its own
`toEqual([])` with an alarm armed** - against a pre-repair baseline of **one red in forty-six
attempts**, so the repair made the suite substantially worse rather than merely failing to hold.

**The mechanism is this file's own recorded lesson, one door over.** `Popup.tsx` renders the address
when `session.open()` publishes `ready`, which is **before** the press reaches `await
requestBackgroundAlarm()`. Waiting for the address therefore released the spec **while the arming was
still travelling to the worker**; the clear cleared nothing, and the worker armed a moment later. The
recorded lesson was *"waiting for the address to appear on the popup does not wait for the
`saveMailbox` write"* - **here it is worse, because what goes unwaited is the arming that *follows* the
write, and the popup never states on screen whether it has happened**, so no screen assertion can stand
in for it. The signal exists; it is in the platform, and only a spec reads it.

**A race is decided by which side is slower, so a race is decided by machine load.** That is why it
presented as a *rate* rather than as a failure, and why **counting runs found it where no single run
would have**. The repair is the **order**, not a threshold and not an abandonment:
`waitForTheArmingThenDisarm` reads the alarm back until it is armed and *then* clears, and reading the
arming **is** observing that the popup's request has been answered, because the arming is the last
thing that request does. `popup.spec.ts`'s negative-window case had the identical race and the same
repair; `in-page-create.spec.ts` needs only `clearArmedAlarms`, because delegated creation arms
**before** it answers.

**Measured after it: eight consecutive extension-tier runs and then thirty consecutive full-suite runs
- 38 green, 0 red, 0 harness-error**, at `website=40` and `extension=67` on every run, against the ~40%
red rate that preceded it. **Zero source files changed during the thirty**, so they are on the tree this
commit ships. See the change's `design.md` D16 and `tasks.md` 9.10.

**`in-page-fill.spec.ts`'s eight are the only cases in this repository that drive the popup, and
the way they do it was measured rather than chosen.** A real popup is a `chrome-extension://`
document in a surface Playwright has no `Page` for: `chrome.action.openPopup()` **adds no Page**
(measured), and a popup opened *as a tab* **is** its own active tab. So the file opens the built
`popup.html` as a second tab of the same window, **brings the fixture page to front** so the popup's
own `chrome.tabs.query({active:true, currentWindow:true})` names the page rather than the popup, and
then presses the control the way a person would. **That arrangement is a substitute for the real
docked popup and is recorded as one in `design.md` D10** - what it holds is the delivery, the answer,
the report and the page's own React state; what it does not hold is anything about how a real popup
window is presented, which no case in either tier could measure.

**And the eight include a request-count readback, because that is how `design.md` D9's defect was
found.** Reading a message, closing it, and reading it again must cost **one** provider request in
total; the case asserts the count across the close and the re-open, so a `close()` that shed the
reading would be caught here and not only in the unit tier.
**It has no `webServer` at all**, which is not an omission: it loads `apps/extension/dist`
as an unpacked extension through `chromium.launchPersistentContext`. **Two flags and an
absolute path are all it takes, and this was measured by getting it wrong four ways** —
`--load-extension` alone loads nothing, a **relative** path silently loads nothing,
`channel: "chromium"` alone loads nothing, and a headed window loads nothing either. **No
error message says any of this**, so `apps/extension/playwright.config.ts` exports one
`extensionFlags()` helper that every spec calls rather than each spelling them.
`--user-data-dir` must **not** also be passed as an argument alongside
`launchPersistentContext`'s first parameter.

**`in-page.spec.ts`'s 17 cases need a page, and it is served by Playwright's own router rather than
by a file server** — on a reserved `.invalid` origin, with the extension loaded on **every** request.
**That choice is a measured one about a real platform rule, not a simplification.** A content script
runs in the **isolated world**, so its `globalThis` is not the page's: the first version of the probe
read a page global and got `null` on every arm, *including one read before any insertion that should
have been the empty string*, and drew the exact inverse of the right conclusion. So the fixture
publishes React's state into the **document**, which is the one channel a content script and a page
genuinely share. **`StrictMode` is deliberately absent** — the probe measured each dispatched event
arriving *twice*, and using it would make the browser tier assert a doubled list with nothing to do
with the product.

**Two of the 17 are worth naming because they are evidence that was missing.** One requires the
content script to run on a **plain-http** page, because `content_scripts.matches` declares both
schemes and until this pass **every case ran over `https`** — half the declared reach was
unexercised. And one compares `host_permissions` against the origins the suite actually scripts,
derived from the recorded provider's own table rather than retyped, because **adding
`https://example.com/*` to the manifest used to leave every case green** while declaring reach no
shipped surface reaches.

**What it establishes.** That the shipped page, in real Chromium, reads real IndexedDB
through `createBrowserStorage()`, writes a created mailbox and reads it back **through
the platform's own API**, offers a stored address back only after the provider confirms
it, and — after a confirmed removal — leaves `indexedDB.databases()` empty, including a
store this build does not recognise. **And, since M7 slice 1, that every interactive
control the page offers is keyboard-reachable and shows a focus indicator whose resolved
outline — style, width, and colour — is present, non-zero, in the accent the token layer
declares, and **different from the same control unfocused**. That last clause is the one
that does the work: it is what makes a permanent outline fail, and therefore what stops a
ring the browser invented from satisfying a claim about a ring this product drew.

**And, since M7 slice 2, three things about motion.** That each entrance's
`animation-name`, `animation-duration` and `animation-timing-function` resolve to a
**declared token**; that under `prefers-reduced-motion: reduce` **no element carries an
animation at all** while the same sweep finds every one of them without the preference,
**without a reload**; and that **a row already on the page is the same DOM node through a
later poll** — element identity, read as a marker set on the node. That last one is **read while a
check is genuinely in flight**, waited for rather than timed: the marker is only read once the
page is observably in `checking`, with the ceiling taken from `INBOX_POLL_CEILING_MS` —
**imported from `packages/mailbox/src/cadence`**, not hand-picked, because a number chosen to
be large enough is the recorded defect with a bigger constant. `RecordedProviderOptions.listingGate`
is **a function of the one-based listing count** so a spec can hold one listing while answering
another, matching the `holdListing` gate `apps/web/src/Inbox.test.tsx` already used, and
`deferred()` moved into `recorded-provider.ts` so two specs cannot hold a listing open by two
different spellings. **The hold is a reliability measure and not the repair** — measured with
the rebuild defect applied and the hold removed, the suite still catches it in 4 runs of 4; what
catches it is the wait. The hold takes a flaky 2-of-3 read to a dependable one. See the change's
`design.md` D18 and D21.

**And, since M7 slice 3, thirteen cases about the page's composition** — and **one of them is
the most important assertion in the browser tier.** `sections.spec.ts` reads **Chromium's own
accessibility tree over CDP's `Accessibility.getFullAXTree`**, not a role query, because a role
query is the instrument that lied: **Testing Library maps `footer` to `contentinfo`
unconditionally, so the first version of this change shipped a `<footer>` inside `<main>` and
`App.test.tsx` passed.** Chromium reported **`sectionfooter` with zero `contentinfo` landmarks**
— zero, while jsdom said one. That is the **twenty-ninth** instance in this repository of a
substitute platform hiding a defect the real platform names, and the first one a change made
*after* `website-client` recorded the lesson.

So the footer is a sibling of `<main>`, and the file carries **the defect as its own negative
control**: it plants the nesting into the *running* page and requires the same reader to report
the landmark gone. Without that, a reader that answered `contentinfo` for any page at all would
satisfy every landmark assertion in the file.

The other twelve read the stated region order from the built DOM, resolve the accent on its
three surfaces from computed styles, require **no region to name a licence or a second
provider**, and sweep the **built** stylesheet for literals in the five categories.

**And one assertion there was a proxy until a mutation found it.** *"The brand mark is drawn by
the page"* asserted `page.locator("img").count() === 0`, which **survived** replacing the inline
`<path>` with `<image href="/mark.svg">`: an `<image>` inside an `<svg>` is not an `<img>`, and
the request was same-origin, which `recorded-provider.ts` `continue()`d **without recording it**.
The assertion is now the thing it names — the mark must *be* an inline `<svg>` drawing a
`<path>`, with no `<image>`/`<use>`, **and** the page must have requested **no image or font
file at all**, so a webfont is caught too. `ProviderTraffic` now carries **every** URL the page
requested whatever its origin. Both halves were falsified separately.

**And one case was inverted rather than added.** Slice 1 required the in-page client to **offer
nothing when this device holds no stored mailbox**, on the reasoning that a control which can act
on nothing is fake UI. Slice 2 made it act - the control now offers **creation**, delegated to the
service worker - so the requirement was superseded on that point and the case reads the opposite
way. **The supersession is recorded in the change's own delta rather than left for a reader to
infer**, because a case that flipped direction with no note attached is the same defect as a
requirement that quietly stopped applying.

**`in-page-create.spec.ts`'s 8 cases are about delegation, and the delegation is the whole point.**
A content script may not `fetch` a provider origin: measured on 2026-10-08 and recorded in
`docs/PROVIDERS.md` §4.4, its request obeys the **page's** CORS policy while the extension's
`host_permissions` do not reach it, and the service worker's request to the same URL succeeds. So
creation is delegated over `chrome.runtime` and **the provider is contacted from exactly one
context**, which the cases establish by counting origins rather than by asserting it in prose.

**Two findings in that file are platform behaviours that produce silence rather than an error.**
`context.route` **does** reach an extension's service worker, which is what makes delegated
creation verifiable offline at all - and this was the third probe taken before the design was
written, because the first two had already ruled out the alternatives. And **`route.fulfill`
bypasses the CORS check**: the fixture page's own cross-origin `fetch` to `api.mail.tm` came back
`200` with the recorded body. **That silently invalidated the case that was written for the refusal
arm** - the page *would* have been allowed to make the request itself, so that case kept passing
even with the delegation removed, which is the recorded shape of an assertion that cannot fail. The
arm is now staged with a real `Content-Security-Policy: connect-src 'self'` response header on the
fixture document, **plus a same-origin positive control**, because a policy that is only ever
observed to block proves nothing about whether it is the policy doing the blocking.

**And one case changed the harness, not the product.** A case that releases its account-creation
gate and returns leaves the worker still writing a mailbox after the **next** case has cleared
storage, so a later case reads a mailbox it did not create. **Every case that starts provider work
must finish it**, and closing the page does not fix it - the worker outlives the page. This is the
fifth recorded instance of a **precondition** defect in this repository, and the second found by
this change.

**And one more, found by a machine that had never run these cases, and it is the seventh.** The
`browser` job of run **`37876513503`** - on a **documentation-only** pull request, which is the part
that makes it a finding rather than an annoyance - failed `in-page-create.spec.ts`'s *"inserts
nothing into a field that acquired text, and records the address anyway"*, on
`expect(record).not.toBeNull()` with **`Received: null`**. Three separate promises were being read
as one: the field carries the typed text, the control reports nothing further, and **the device
holds the mailbox** - and only the first two had been waited for. **A single
`readStoredMailboxRecord(...)` is not a wait for the worker's `chrome.storage` write**, which is a
separate round trip from the insertion the assertion above it waits for, and this repository had
already recorded exactly that fact once - *"waiting for the address to appear on the popup does not
wait for the `saveMailbox` write, so specs poll the stored record instead"*. **The sibling case two
cases earlier already polled**; this one and two others in the same file did not. All three now
poll, which is why the repair is three sites rather than the one CI named - **a defect that shows up
at one site is evidence about the sites, not about the one.**

**The lesson is the same shape as every other precondition defect recorded here, and it is worth
stating plainly: the defect was latent in a merged tree, and thirty consecutive local runs did not
find it.** What found it was a slower machine, on a pull request that changed no code the case
reads. **And its number is the seventh against two different totals already in this file** - a
"fifth" and a "sixth" - so this entry follows the higher one and records the disagreement rather
than silently reconciling a history it did not write.

**`site-associations` added a twelfth and a thirteenth, and the first of the two is the same
defect wearing a different hat.** Its `records the mailbox it inserted, under this host`
**seeded** the association it then asserted: the seed made the controller offer that mailbox,
the press inserted it, and the assertion read back the value the seed had already written - so
mutation `B01`, which removes the write outright, left the case **green**. **It asserted that
the device *holds* an id while naming the claim that the device *records* an insertion, and
those are the same claim only when nothing put that id there first.** The repair seeds a
*neighbouring* host and asserts the key is **absent before the press**, because a poll that
starts satisfied passes immediately on a controller that never wrote anything.

**And the same change found that no unit case covered the write at all**, by the identical
mechanism: two cases read `held.saves`, and both were about *which* mailbox was chosen or
about a stale record being left alone, so their save assertion rode along on cases that would
pass without it. **A defect caught in the browser tier and nowhere else is a fact about the
tier, not about the suite** - which is the eighth *precondition* entry and, because this file
already carries a "fifth" and a "sixth", the number here follows the higher total.

**One limit case read the wrong document, and the platform rule that explains it was written
into its own comment first.** A mutation mirroring the insertion into `localStorage` left the
case green, because a `storage` event is delivered to *other* same-origin documents and never
to the one that made the write - so the listener sat on the page doing the inserting. The
case now installs listeners on **both** documents and reads the neighbour's. **A correct note
and an incorrect assertion are produced by the same mistake**, and only the mutation
separated them.

**And a second limit case asserted something the platform had already contradicted.** It
claimed `"chrome" in globalThis === false` for the page's world; **Chromium answered `true`**,
because an ordinary web page does get a `chrome` object carrying the long-deprecated
`loadTimes`, `csi` and `app` properties. **A platform global's presence is not its content.**
The case now requires the page to reach none of the three namespaces this product actually
uses - `storage`, `runtime` and `alarms` - which is the claim the isolation property really
makes. Three named namespaces rather than a wildcard, because a wildcard would be satisfied by
a *new* extension API appearing without anyone deciding the page should get it.

**And the change found a divergence no run could have — a suite green about a claim nothing
asserted**, which is a shape this file has recorded many times and for which it carries **no
running total**, so none is invented here. The delta's scenario *"The association cannot be read at
all"* was written before a line of the code was, and the code did not do it: both reads shared one
`Promise.all`, so **a failed *lookup* rejected the whole boot read**, which means "this device
cannot say what it holds", which means **offer nothing**. A device holding three mailboxes and one
broken preference offered a person no address.

**The requirement was right and the code was wrong, and the reason is that the two reads are not
the same kind of question.** The collection read decides *whether this device holds anything* — its
failure is what `readFailed` is for, because offering to create on a device whose contents are
unknown would offer a **second** mailbox. The lookup decides only *which* of the mailboxes it holds
this host was last used with, and a device that can say "here they are, newest first" and cannot
say "this host used one of them" is not in doubt about anything. The fix is one `.catch(() => null)`
at the call — **the only rejection in that file that is absorbed rather than remembered**, which is
why it says so — and a mutation widening it to the *collection* read is caught by the two cases
carrying the blocked-read arm, so the repair does not delete the rule it sits beside.

**And no unit case could have found it, because no unit case failed.** The scenario needed a case
whose *only* failure is the lookup, and the fake had one flag that failed **both** reads. A case
written against that flag would have asserted "offers nothing" and passed — against the buggy code
*and* against a correct one, because a correct implementation for the wrong reason looks identical
from here. `fakeRecords` gained `loadSiteRejects` for exactly that, and the reason is written on the
option: **one flag for both arms makes the second arm unreachable.**

**It was found by reading the delta against the code** — after twenty-one mutations and a green
`pnpm verify` had both passed against the tree. **Not** after the browser blocks: the first of those
was **aborted after three green runs**, because the divergence was found while it was still going
and a block measuring a tree that is about to change is not evidence about the tree that gets
committed. That is worth stating plainly, because **the instrument that finds this class of defect
is not a gate**; it is a reader comparing what was asked for with what was built, and no gate in
this repository substitutes for it.

**And reading the other delta found a second one — so the instrument is two for two here.** The
`spectre-storage` scenario said the collection's first entry **"SHALL be the mailbox the
single-mailbox contract reports as current"**. **Measured over the real `chrome.storage` adapters**
on a device that recorded two mailboxes through this build: `collection=["newest","older"]`,
`first="newest"`, **`single=null`** — the clause is false in the strongest way available, because
the singular key is never written now that every write moved onto `addMailbox`. It also names a
pairing **no adapter has**: the website's only adapter serves the singular record and has **no
collection adapter at all**. **So the pairing is amended away rather than implemented**, and the
reason it is not implemented is **one write and not two** — the same requirement forbids exactly
that two paragraphs above, and `chrome.storage` has no transaction that would make two writes
atomic. The newest *is* unambiguously the mailbox an insertion would use, which is the property the
clause was reaching for.

**And this change's own boundary rule falsified the reason the code gave for not merging.** The new
`extensionSingularWriteViolations` forbids every module in `apps/extension/src` from naming
`saveMailbox`, which means the singular record can only have been written by a build predating the
collection — it is **strictly older** than every member, by construction. `loadInsertableMailboxes`
said a merge would "call a newest-first order a fact about a list the two records were written in no
common order", and that is false: the order is known, and a merge would have been
`[...collection, singular]` deduplicated by id. **The decision stands on an honest reason instead —
nothing in this milestone can show a second entry** — and the note and the test comment carrying the
false one are corrected. **The cost is recorded rather than solved**, because solving it needs a
surface this milestone does not have: **a mailbox recorded before this build stops being insertable
once this device records another one.** That is now a scenario in the delta, so a promoted spec
carries it, and the existing case in `storage.test.ts` already covers it exactly — so **no new case
was written**, because a second case for an arm that already has one is how a suite grows a number
that reads as coverage.

**A rule's own reason can be wrong while its rule is right, and the two are repaired differently.**
The `chrome.ts` reader for one raw key also carried **its documentation block twice, verbatim** —
found by reading the file rather than by any check, and removed.

**And, in the same change, a rule had to be widened and the widening itself had to be falsified.**
`clientStorageApiViolations()` fired on `apps/extension/e2e/helpers/in-page-fixture.ts`, which
installs a `storage` listener *inside the fixture page* — the positive control for a claim about
the product being invisible to a page. **The fix is not a carve-out on `localStorage`,** because
that would permit the exact thing the requirement forbids, in shipped code, everywhere. It is an
exemption for **the browser tier's own directory**, read out of each suite's `testDir` by the
existing `browserSuites()` helper — so **an unparseable configuration yields a path no file is
under, and the rule reports**, the direction the sibling collection rule fails in. Two mutations
hold it: widened to "skip every file in a client", caught by the planted per-client probe; and its
prefix shortened by one segment so it covers the **parent** of every `testDir`, caught **only** by
the new control. **An exemption asserted from one side is a hole until it is asserted from the
other**, and the first assertion here — a probe inside `testDir` goes unreported — is satisfied by
exactly the mutation the second one catches.

**And, since M8, the extension's tier.** That the built `dist` loads as an unpacked
extension in a real Chromium; that **Chromium parses its manifest to the same host permissions
the file declares** — accepted, which is **not** the same as *granted*, and the difference is
stated in the case that reads it: every provider response here is fulfilled by the harness, so
**nothing in this tier exercises a grant**, and the only observable of one is a cross-origin
`fetch` succeeding, which is the quarantined M0 probe; that `chrome.storage` round-trips a
created mailbox back through the
platform's own API; that **fallback works** — Mail.tm answering 503, Guerrilla Mail serving
the mailbox, and the popup naming the provider that actually served it; that the popup
requests **no origin the tier did not script**; that the popup's stylesheet names **no colour,
radius, spacing step, type size or duration** in the **served** sheet; that a **user-asked**
inbox check reaches the provider and nothing polls on its own; that the service worker survived
a **30 000 ms** idle window; and that `chrome.alarms` stores every requested period unchanged.

**Three extension findings are worth carrying because each is a platform behaviour that
silently produces nothing.** Loading an unpacked extension needs `--load-extension=<ABS>` **and**
`--disable-extensions-except=<ABS>` together, with an absolute path; **every other combination
tried loads nothing and reports no error.** Waiting for the address to appear on the popup does
**not** wait for the `saveMailbox` write, so specs poll the stored record instead.
**`chrome.storage` survives a new browser context in the same profile**, so every spec must clear
it or inherit the previous one's mailbox.

**What it does not establish, and this list is the point:**

- **Nothing about the real clipboard.** `navigator.clipboard.writeText` in headless Chromium
  needs a permission this tier does not grant, so the clipboard outcome is verified on **jsdom
  with a stub**: that the page asks for the detected value unchanged, that it confirms exactly
  as the address control does, and that a refusal is reported rather than swallowed. A stub
  proves the page asked and reported; it proves **nothing about a real clipboard**, and
  `verification-actions` task **7.2** - *"copy a code with the real clipboard in a real
  browser"* - is **deliberately left unticked** for the reason 11.2 and 12.1 were. This is the
  same shape as the recorded `blocked-deleteDatabase` limit: one substrate corroborated, not a
  general licence.
- **Nothing about a verification link that arrived as bare text.** `packages/mail-parser`
  recovers anchors from **`<a href>` elements only** - measured this session, when a synthetic
  body carrying the destination as plain text rendered *"No verification link was found in this
  message"* on a message whose readable text plainly contained the URL. **A provider that
  delivered its verification destination as plain text would produce a message this product
  shows the URL for and reports no link for**, which is `mail-parsing`'s behaviour and out of
  M10 slice 1's scope; it is named in `fixtures.ts` and in the change's `design.md` D6 rather
  than left for someone to discover through the page. **This repository has never received
  verification mail from any service**, so there is no measurement of which shape real mail
  arrives in and the synthetic fixture must not be read as one.
- **Nothing about how the page looks.** The focus specs read a **computed style**, the
  contrast specs read **WCAG arithmetic**, and since slice 3 the composition specs read the
  **DOM**, a **computed style**, and **Chromium's accessibility tree**. None of those is a
  rendered pixel: no test in this repository reads a rendered pixel's **colour or position**,
  so whether a section is balanced, whether the grid reads as three columns, and whether the
  hero's hierarchy works are all **outside every gate here**. All of them are exact about what
  they measure and silent about whether the result is *good*, and no document in this
  repository claims otherwise. **A human opening the page is the only instrument for that,
  and it is `tasks.md` 11.2 — deliberately left unticked, because an agent opening the page is
  not the judgement the task asks for.**
- **Nothing about how the popup looks either, and this is the same fourth limit rather
  than a new one.** The extension's specs read the **built manifest**, the **DOM**, a
  **served stylesheet**, and an **accessibility-free** Chromium extension context. None of
  those is a rendered pixel, so **no test in either tier reads a rendered pixel's colour or
  position**, and `tasks.md` **12.1** — "load the extension in a real browser and look at it"
  — is **deliberately left unticked** in this change. An agent opening a popup is not the
  judgement the task asks for.
- **Nothing about a service worker's actual lifetime.** The measurement is a **bound**, not a
  figure: the worker was alive when the 30 000 ms window closed, so the termination point is
  unmeasured and no document here claims one. **The bound has since been widened from 30 000 ms to
  120 000 ms** by `alarms-packing-interval`, in a separate profile with **no alarm created during the
  idle phase** so the measurement is not reading a wake it caused itself. **It is still a bound, and
  it moved because the window did — not because the worker survived longer**, which is the only
  reading the evidence supports and the reason a longer window is not a longer lifetime.
  **The delegated creation path rests on that same
  bound** - a worker that has already been terminated is woken by the message, which is what MV3
  promises, and **nothing in this repository has observed that wake.** The round trip measured at
  idle gaps of 0, 5 and 35 seconds is a bound on latency, not a measurement of lifetime, and the
  ceiling the page waits is declared as a product choice **because no provider's creation latency
  was ever measured.**
- **Nothing about `notActedOn` end to end, and the reason is a platform rule rather than an
  oversight.** A content script always sends this extension's own recognised request, so no
  browser case can make the worker answer "this message was not one of mine" - the case would have
  to lie about the sender. **The reader half is unit-tested** (`create-mailbox.test.ts`), so the
  variant is exercised where it can be, and **the end-to-end half is recorded as deliberate
  non-coverage in the change's own spec** rather than left to look like coverage.
- ~~**Nothing about when `chrome.alarms` fires.**~~ **Closed 2026-10-10, and the answer
  was not the one the sentence assumed.** `alarms-packing-interval` measured it rather than
  reading it: **there is no packing on this substrate** — a 5 000 ms alarm fired 24 times in
  120 s at a mean spacing of 5 000 ms, and a 30 000 ms alarm 4 times at 29 996 ms, each
  measured alone. **The sentence above survived its own change and was therefore deleted
  rather than reworded, because what it called the open question no longer was one** — and
  because the measurement that answered it raised a *worse* question nobody had asked:
  **armed together, the two alarms starve one another and the 30 s one fires not at all.**
  So the limit is replaced rather than removed, and the replacement is narrower:
  **nothing about a packed extension, another engine, a machine under load, or whether
  starvation is permanent.** The instrument is `apps/extension/e2e/alarms-packing.mjs`,
  quarantined, run once per alarm via `--only`; `docs/PROVIDERS.md` §4.1.1 carries the full
  record and §5.2 carries what it still does not establish.
- **Nothing about a notification being *seen*, and the three ways this is narrower than "a
  notification appeared".** §4.5 measured the API and nothing past it: **the Chromium that
  measured it is headless and has no notification centre**, so `getAll()` holding an id is
  **registration** — which is exactly what separated the measurement's arms, and is a smaller
  fact than a person seeing one. **Nothing here is about a headed desktop**, where focus
  settings or a missing notification service could suppress a request this run accepted; and
  **nothing covers a platform that accepts a request and shows nothing**, which is the one case
  where a `null` callback would be the only available signal and this measurement cannot
  produce it. **So a wake can advance its seen-record on a notification nobody saw**, and that
  residual is named in the change's `design.md` rather than closed. The instrument is
  `apps/extension/e2e/notification-display.mjs`, quarantined beside the other two.
  **A consequence worth stating where a reader will meet it: `chrome.notifications.onError`
  does not exist on the Chromium measured** — a listener added to it throws before creating
  anything — so the only observed refusal is a `create` callback resolving `null`, **and a
  throw is treated identically**. That is a property of *this* Chromium and may not be cited
  as though the event does not exist everywhere.
- **Nothing about a live provider — in either tier.** Every provider response is a
  **recorded** one, imported by name from `packages/providers`, and any other origin is
  aborted **and reported by name**; the extension's tier additionally asserts that it
  **requests no origin it did not script**. `use it externally` remains unverified, and a
  stored mailbox has still never been reconciled against a live Guerrilla Mail session.
  **There are now two live calls in this repository and both are quarantined**, which
  makes the sentence this replaces false in the direction that matters: `live-host-permission.mjs`
  is no longer *the* one, because `side-panel-runtime.mjs` also reaches a real provider origin in
  one arm — establishing that an extension-hosted page **may** fetch a provider, the panel half of
  the question §4.4 answered *no* for a content script. **That request's body is never read**, and
  the arm's whole claim is whether the request was allowed. **There are now four quarantined probes
  and the assertion covering them is a list, not a per-probe rule** — that is
  what makes opting a fifth one out a matter of adding a name rather than writing a new test. **The
  same assertion now also checks that every probe's spelled `--load-extension` /
  `--disable-extensions-except` flags agree with `extensionFlags()`**, because a plain `.mjs`
  cannot import the TypeScript helper; **that duplication already existed and was unasserted before
  the second probe, and Chromium reports no error when an extension fails to load — it silently
  loads nothing.**
- **Nothing about a side panel a person would see, and nothing about a panel that could be *asked*
  whether it ran.** §4.6 measured the API and no further: `open()` resolved from a real click and
  the panel's document then executed and wrote its own report, **but the Chromium is headless and
  nothing in either tier reads a rendered pixel**, so *docked*, *opened* and *ran* are three
  measured facts and *visible* is none of them. **Playwright adds no `Page` for a docked panel at
  all** — the page count rose only by the launcher's own page — so the tier's usual instrument is
  simply unavailable here. **And one run in six failed to dock the panel at all, with no cause
  diagnosed**; the instrument reported that correctly (`MISS` arms, `answerable: false`, exit `1`)
  rather than passing, and a repeatability figure without a cause is a number rather than a
  finding. The substitute this repository uses — opening the panel document *as a tab* — **is a
  substitute and cannot answer the question it was built for**: a tab-hosted document is its own
  active tab, so it cannot test "which page am I beside". `apps/extension/e2e/side-panel-runtime.mjs`,
  quarantined beside the other three.
- **Nothing about how a real provider tolerates being polled.** The cadence assertions
  read the delay the scheduler was asked for; no live provider has been polled here.
- **Nothing about Firefox or WebKit.** One engine is configured, on purpose: adding a
  project per engine would turn "verified" into "verified somewhere" without adding
  evidence about the claim.
- **Nothing about a blocked `deleteDatabase`.** The suite does not produce that event, so
  the queued-removal semantics remain a `fake-indexeddb` measurement.
- **Nothing about how the in-page affordance looks inside a real third party's page — and this
  limit is larger than the usual one, because the surface under test is somebody else's CSS.**
  The 17 in-page cases read the **DOM**, a **resolved computed style**, the page's own
  `querySelectorAll`, and the **real React 19** state the field holds. None of those is a
  rendered pixel, and the fixture is **hostile by construction** — it links
  `button { display: none !important }` precisely so that "the page's styles do not reach the
  control" is not satisfied for free. That proves the shadow root **isolates**; it says nothing
  about whether the control reads as right, legible or un-ugly in a page nobody here designed.
  **`tasks.md` 10.1 — load the extension on a real site and look at it — is deliberately left
  unticked**, because an agent opening a page is not the judgement the task asks for.
- **Nothing about a real popup window, and the substitute that took its place is named rather
  than quietly used.** The seven `in-page-fill` cases open the built `popup.html` **as a tab** and
  bring the fixture page to front, because `chrome.action.openPopup()` **adds no Playwright Page**
  and a popup opened as a tab is its own active tab. What that measures is real: the delivery, the
  answer the page sent back, the report the popup rendered, and the fixture page's own React
  state. **What it does not measure is a person clicking the toolbar icon** — the docked surface,
  its width, and whether Chromium closes it when the person looks away are **all unmeasured**, and
  nothing in this repository claims otherwise.
- **Nothing about per-frame delivery, and the check that guards it cannot be reached from the
  browser tier at all.** `chrome.tabs.sendMessage` without a `frameId` is documented as reaching
  **every frame**; the mitigation is the content script's own refusal to fill when it is not the
  top-level document. **The manifest declares no `all_frames`**, so no content script exists in a
  subframe: a case built on a framed page would be satisfied by the script's **absence** rather
  than by the check, which is this repository's most-recorded defect wearing a new hat. **The
  check therefore lives in the unit tier, where a framed `window` is one line**, and the browser
  tier cannot falsify it.
- **Nothing about any browser other than the one that ran.** Chromium, on **one machine**
  (Windows 11) and on GitHub-hosted Linux runners. It is now repeatable — the `browser` job
  has run and **passed** in CI since run `37374154930` (2026-10-05) — but repeatability on
  one engine is not coverage of the others, and adding a project per engine would turn
  "verified" into "verified somewhere" without adding evidence about the claim.

**Two tool hazards, both of which produced a false green before being fixed.**

`pnpm.cmd` **cannot be spawned from Node** on this machine (`EINVAL spawnSync`). The
falsification harness invoked `pnpm` anyway, got empty output, and its logic read "no
failing titles" as **green** — reporting two mutations as uncaught when nothing had run.
It now invokes `node` directly and reports **`harness-error`** when an output contains
neither a passed nor a failed count. A check that did not run is not a check that passed.

`passWithNoTests` is **Vitest's option, not Playwright's**, and `tsc` rejected it with
`TS2769` when it was copied across. The property wanted is real and is Playwright's
default instead: it exits non-zero with `No tests found` when `testDir` matches nothing.

**Where the suite lives, and why that is not arbitrary.** It is in `apps/web/e2e/`
because **`tests/` is not typechecked** — it has no `tsconfig`, and `pnpm -r` covers
workspace members only — so a suite there would run while its types were never checked.
It also puts the specs under `apps/web/tsconfig.json`, which was widened to include
`e2e`, `vite.config.ts`, and `playwright.config.ts`.



### Verified project tool: M0 provider spike harness



Verified on `Windows 11 / Node.js v26.10.0 / pnpm 12.6.0` on 2026-10-01:



```bash

pnpm --dir tests/provider-spike install
pnpm --dir tests/provider-spike exec playwright install chromium
pnpm --dir tests/provider-spike spike:selftest
pnpm --dir tests/provider-spike spike
pnpm --dir tests/provider-spike spike:interactive

```



See `tests/provider-spike/README.md` for the harness contract and outcome
vocabulary, and `docs/PROVIDERS.md` for the findings a run produced.



These commands establish the measured behaviour of `api.mail.tm` and
`api.guerrillamail.com`, including the mailbox lifecycles, CORS reachability from
a real web page and a real MV3 extension context, advertised rate limits, and the
absence of any real-time transport. `spike:selftest` additionally establishes the
harness's own contract: the four outcome classes, that a failing probe never
aborts a run, and that both run artifacts are written.



Real external delivery **has** since been verified on both providers, in
`spike:interactive` run `2026-10-01T18-08-41-251Z`, where a maintainer-sent message
was observed on each live mailbox. A bare `spike` run still records both delivery
checks as `unverified`, because it has no sender and cannot observe inbound mail
unattended — that is the expected result, not a regression.

The non-interactive `spike` command does **not** by itself establish delivery,
long-run mailbox or session expiry, or any product behaviour, because no product
exists. Mail.tm's FAQ publishes a 7-day message retention and states a mailbox lasts
until deleted, but neither value appears in its API, and neither the retention nor
the lifetime was measured live. The spike is disposable and must never be imported
by an application.



Exit codes: `0` when no probe failed, `1` when at least one probe failed.
`unsupported` and `unverified` are findings, not failures, and never change the
exit code — but they are never reported as passes.



### Verified project tool: OpenSpec



Verified on `Windows 11` on 2026-10-01:



```bash

openspec --version                       # 1.13.2
openspec validate m0-provider-spike --strict
openspec status --change m0-provider-spike
```



See `openspec/` and `.agents/skills/openspec-*` for the workflow and artifact
format.



These commands establish that the active change's planning artifacts exist, are
internally consistent, and satisfy the schema's validation rules.



They do **not** establish that the implementation matches the change. Validation
is a static check over `proposal.md`, the spec delta, `design.md`, and
`tasks.md`. Only reading the implementation and the recorded run evidence
establishes that.

**One gotcha, verified 2026-10-02.** Between a change's sync stage and its
archive stage, the bare name matches both the change and the promoted spec, and
validation refuses to guess:

```bash

openspec validate shared-domain-model --strict
# Ambiguous item 'shared-domain-model' matches both a change and a spec.

openspec validate shared-domain-model --type change --strict   # Change ... is valid
openspec validate shared-domain-model --type spec --strict     # Specification ... is valid
openspec validate --specs --strict                             # all promoted specs
```

This window is expected rather than a fault; `openspec archive` closes it. Do not
respond by deleting the promoted spec to make the bare name resolve again.

**After archiving, `openspec validate <change> --type change --strict` fails — and the message
does not identify what went wrong.** Verified 2026-10-05 at M6 slice 3: it reported
*"Change must have at least one delta. No deltas found."* on an archived change whose deltas were
present, complete, and byte-identical to the promoted specs. **CORRECTED 2026-10-14 at `privacy-document`'s archive: the message reproduces after all, and
"did not reproduce" was a measurement of the wrong invocation.** Measured on this same OpenSpec
`1.13.2` across **five archived names and one name that never existed**:

| invocation | archived name | name that never existed |
| --- | --- | --- |
| `openspec validate <name>` | `Unknown item '<name>'. Did you mean: …` | `Unknown item '<name>'. Did you mean: …` |
| `openspec validate <name> --type change --strict` | **`No deltas found`** | **`No deltas found`** |

**So the older message was never a behaviour that came and went — it is what `--type change` reports
when the name resolves to nothing at all**, and the 2026-10-12 reading must have been taken on the
**bare** name, which reports `Unknown item`, and then generalised to the flagged form. **The
conclusion is unchanged and is now established on both invocations: neither can verify an archive.**
**And the `--type change` form is the more dangerous of the two**, because its message is a long,
specific, plausible-sounding complaint that the change *"must have at least one delta"*, naming a
missing `specs/` directory and offering a tip — **a diagnosis that reads as correct, for a name this
repository has never heard of.**

**An archived change name and a name that was never a change are indistinguishable to this command**,
which means **`openspec validate <archived-change>` cannot verify an archive and must not be cited as
evidence that one is intact.** It is a spelling check that happens to fail. **The 2026-10-12
measurement across six names stands and is retained** — `panel-mailbox-choice` and every other
archived change tried (`mailbox-adoption`, `side-panel-surface`, `incoming-mail-notification`) return
*"Unknown item"*, and so does a name that never existed — **it is simply the *bare* invocation that
was measured, and the correction above is what the flagged invocation does.** `openspec list` and
`openspec status` both report no active changes, which is the correct end state and **is** worth
something — unlike the per-change validate, they read the active set rather than guessing at a name's
kind.

The checks that still mean something **after** an archive are `openspec validate --specs
--strict` and a **byte-for-byte** comparison of each archived delta block against the
promoted spec — compare the *whole block*, not its title, because a hand-typed paraphrase
keeps the heading and loses the text. Re-run that comparison against the **archived
copies**: archiving is a move, and a move is the operation most likely to quietly drop a
file.

**Archive must run with `--skip-specs` when a sync stage already promoted the delta**,
or the requirements are applied twice. Verified at M4: the sync stage had already
written `openspec/specs/mail-parsing/spec.md`, so archive was run as

```bash

openspec archive mail-parsing-engine --skip-specs --yes

```

It reported `Task status: Complete`, moved the change to
`openspec/changes/archive/2026-10-02-mail-parsing-engine/` with its `.openspec.yaml`,
`proposal.md`, `design.md`, `tasks.md`, and its delta under `specs/`, and left
`openspec validate --specs --strict` at **6 passed, 0 failed**. `openspec status` then
reported `No active changes`, which is the correct end state for a completed milestone.

This establishes that the archive moved the change and did not corrupt the promoted
specs.

**Whether the archived delta and the promoted spec differ is a property of the
milestone, not a fixed rule — and the difference is a symptom of which artifact was
edited, not a property of archiving.**

Verified at **M4**: extracting everything from the first `### Requirement:` in each file
and comparing gave **9 requirements in both**, but **28 scenarios in the archived delta
against 31 in the promoted spec**. The three extra scenarios were the ones the
verification pass added, and they were written into the **promoted spec** at the sync
stage rather than back into the change's delta. A reader comparing the two would find a
gap there.

Verified at **M5 slice 3**, and it came out the other way: **6 requirements and 16
scenarios in both** for `mailbox-session`, **4 and 10** for `website-client` — every
delta title present in the promoted spec, checked mechanically rather than by reading.
The reason is that this repository's own rule says *"if implementation reveals a missing
or incorrect requirement, update the change instead of silently diverging"*, so slice 3's
task 6.2 required its two apply-stage amendments to be written **into the delta**, with
the reason attached, and they are there — `**Amendment, recorded during apply
(2026-10-03).**` inside two of its requirements. Nothing was left for the sync stage to
add, so there is no gap.

So the rule that generalizes is the opposite of the one M4's numbers suggest: **a gap
between the archived delta and the promoted spec means an amendment was recorded in the
wrong artifact.** `openspec/specs/` is the source of truth for what is required, and the
archived delta is the record of what the change asked for — and when a verification pass
strengthens the second, it must strengthen the *change*, or the archive will ship a
delta that understates its own milestone.



### Verified project tool: baseline syntax check



Verified on `Windows 11 / Node.js v26.10.0` on 2026-10-01:



```bash

node --check tests/provider-spike/src/run.mjs
node --check tests/provider-spike/src/probe-runner.mjs
node --check tests/provider-spike/src/probes/mailtm.mjs
node --check tests/provider-spike/src/probes/guerrilla.mjs
node --check tests/provider-spike/src/probes/browser.mjs
node --check tests/provider-spike/src/probes/delivery.mjs
node --check tests/provider-spike/src/probes/cors-headers.mjs
node --check tests/provider-spike/src/senders/smtp.mjs
node --check tests/provider-spike/src/report.mjs
node --check tests/provider-spike/src/selftest.mjs

```



These commands establish that every spike module parses as ESM.



They do **not** establish any behaviour, correctness, or provider fact.

They also do not cover the workspace. Since M1 the real gates are `pnpm typecheck`,
`pnpm lint`, `pnpm format:check`, `pnpm test`, and `pnpm build`; see the workspace
verification gates entry below. This block remains because the spike is outside the
workspace and is therefore not covered by them.



### Verified project tool: workspace verification gates

Verified on `Windows 11 / Node.js v26.10.0 / pnpm 12.6.0` on 2026-10-02, and
**re-verified after `.gitattributes` was added.** All exited `0` on an LF working
tree, which `.gitattributes` now enforces on every platform — see the third
limitation below, because this result was once false on Windows.



```bash

pnpm install
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm verify

```

These are the six commands the roadmap's M1 acceptance criteria name, plus
`pnpm verify`, which runs typecheck, lint, format check, test, and build in
sequence. All exited `0`.

Observed results, re-verified after the M4 verification repair, again after the
M5 slice 1 apply stage, again after its independent verification repairs (all on
2026-10-02), after the M5 slice 2 verification repairs, again after the M5 slice 3
verification repairs, again after the M5 slice 4 apply stage, and again after the
M6 slice 1 apply stage, again after the M6 slice 2 apply stage, and again after the
M6 slice 3 apply stage, again after the `browser-verification` apply stage, and again after
the M7 slice 1 apply stage and its verification-pass repair, again at M9 slice 1's
apply stage, and again at M9 slice 2's apply stage on **2026-10-08**:

```text
pnpm typecheck     8 of 8 workspace projects run tsc --noEmit
pnpm lint          exit 0
pnpm format:check  All matched files use Prettier code style
pnpm test          47 files, 845 tests passed
pnpm build         vite 7.3.6, dist emitted for BOTH clients
pnpm verify        exit 0
```

**`pnpm verify` was run three times at M9 slice 2's apply stage and all three were green - which is
recorded because the two reds at slice 1's stage are the reason the gate is run three times at all,
and a run's own output reports no history.** No red this time is a fact about this change's tree and
nothing else.

**`pnpm verify` was run six times at M9 slice 1's apply stage, and the two reds are named rather
than the sixth counted.** **The first was red, on two things, and neither was a flake.**
`format:check` failed
on the two files this change's falsification repairs had edited — a gate nobody had run between
two rounds of test edits — and `lint` reported **three `react-refresh/only-export-components`
warnings** on the in-page fixture, a file that had never been linted because it did not exist.
**The fourth was red again, on `format:check` alone**, for the same reason and on a file this
change had edited a third time — which is the point of running the gate rather than assuming it:
**the count of files Prettier rejects is not a fixed property of the change, it is a count of
edits made since Prettier last ran.** **A warning is not a failure, and `pnpm lint` still exited
`0`** on the first run, so that part is recorded as a fact
about a red gate rather than about a rule: the fixture is a **build entry point**, it has no
exports *because nothing imports it*, and the rule's premise — that a module is also a component
library — is not true of it. **The fix was a config block scoped to `e2e/fixtures/` by shape,
not a file-level suppression**, so a second entry-point fixture is covered by existing rather
than by remembering.

**`verification-actions` ran 9 deliberate violations and **all 9 were caught by the intended
assertion**, with `wrongcatch`, `green`, `nocompile`, `noop` and `harness-error` **all zero**,
restoration SHA-256 verified per mutated file, `dist/` rebuilt from the restored source, and the
instrument living outside the repository. **Eight of the nine are the eight `tasks.md` 6.1
names; the ninth was added, and the reason it was added is the finding.** The eight are the
copy control's name losing the code it copies, the clipboard being given a value other than
the detected one, the confirmation being shown on a **refused** write, a write happening on
**open** rather than on activation, `rel` dropped, `target` changed to `_self`, the host
removed from the anchor's text, and the control removed from one code but not the others.
**The ninth is `.link__anchor` removed from the `:focus-visible` list, and it is the only
mutation that reaches the browser tier's new file** - a green browser suite that no mutation
can turn red is the recorded shape of coverage that verifies nothing, and this slice ships a
new file in that tier.

**Two of the nine were also caught by a second assertion, and both are the same property
rather than a rival one**, which is the distinction this repository keeps drawing: the
open-not-on-activation mutation also fails *"forgets a copy result when the message is shown
again"*, because the effect fires again on the reopen and the clipboard takes a second write;
the one-control-not-two mutation also fails *"copies nothing when a message carrying codes is
opened"*, whose **positive control** requires two controls to be on screen before it presses
one. **A catcher naming another assertion about the same property is an attribution to
record; one naming an unrelated assertion is the real defect.**

**One mutation needed a line-anchored edit, because `target="_blank"` appears twice in
`MessageView.tsx`** - once as the attribute and once in the comment explaining why it is there
- and an unanchored replacement would have mutated the documentation alongside the code. **A
mutation that only partly applied has been filed as a survivor here before**, and a mutation
that also edits prose is not evidence about an assertion.

**`pnpm verify` was run three times at this stage and all three exited `0`** with
`PLAYWRIGHT_BROWSERS_PATH` pointed at an empty directory. **The two reds this repository has
recorded at this stage both appeared first, on different gates, and both were fixed rather
than counted**: `format:check` rejected **six** files - *"the count of files Prettier rejects
is not a fixed property of the change, it is a count of edits made since Prettier last ran"* -
and `lint` reported `MESSAGE_VIEW` **assigned but never used**, which is the shape a retired
boundary rule leaves behind and which is the reason that fixture is deleted rather than kept.
**`pnpm test:browser` was then run thirty consecutive times in three blocks of ten: 30 passed,
0 failed, 40 website and 56 extension cases on every run**, and the block script's tally and
its exit code come from the same variables, because the instrument before it printed its tally
and then fell off the end - so a **completed** block reported `exit 1` and an **aborted** one
reported the same.

**`in-page-fill` ran 24 deliberate violations across both tiers: 21 caught by the assertion each
was aimed at, 3 recorded as evidence rather than counted, with `wrongcatch`, `green`, `noop`,
`nocompile` and `harness-error` all zero** - restoration SHA-256 verified for every mutated file,
`dist/` rebuilt from the restored source, and the instrument living outside the repository.
**The three are the interesting half, and all three were read before being recorded rather than
being filed as holes.**

- **One was a broken mutant, and that is the recorded rule applied to itself**: a rewrite of the
  declaration's precedence (`declaresItself(element) && !identifiesACode(element)`) is
  *logically identical* - declared-and-unidentified returns `true` and everything else falls
  through to the same call - so the whole 22-case file stayed green and **green was the correct
  outcome**. **A survivor means "the assertion did not catch this", never "the assertion is too
  weak", until the mutant has been read and shown to be the thing it claims.**
- **Two were the same mutation at two tiers, and their green is the *designed* result.**
  `insert.ts` writes a value through the element's **prototype setter**, and that mechanism is held
  in `design.md` D6 rather than in a requirement - deliberately, because "a requirement naming one
  setter would fail any correct implementation that used a different one". Removing it leaves
  **23 unit cases green in jsdom and the browser case green in real Chromium against React 19**,
  where `element.value = code` followed by a dispatched bubbling `input` event *does* reach
  `onChange` and the component's state. **So the suite asserts the property the requirement names -
  the page's own code reads the value back - and not the mechanism, which is what D6 says should
  happen.** What is *not* claimed is that any other framework or React version behaves the same way;
  the setter is kept as the mechanism that reaches framework state, not on the strength of evidence
  that plain assignment fails somewhere, because this repository has none.

**And the first run of that harness produced eighteen `harness-error`s, which is the same
false-green-adjacent shape as `pnpm.cmd` failing to spawn - read here with the opposite verdict.**
The vitest invocation omitted `--reporter=json`, so the JSON report was never written and every
unit and boundary arm was classified `harness-error` - **and the console output of those same runs
was full of failing assertions naming the right cases.** Three arms came back `caught` anyway,
because those were browser arms reading a different file. **A defect caught in the browser tier and
nowhere else is a fact about the tier, not about the suite**, and the mirror of it is worse: a
harness that reports eighteen measured outcomes it did not measure, while the measurements it
supposed to be reporting are visible in its own scrollback.

**Two more instrument defects, and the first is the one worth carrying: a green browser arm whose
catcher is a *different* case from the one it ran.** W01 ran `-g "writes the code into the page's
own field"` and its catcher was the *asking* case; under that mutation the single-field case
correctly still passes, so the arm read green and said nothing. **Repaired by hand first** - the
mutation applied, both builds run, the asking case failing on `toHaveCount(1)` for the choice
control - **and only then corrected in the harness.** A suite green four times in ten has told us
nothing; an arm pointed at the wrong case has told us nothing *while looking rigorous*.

**And the boundary tier earned its place by failing on the shipped tree.** The probe arm reported
`message__from is rendered but no stylesheet selects it`, which was **not** caused by the probe:
`pnpm test tests/architecture` on the clean tree reproduced it. Two new class hooks in the popup's
new message list had no rule selecting them, and **no test in the repository would ever have said
so** - the rule that did is the one requiring every class hook a client renders to be styled.

**And the tree changed after that pass, which is a finding about the pass rather than about the
code.** Reading `fill.ts` against the repository's own idiom for a compiler-forced branch —
`provider-config.ts`'s `primaryProviderName`, which *handles* the unreachable case instead of
falling through — found that the single-candidate arm returned `{ kind: "filled" }` from **outside**
the `!== undefined` guard: a path that writes nothing and reports that it wrote something, and
`filled` is the only answer in the union that claims anything happened. **No mutation could have
found it**, because the branch is unreachable and a mutation of unreachable code proves nothing;
it was found by reading one file against another. The five arms whose mutated file is `fill.ts`
were re-run against the repaired tree and all five were caught as before — **a pass reporting
"twenty-four of twenty-four" without saying the tree moved afterwards would have been reporting a
property of a file that was no longer there.** See the change's `design.md` D12.

**`pnpm test:browser` was then run forty consecutive times in four blocks of ten, and the tally is
reported with the run that measured nothing rather than rounded to a clean forty: `passed=39
failed=0 harness-error=1`, at `website=40` and `extension=63` on every run that produced a
measurement.** The block instrument prints `HARNESS-ERROR` rather than `passed` when a run's output
carries fewer than two tier summary lines, and exits non-zero on that count, because
`pnpm test:browser` is `build && build:fixture && web tier && extension tier` — a run with **no**
tier summary never reached Playwright, so counting it would be counting a run that did not run.

**Two explanations were tried and both were false, which is why the third was a reproduction rather
than a reason.** *"The falsification pass had just rebuilt the extension"* was tested and did not
reproduce; *"two concurrent runs collide"* was tested at a twelve-second gap and did not reproduce
either. **Reproduced deliberately** — two `pnpm test:browser` runs started at the **same instant**,
and the loser printed `Error: Process from config.webServer was not able to start. Exit code: 1`
with zero tier summaries, because the website tier's `vite preview` runs with `--strictPort` and
cannot bind 4173 while the other run holds it. **A twelve-second gap is long enough to hide this,
because it lets the first run finish its build first** — so the first probe read `NOT reproduced`
and stopping there would have left the cause a shrug.

**And the two streams existed because of a mistake in this session rather than a flake in the
product.** Stopping a block of ten when `fill.ts` changed stopped the block *script* and not its
wrapper, so a second block series carried on against a tree that was being edited and re-measured
underneath it. **Its output — three red runs and two harness-errors — was discarded rather than
reconciled**, and those reds are now explained by the same port collision measured in the other
direction. `design.md` D13 records it in full. **A measurement taken while the tree is moving is not
a weak measurement; it is not a measurement.**

**And a fourth block was run against the exact tree being committed, which is the distinction
`site-associations` had to establish by hand and is here a timestamp bracket rather than an
assertion.** The block's fingerprint files are written at **04:50:33** and **04:59:12**, and **none of
the 413 source files under `apps/`, `packages/`, `tests/`, `openspec/`, `docs/` and the root
configuration has a write time inside that window** — the latest is **04:40:40**, ten minutes before
the block opened. **Ten runs, all green at 40 website and 63 extension, on the tree this commit
ships.**

**The instrument that established that was wrong twice before it measured anything, and both failures
are shapes this file has recorded before.** It first stamped into a directory that did not exist, so
`Set-Content` failed as a non-terminating error, the function still returned a count, and the
comparison read a file that had never been written — **printing `files that changed during the block:
1` beside a comparison that never happened, naming no file.** It then swept in
`apps/extension/test-results/`, the extension profiles Playwright writes on every run, so the same
comparison reported **2930 changed files**, every one produced by the measurement. **A fingerprint
that cannot tell a source file from an artefact the measurement itself creates reports a change
every time** — the same defect as a sweep matching nothing, in the direction where it looks busy
rather than vacuous. Both versions were discarded rather than repaired in place, because their output
was already wrong.

**`in-page-mailbox` ran 15 deliberate violations: 14 counted and caught by the assertion each was
aimed at, one recorded as evidence and not counted**, with restoration SHA-256 verified for every
mutated file, `dist/` rebuilt from the restored source, **and the instrument living outside the
repository** - a measuring script left in the root is something every future `pnpm lint` has an
opinion about, and `extension-preview`'s pass failed on exactly that. **The finding worth leading
with is the thirty-first recorded instance of an assertion narrower than the rule it documents, and
it is the sixth recorded *precondition* defect and the second this change authored.**

**Deleting the one-request guard inside `askForAnAddress` left the whole workspace green at 844 of
844.** The case carrying the requirement pressed the control twice with `HTMLElement.click()` - and
**`click()` respects `disabled`**, which is what `disabled` means on this platform, so neither press
ever reached the handler. **The requirement is that a provider is asked once; the evidence was that a
button is disabled; and only one of those is the claim.** The case's own comment asserted it would
also have caught a guard in the handler, and the mutation is what showed it would not. **A case now
reaches the handler by `dispatchEvent`, which bypasses activation behaviour, and reads the control's
own refusal first** so it cannot be satisfied by a button that never became disabled. It is the
*second* half and not a replacement: a dispatched event is not a press a person can make, and the
requirement is about a person.

**Three more results change how the table reads.** The unconfirmed label **cannot** be caught by
the assertion that imports it - `toHaveText(AFFORDANCE_UNCONFIRMED_LABEL)` reads the very constant
the mutation edits - so **only the sweep over the page's text can fail**, and a case carrying both a
literal assertion and a sweep is not redundant. The ceiling is held down **solely by the browser
case**, because every unit case advances timers by `IN_PAGE_CREATE_CEILING_MS` itself: **an
assertion that imports the value under test cannot fail when the value changes**, and pushing the
constant to twenty-four days leaves the unit tier green. And the hold gate, **predicted** to be a
reliability measure on the strength of `M7 slice 2`'s held listing, **is load-bearing for its case's
premise** - without it the answer arrives, the control is removed, and there is no second activation
to make. **A prediction that a mutation will not be caught is recorded as a prediction and corrected
when it is wrong, not kept because it was the newer claim.**

**And one entry was declared `nocompile` before it was run, and compiled.** An answer carrying an
extra field on a payload-free variant passes `tsc`, because the return position never sees an object
literal that excess-property checking would have caught - so **the type is not what keeps that
payload out, the assertion is.** The harness reports a declared outcome that turns out wrong as an
explicit `MISMATCH`, for the same reason it reports a mutation that did not compile as its own
class: **a mutation that cannot compile is not evidence about an assertion, and neither is a
prediction that one will.**

**The instrument was wrong five times before producing that table**, and three of the five were the
same defect. Every runner path was hardcoded to the repository root, which resolves for `vitest`
and `typescript` (both root dev dependencies) and **not** for `vite` or `playwright` (neither is
hoisted out of its workspace member by pnpm) - so the **final rebuild reported
`MODULE_NOT_FOUND` after all fifteen mutations had been applied and restored**, which is exactly the
shape of the recorded `archive-bytes` defect: a measurement of the instrument rather than of the
thing measured. Both are now resolved from the package that owns them, so a dependency bump cannot
break the instrument either. `vite` additionally publishes no `bin/` subpath, so its manifest is
resolved and the entry joined onto it. Two more were attributions: one mutation's declared catcher
was a **browser** case that two unit assertions already covered - **a `wrongcatch` naming an
assertion about the same property is an attribution to fix, one naming an unrelated assertion is the
real thing** - and another was that file's **control**, which was correctly unaffected by a mutation
making the reader permissive. **A control surviving a mutation is the control working.** The fifth
was found by a mechanism rather than by reading: with no declared catcher the Playwright `-g` fell
back to a pattern from an unrelated spec, so the recorded observation was a failure in a file the
mutation had nothing to do with. **A recorded observation about the wrong test is worse than none.**

**`pnpm verify` was run three times at this stage, all green, and `pnpm test:browser` thirty
consecutive times in three blocks of ten: 30 passed, 0 failed, 37 website and 44 extension cases on
every run.** **The 44 is `in-page-mailbox`'s figure and is kept because the 56 below is only readable
against it** - the extension's tier grew by twelve, all in `in-page-associations.spec.ts`.

**`pnpm test:browser` was run thirty consecutive times at `site-associations`'s stage, in three
blocks of ten: 30 passed, 0 failed, 37 website and 56 extension cases on every run** - and block 1 was
then run a **fourth** time, so **40 completed runs, all green**.

**And two blocks were abandoned, and the figure this paragraph used to carry for that was wrong.** It
said six discarded runs; the captured output of the two killed blocks shows **two and zero**. One was
stopped after 2 completed green runs, when reading the change's delta against its own code found a
requirement the implementation did not meet - **the browser tier cannot find that class of defect**,
because nothing about the product was broken, only what was asked for, so a green suite said nothing
either way. The other was stopped before its first run finished, when the README's limit list and a
stranded documentation block still needed changing. **Two, not six** - and a number written down
before the output was re-read is the reason it is corrected rather than quietly kept.

**Why a fourth block ran, which is the part that is easy to state wrongly.** Between the third block
and the fourth, **three documentation files changed and nothing else**: `AGENTS.md`, `design.md`,
`tasks.md`. That was established by a SHA-256 fingerprint over every tracked and untracked source
file rather than asserted, and it reports exactly those three paths and no source, test or
configuration file. **So 10 of the 40 runs are on the exact tree being committed, and 30 are on a tree
differing from it in three documentation files** - which is stated here rather than rounded to "all
40 on the shipped tree". The three are inert to both tiers and that was checked rather than assumed:
**no Vitest file and no browser spec reads `openspec/` or `AGENTS.md`**, every match in the tree is a
prose reference inside a comment, and neither build lists `AGENTS.md` as an input.

**The instrument was wrong first, and it is recorded because a tally and an exit code disagreed.**
The block script printed its tally and fell off the end, so a **completed** block reported
`exit 1` with no explanation - and so did an **aborted** one. Two different outcomes carrying one
number is the shape this file has recorded many times, in the other direction: a check that did not
run is not a check that passed. It now prints each run's `status` and `error` beside its case counts
and **exits on the tally it reported**, and **block 1 was then re-run under the corrected instrument
rather than credited from the run whose exit code nobody could read** - which is why all three blocks
are measured the same way, and why the re-run happened at all rather than the first block being
declared good enough.

**`pnpm test:browser` was run thirty consecutive times at `M9 slice 1`'s stage, in three blocks of
ten, counting failures: 30 passed, 0 failed, 36 cases on every run.** The precedent in this file is
one run in three failing on a weak precondition, and a first green run is a fact about one
execution - so
ten, and then ten more, because **the second block exists for a reason worth recording**: a
comment-only correction landed between the first two, and rather than reason about whether that
invalidated the first block, a second block was run from scratch. **The third block is on the tree
being committed, with one exception stated rather than smoothed over** — a comment in
`boundaries.test.ts` was corrected *during* it. **That file is a Vitest file and the browser tier
never reads it**, and the correction is a comment, so what was under test did not change; **but a
block described as frozen while a file moved underneath it is the same claim this file has retracted
twice**, so the exception is recorded rather than relied upon.

**`pnpm verify` was run three times at `extension-preview`'s apply stage, and "All exited `0`"
above is the third run, not the first.** That is worth recording because the two reds were real
and neither was a flake: the first failed **`format:check`** on three files committed earlier in
the same change without Prettier having been run over them - a gate nobody had run between two
commits - and the second failed **`lint`** on the falsification harness itself, four temporary
scripts in the repository root. **They were deleted rather than fixed**, on the grounds that a
measuring instrument is not a shipped file and a measuring instrument left in the root becomes
something every future `pnpm lint` has an opinion about.

**`pnpm build` emitting two lines is M8's, and it is the first time that block's property
has changed since it was written.** The build now emits `apps/web/dist` **and**
`apps/extension/dist`, because `apps/extension` joined the workspace. **A maintainer
reading the old figure would conclude the extension is not built**, so the line is corrected
here rather than left to look like a typo.

**And this file carried the *wrong* workspace-project count beside that correction, which is
only worth recording because it was measured rather than argued about.** Two paragraphs
claimed **9 of 9 workspace projects** and **8 → 9**. Measured 2026-10-09 by counting the
`typecheck$ tsc --noEmit` lines `pnpm -r --no-bail typecheck` prints: **8 of 8**, and the
eight are `packages/ui`, `packages/core`, `packages/storage`, `packages/providers`,
`packages/mail-parser`, `packages/mailbox`, `apps/web`, `apps/extension` — cross-checked
against the directories actually on disk. **Both counts were wrong in the same direction and
neither had ever been counted**, and the repository's own warning is the one that applies:
*the count of files Prettier rejects is a count of edits, and a count nobody re-ran is a
count nobody checked.* **`tests/architecture` is not one of the eight** — it has no
`tsconfig.json` and is therefore not a workspace member that type checks, which is the reason
a reader counting nine would find a tenth-eligible directory and no ninth project.

**And `pnpm verify` was run three times on this change, not once — twice green and once
`exit 1`, and the red one found something no test could.** The first run failed
`pnpm typecheck` on `packages/storage/src/chrome.test.ts`, which passed every unit test it
had: `createMailbox` derives `Mailbox.provider` from the credential discriminant, and the
fixture was also passing it explicitly. **Vitest does not typecheck**, which this file has
recorded twice; what is new here is the count moving on it — a fixture shape that fails
`tsc` while passing every assertion written against it.

**Below is `M7 slice 3`'s figure of 35 files and 694 tests, kept because the delta is only
readable against it.**

```text
pnpm test          35 files, 694 tests passed
pnpm build         vite 7.3.6, dist emitted
pnpm verify        exit 0
```

**694 is slice 2's figure and it is also slice 3's, and the second time it did not move is
worth stating.** Measured from `--reporter=json` grouped by project, slice 3 leaves `packages/core`
54, `packages/providers` 89, `packages/mail-parser` 149, `packages/mailbox` 155, `apps/web` 114,
`packages/storage` 44, `packages/ui` 38 and the architecture boundaries **51** — **every total
identical to the baseline it recorded before proposing.** Two reasons, and both are structural
rather than luck: **`pairs.test.ts` is table-driven, so declaring a new contrast pair adds no
test**, and slice 3 added **no unit test at all** — all thirteen new cases are in the browser tier,
because every claim the change makes is about the built page's structure.

**A task predicted the `packages/ui` count would rise and was wrong**, and it is corrected in
`tasks.md` in place rather than reinterpreted: a task that names a number and is wrong about it
is worse than one that does not name a number.


**The paragraphs above this one are slice 2's, kept because the deltas are only readable
against each other.** `691` was the figure at slice 1's verification-pass repair and `694`
was slice 2's, the difference being slice 2's two new mailbox tests and one new client test.
Slice 2's `pnpm verify` also exited `1` on its first run, on `format:check`, for a reason worth
recording: the Motion prose the generated design document carries quotes the roadmap's own word
as `*materialize/disappear*`, and Prettier normalises asterisk emphasis to underscore emphasis
— so the emitter wrote a region `format:check` rejected while the byte-identity assertion
forbade hand-correcting it. **Two gates disagreeing is only resolvable in the generator**, the
emitter now writes underscore emphasis, and `prettier --check .` is clean across the repository
with `packages/ui`'s **38** tests still passing. See that change's `design.md` D13.

**`pnpm test:browser` is deliberately absent from that block and has its own entry
below.** It is not run by `pnpm verify`, and listing it here would make the two claims
inconsistent: this block's property is that every gate in it runs with **no browser
installed**, and that was measured by pointing `PLAYWRIGHT_BROWSERS_PATH` at an empty
directory.

**One environment note, because `pnpm lint` failed to launch cleanly once and the
distinction matters.** On 2026-10-05 `pnpm lint` printed a PowerShell
`NativeCommandError` wrapper around `eslint .` while **exiting `0`**, and once exited
`-1` with no output. Running `node node_modules/eslint/bin/eslint.js .` directly
exited `0` with no findings, and `pnpm verify` — which runs lint in sequence — exited
`0` throughout. The exit code is the fact and the wrapper is PowerShell noise, but a
`-1` with no output is not a pass and was re-run rather than assumed.

These commands establish that the workspace is internally consistent: every
package and app type checks under the shared strict config, lints, is formatted,
passes its unit tests and the architecture boundary assertions, and that the
website builds.

They do **not** establish that any provider behaves as its adapter claims against
the **live** service. Every test in `packages/providers` runs from **recorded**
responses, so the suite proves this repository's mapping of a provider's wire format
and nothing about the provider's current behaviour. A provider renaming a field
would leave this suite green. Fixture refresh against `docs/PROVIDERS.md` is a
deliberate diff, not something CI does. The same limit applies to the client:
`apps/web`'s 114 tests render against a **stub provider** or a recording transport, so
they prove the page composes the abstraction correctly and say **nothing** about whether
a real browser reaches Guerrilla Mail successfully. **Nor has the polling cadence ever run
against a live provider**: `packages/mailbox`'s cadence assertions read the delay the
scheduler was asked for, and nothing in this repository has observed what a real provider
does when a real page polls it every five seconds.

**The four paragraphs this replaces are deleted rather than reworded, because each became
false the moment a real browser ran the page.** They said, in substance:
`createBrowserStorage()` is executed by **no test in the workspace**; `jsdom`'s lack of
IndexedDB leaves the real storage path with **no test at all**; the sequence a user's
browser actually takes — page boots, reads, creates, writes, then deletes the whole
database — **has never run anywhere in this repository**; and *a privacy control verified
only against a fake is the claim in this repository least entitled to confidence*. All
four were true through M6 slice 3 and all four are false now. The last was the most
important sentence this file held about its own work, and **its removal is the point of
the change rather than a loss of caution**.

**What replaced them, and what did not.** The browser tier now runs that exact sequence in
**Chromium**: boot reads real IndexedDB through `createBrowserStorage()`, a created mailbox
is written and read back **through the platform's own API** rather than through the
adapter, and removal leaves `indexedDB.databases()` empty. **It found a real defect on its
first run** — `records=1 claimsStored=0 offersRemoval=0`, the removal control never
offered — which is the strongest evidence in this repository that the hole was a hole, and
the reason 44 storage tests were never going to find it.

**Three limits survive, and none of them is the one that closed:**

- **No stored mailbox has ever been reconciled against a live Guerrilla Mail session.**
  Still true. The tier serves **recorded** provider responses, so it reconciles against a
  recording. This is what `use it externally` would close and it remains open.
- **The blocked-`deleteDatabase` semantics remain a `fake-indexeddb` measurement.** Still
  true. `packages/storage`'s 30 adapter tests drive real `onblocked` events from a real
  held-open connection and establish the adapter's behaviour and the queued semantics
  recorded above; the browser tier does not produce that event, so it does not corroborate
  them. **One** behaviour was now checked against both substrates and the two **agreed** —
  that removal takes the whole database rather than one key. That is a fact about that
  behaviour and **not a general licence** for the fake.
- **The browser tier is repeatable in CI, and it went red on this change.** It has executed
  and **passed** since run `37374154930` (2026-10-05), most recently `37426170806` on `main`.
  Run `37439940701` (2026-10-06, PR #63) is the **first run carrying this change's specs**,
  and it was **red**: `verify` green, `spike self-test` green, **`browser` failed** with 10
  of 11 specs passing. The failure was a defect **in a spec of this change's own** — the
  traversal enumerated the focusable set filtered by `getClientRects()` while its readers
  indexed the unfiltered list, so a control with no layout box shifted every later reading
  and truncated the tail. It did not reproduce locally across repeated runs. Repaired,
  mutation-falsified, and passing locally — and then **run `37442961830` carried the repair
  and came back green** on a GitHub-hosted Linux runner: `verify`, `spike self-test` and
  `browser` all SUCCESS.

  **And that green run was luck, which is the part worth keeping.** Run `37446193779`, on the
  next commit, was **red again** — this time on the drift reporter the repair itself added,
  firing correctly: the page's control set gained the inbox row *after* the walk had begun,
  because `ready` renders a few hundred milliseconds before the row has a layout box and a
  walk of Tab presses is long enough to fall inside that window. **It reproduces locally
  about one run in three**, so the green above was a fact about one execution rather than a
  property of the suite, and the sentence it replaced — *the repair is verified in CI* — was
  broader than the evidence. **A passing run reports no history, so nothing in its own output
  could have said otherwise; the only instrument that could catch this is re-running.**
  The fix is a precondition the spec now establishes rather than assumes: wait until the
  control list has **held for five consecutive 100ms reads**, or throw reporting what it last
  saw. **The first version of that wait required two agreeing reads and its own positive
  control caught it** — a control that gains a box 150ms in is missed by a 200ms window, so
  two agreeing reads is a delay with a comparison in it, not a precondition. The post-walk
  drift assertion is **unchanged**: the wait is a precondition, the drift check is the
  property, and neither substitutes for the other. **10 consecutive local runs, 12 passed, 0
  failed**, against roughly one in three failing before. See `design.md` D16.

  **And slice 2's Apply run was green on its first attempt, which is the other half of the
  same record.** Run `37479366534` (2026-10-06, PR **#68**) carried `motion-and-reduced-motion`'s
  nine new specs and all three jobs passed — `verify` 49s, `spike self-test` 31s, `browser`
  **59s**. **This is recorded because it runs against the pattern above, not as a reversal of
  it**: the two reds were a defect in a spec and a weak precondition, and slice 2's apply stage
  **authored two of its own and caught both before the push**. A first CI run that is green is
  a fact about one execution and says nothing about repeatability — **slice 1's first run
  carrying its specs was red twice**, and its tenth local run was the evidence, not its green
  one. Neither green run reads a rendered pixel: `verify` is a browser-free tier and `browser`
  reads computed styles, element identity, and real IndexedDB. The sync run `37498430362`
  (PR **#69**) passed the same three jobs.

  **And slice 4's Apply run was green on its first attempt too — and this one had a falsification
  pass behind it, which is the difference worth recording.** Runs `37596230069` (Apply, PR
  **#80**), `37597429311` (sync, PR **#81**) and `37598252464` (archive, PR **#82**) all passed all
  three jobs on the first attempt, and **all three carried the same 37 website cases** — so this is
  three executions of one suite on two runners, which is the most repeatability evidence this
  repository holds about any browser change.
  **It is recorded against the same pattern rather than as a reversal of it**: a first CI run that
  is green is a fact about one execution, slice 1's was red twice for three separate reasons, and
  **the only instrument that has ever distinguished the two is re-running** — which is why this
  paragraph names three runs instead of one.
  What is different is
  where the work happened — slice 4's browser cases were authored, mutation-tested to 16 of 18
  caught, and had **two whole-page assertions found false by their own change before the push**,
  which is why `Accessibility.queryAXTree` exists and why both rescoped sweeps ship a negative
  control. **The three new cases read a served stylesheet, a built DOM, and Chromium's
  accessibility tree at one region's own node, and none of them is a rendered pixel**, so the same
  fourth limit applies unchanged.

  **This is the strongest evidence yet for the two-tier split.** `pnpm verify` was green
  throughout, on this machine, on the commit that carried the defect — **689** unit tests
  and 51 boundary assertions, all passing, while a spec `pnpm verify` never reads held a bug.
  (691 is the current count; 689 is what that commit actually ran.)

**M7 slice 1 added a fourth limit to that list, and it is the only one about
appearance.** `packages/ui`'s 38 tests and the six focus specs between them establish
that **every declared colour pair meets its declared threshold in both schemes** and that
**every control is reachable with a resolved outline this product drew**. Neither reads a
rendered pixel. **So "the styling is verified" would be a false summary of both**, and
`docs/DESIGN_SYSTEM.md` carries the same list in full rather than letting a reader infer
coverage from the word "verified". This is a different shape from the other three limits:
those are about a **platform** never being reached (a live provider, another engine, a real
blocked `deleteDatabase`), and this one is about a **judgement** never being made by a
machine. A human opening the page is the only instrument for it, and building one is M7
slice 3's subject, not a missing test.

**The change's own falsification record, because a count of caught mutations proves
nothing without what they were.** **29 of 29 deliberate violations were caught by the
*intended* assertion, with restoration verified by SHA-256**, across both tiers. Six
results are worth keeping:

- **Deleting the `:focus-visible` rule left the focus specs green.** They asserted an
  indicator was present and not `none`, and with the product's own rule gone Chromium's
  user-agent stylesheet supplies `outline: auto`, which passes. That is the **twenty-second
  recorded instance of an assertion narrower than the rule it documented** — and, unlike the
  previous twenty-one, this one was authored *and caught* by the change that introduced it.
  The specs now assert `expect.soft(focused.style).not.toBe("auto")`, with the reasoning
  recorded beside the assertion rather than in a changelog nobody reads.
- **A hand-edited generated artefact and a changed generator are different mutations and
  need different attributions.** `packages/ui` has two projections of `tokens.ts` —
  `tokens.css` and the tables in `docs/DESIGN_SYSTEM.md` — and each has its own
  byte-identity assertion. Proving only that changing the *source* breaks something would
  not distinguish a test reading `tokens.ts` from one reading the other file.
- **The harness itself produced a false green twice, and both were repaired rather than
  explained.** A `to` that is an **array of lines** was read as an array of separate
  edits, so one mutation reported seventeen `noop`s and then a `green` — a mutation
  recorded as surviving because its own text had failed to apply. And a mutation using a
  line-anchored edit missed a fourth `.inbox-row` selector inside a `@media` block, so the
  tree was only partly mutated and the result was reported as green. A missing edit site
  now records `noop` **and skips the run**, and the three shapes of `to` are told apart by
  element type.
- **The repair for the CI defect was green three times before it could fail, and that is
  the twenty-third instance.** The traversal's defect was two places disagreeing about
  which element an index addresses. Fixing it — one function deciding what counts — passed
  the suite when the split was **reintroduced**, because nothing on the shipped page is
  unrenderable. Planting a probe **after** the walk changed nothing; planting it by
  **appending** changed nothing, because a probe after every control shifts nothing; and
  **prepending** it still passed, because the enumeration's *names* were right while its
  *outlines* came from the wrong element, and a wrong control's outline still looks focused
  or unfocused. What finally made it falsifiable was asserting the invariant that was
  actually violated: a reading's name is read from the element its outline was read from,
  so `focus.unfocused.name === focus.name` holds only if the two agree. **A property no
  mutation can break is not a property**, and three greens in a row is what finding that out
  costs when the assertion is aimed at the file instead of at the property.
- **The twenty-fourth and twenty-fifth instances were both *preconditions* rather than
  assertions, which is the shape worth carrying forward.** A precondition decides *when* to
  start measuring, so a weak one does not fail — it measures the wrong thing and passes.
  The first (recorded above) asserted the enumeration and the readers agreed about which
  element an index addressed. The second was the settle wait the second red run forced: it
  required **two agreeing reads 100ms apart**, and its own positive control — a control that
  gains a layout box 150ms in — failed it, because 200ms of agreement is a delay with a
  comparison in it rather than a precondition. **Both were authored and caught inside this
  change.** The checks most likely to be too weak are the ones that decide when to measure.

**M7 slice 2 (`motion-and-reduced-motion`) ran 16 deliberate violations: 15 counted and caught
by the intended assertion, restoration verified by SHA-256 for every mutated file, and a
sixteenth recorded as evidence rather than counted.** Its own count is unremarkable; what it
found was not, and four results are worth carrying:

- **The twenty-sixth instance, and the third recorded *precondition* — and this one the
  slice authored, caught, and repaired itself.** (Two more followed: the fix's ceiling, which
  was red 6 times in 10, is the twenty-seventh and twenty-eighth. All four are preconditions.)
  The browser test carrying D11's claim
  ("a row already on the page is not re-materialised by a later poll") **passed on a build
  that rebuilt the row on every poll.** It waited for the recorded handler to be *asked* for a
  second listing, and `recorded-provider.ts` pushes onto `served` *before* `route.fulfill`, so
  the marker was read while the page had not yet published `checking` — that is, **before the
  defect existed**. The repair holds the listing open, which required making
  `RecordedProviderOptions.listingGate` **a function of the one-based listing count**
  (`storage.spec.ts` holds the first, `motion.spec.ts` the second — one promise cannot do both)
  and moving `deferred()` into `recorded-provider.ts` so two specs cannot hold a listing open by
  two spellings. **The gate is self-policing**: the test *requires* the re-checking sentence to
  become visible before reading the marker, so a gate that stopped working fails the wait rather
  than passing a reading taken at an arbitrary moment. Two mutations hold that down — the gate
  removed, and the gate holding the wrong listing — and both are caught by this test's own title.
- **A mutation the test this change *named* for it caught in only 4 of 5 runs.** Collapsing
  `CheckingInbox` into `EmptyInbox` — so a mailbox nobody has looked at reports "no mail has
  arrived" — is invisible to *any* assertion on what is on the page, because `notStarted` and an
  empty `checking` **render the same component by design** (`Inbox.tsx` says so: they are the
  same fact, so they say the same words). Measured over five runs: the catcher that **never
  missed** is *keeps the address on screen while the inbox is still being checked*; the named one
  missed once. **The mutation record now leads with the catcher that never missed**, because an
  attribution naming a test that catches a defect four times in five will one day report a green
  as a catch.
- **The harness itself was wrong before the tests were, and it was wrong the same way as
  everything else in this list.** It counted with `/(\d+)\s+passed/` matched anywhere in the
  output, and Vitest prints `Test Files  5 passed (5)` immediately above `Tests  114 passed
  (114)` — so it reported **five tests** for every `apps/web` run and for every `packages/ui`
  run, the same file count and the same wrong answer. It did not manufacture a false green,
  because the failed count came from the same pattern and a failing run prints its own summary,
  but **an instrument that answers confidently and wrongly is worse than one that declines to
  answer.** Counts are now read off Vitest's own `Tests` line, and a run with no summary line is
  `harness-error`. A second defect in the same function: `compileSignals` carried a `|nocompile`
  alternative, so any output containing that *word* read as "the runner never collected a test".
- **The fix's ceiling was red in 6 of 10 consecutive full-suite runs, and the cause was
  arithmetic.** The repair above replaced a poll that carried an explicit 30-second ceiling
  with a web-first assertion on Playwright's **5-second default** — and the session schedules
  its *second* check `INBOX_POLL_PROMPT_MS`, **5 000ms**, after the first. The wait and the
  poll were the same length. The four green runs were luck, and **a suite green four times in
  ten has told us nothing**, which is why task 8.2 asks for ten rather than one. The fix is to
  import `INBOX_POLL_CEILING_MS` from `packages/mailbox/src/cadence` rather than pick a number
  big enough: a hand-picked constant is the recorded defect with a larger number, and it drifts
  the first time the cadence changes. **That is the twenty-eighth instance, and the fourth
  precondition — of which three were authored by the change that found them.**
- **The obvious inference about the held listing was wrong twice in one session, and both
  corrections came from measuring rather than from reasoning.** Removing the hold is caught in
  **2 of 3** runs, which reads like "the hold is load-bearing". It is not: applying the
  rebuild defect *and* removing the hold together is caught in **4 runs of 4**, so **the wait
  for the `checking` state is what catches the defect and the hold only makes the wait
  dependable**. A first draft of the design record credited the hold with the repair, and a
  first draft of the experiment script printed its conclusion with the two branches swapped.
  Because removing a hold is a *mechanism* mutation rather than a forbidden defect, it is
  **recorded as evidence and not counted** — the same treatment a branch no assertion can
  reach gets, and reporting 16 of 16 would have meant something weaker than it appeared to.

**M7 slice 3 (`website-sections`) ran 22 deliberate violations: 22 of 22 caught by the intended
assertion**, with `wrongcatch`, `green`, `nocompile`, `noop` and `harness-error` **all zero**,
restoration SHA-256 verified for every mutated file, and `dist/` rebuilt from the restored
source. **Every one of the thirteen new tests is in the browser tier and `pnpm test` did not move
at all** — 694 in 35 files, `apps/web` 114, `packages/ui` 38, boundaries 51, every total
identical to the baseline. **`pairs.test.ts` is table-driven, so a new pair adds no test**, which
is a task that predicted the count would rise and was wrong; it is corrected in place rather
than reinterpreted.

**Six defects in the falsification *harness*, and the second is the one worth carrying.**

- **The worst: a failed build fell through into the Playwright run and was overwritten with
  `green`.** Two mutations did not compile, the browser was served the previous `dist/`, the
  intended test passed, and both were filed as survivors — **when neither mutation had ever
  run.** The detail line said *"the build failed, so the mutation never reached the browser"*
  while the tally beside it said the mutation survived: **evidence against the number printed in
  the same breath as the evidence for it**, which is the shape a reader is most likely to
  believe. The guard is now structural — no build, no run, and the outcome is `nocompile`.
- **Restoring a source file is not restoring what the browser serves.** Restoration is
  SHA-verified per file and every file *was* genuinely restored, while `dist/` still held the
  last mutation — built **two seconds before** the restore. **No SHA covers a build artefact, and
  the state outlives the run**: the next person gets a red suite against a defect nobody wrote,
  with a clean tree to explain it. The loop now rebuilds at the end and reports a failed
  rebuild rather than exiting quietly.
- **The unit tier's failing "titles" were file paths.** `/FAIL\s+(\S+)/` captures the path and
  nothing else, so a `expect` naming a test **title** could never match and a working assertion
  was reported as a `wrongcatch`. Three expectations had only ever matched because they named
  files. The whole line is captured now, and every failing case is written into the record so an
  attribution can be read rather than trusted.
- **An assertion this change wrote was a duplicate of one that already existed.** A mutation
  appeared to show `packages/ui` had no guard requiring every colour to be accounted for. It did
  — *"accounts for every colour token between the three lists"*. **The mutation that appeared to
  demonstrate the gap did not compile**, so the harness read it as green and filed a survivor,
  and the conclusion drawn from it was wrong in the most expensive direction available. The
  duplicate was deleted and the count stayed at 38. **A mutation that cannot compile is not
  evidence about an assertion.**
- **Three "survivors" were broken mutants, and one was an edit that added the defect without
  removing the correct code** — S03 produced *two* `<PageFooter />` elements, one misplaced and
  one still correct, so `contentinfo` was legitimately still 1. Another selected
  `.region--alert`, a class `LocalData` does not render, so it matched nothing. **A survivor means
  "the assertion did not catch this", never "the assertion is too weak", until the mutant has
  been read and shown to be the thing it claims.**
- **The one real coverage gap, and it was a proxy.** `"the brand mark is drawn by the page"`
  asserted an `<img>` count of zero, which an `<image>` inside an `<svg>` satisfies. Fixed on
  both sides, above. **And the existing boundary rule caught three class hooks** — `product`,
  `section--steps`, `section--reasons` — rendered with nothing in `styles.css` matching them,
  two of them invented so two sibling sections would look symmetric in markup. **They were
  deleted, not styled**: `data-region` is the hook those sections are identified by, and a hero
  needs no rule of its own to be first on the page.

**D10's premise was measured false rather than assumed.** It named the browser suite's
control-set precondition as the thing most at risk, on the theory that new sections add controls.
**They add none** — the three new regions contain no interactive element, and the only control
this change restyles already existed. `focus.spec.ts`'s walk, its settle precondition and its
six cases are therefore unchanged.

**One deliberate non-coverage, recorded rather than left to look like coverage.** The scenario
*"a new message arrives, so that row materialises"* is **not coverable with recorded
fixtures**, because the handler serves the same listing on every poll and no new row can ever
appear. The other half of the requirement — an existing row is *not* re-materialised — is
covered, in both tiers. This is stated in the spec's module doc so a reader counting scenarios
does not read the missing one as an oversight.

**`pnpm test` and `pnpm typecheck` catch different defects, and this repository has
now been bitten by that in both directions.** Vitest does not typecheck, so a
`SpectreError` fixture missing a required `cause` left the suite green at 469/469
while `pnpm typecheck` exited 1 — and tasks were ticked in the meantime. Conversely,
`tsc` cannot see a vacuous assertion, a rule narrower than its documented rule, or a
comment describing behaviour that is not there. **Neither gate is a substitute for
the other, and "the tests pass" is not a claim about the types.**

Four specific limitations worth not misreading:

- **`pnpm build` compiles both clients and emits nothing for the shared packages.**
  They are consumed as TypeScript source, so there is nothing to emit for them.
  Package correctness is established by `pnpm typecheck`, which is a separate gate.
  Do not read a successful `pnpm build` as "the packages compiled".
- **`pnpm test` is non-vacuous by construction, and that was verified.** Each of
  the M1 assertions was proven able to fail by deliberately introducing the
  violation and observing a non-zero exit: a package importing an app, a provider
  field name under `apps/`, a provider adapter identifier outside
  `packages/providers`, a workspace reference to the spike, and the spike added as
  a workspace member. A run with the test directory removed was also confirmed to
  exit `1`, because `passWithNoTests` is off. The M1 independent verification
  pass then found that two of those assertions were **narrower than the rule they
  claimed to enforce**, and widened them: the import rule had missed dynamic
  `import("…")` and bare side-effect `import "…"`, and the adapter rule had been
  scoped to `packages/` and `apps/` so a root-level or `tests/` module could name
  an adapter freely. Both widened cases were then proven to fail. An assertion that
  passes for the wrong reason is not a passing assertion.
- **The count reached 44 boundary assertions at M5 slice 1, which added seven, and its
  independent verification pass found five defects in them.** (44 is that milestone's
  figure; the current one is **47**, below.) The
  adapter-confinement rule was **re-scoped**, which is the first recorded instance of
  an assertion being *broader* than its documented rule rather than narrower: it also
  forbade `createProviderManager` and `createFetchTransport` outside
  `packages/providers`, which left `MailProvider` and `ProviderManager` with no way
  to be instantiated outside the package declaring them. The rule now separates two
  entitlements — naming an *adapter* (a client's `provider-config.ts`, plus test
  files) and naming the *composition seam* (that module and `transport.ts`) — and
  **strips comments before matching**, because it had been reading raw text and fired
  on `packages/mailbox`'s own explanation of what it deliberately does not do. That is
  the **third** time a check here has fired on its own documentation; it was fixed by
  stripping comments, not by rewording the prose until the rule went quiet. New rules:
  no framework import in `packages/mailbox`, no storage/cookie/URL API in it, no markup
  escape hatch under `apps/`, and an assertion that **every** shipped test is
  **collected** rather than silently skipped.

  **The verification pass then found that three of those new rules were wrong on
  arrival**, which is why the seven became nine, and why the record matters more than
  the count:

  - The framework rule **matched only three of four import forms**, missing a bare
    side-effect `import "react";` — so its single control, which used the form the
    author happened to pick, passed while the gap was open. That is the **fifteenth**
    recorded instance of a check narrower than its rule and the **fourth** in this one
    change. Fixed with a control **per form** plus a negative control.
  - The collection rule resolved `apps/` only. Deleting the package glob dropped the
    suite from 365 tests to 40 with a **green exit** — `passWithNoTests: false` did not
    help, because three files still ran. A rule named for the client's tests that
    checked only the client's tests reads as general and is not.
  - The framework rule claimed the compiler blocked `navigator`. **It does not.**
    Measured name by name: `window`, `document`, and `location` are rejected;
    `navigator`, `localStorage`, and `sessionStorage` compile, and Node v26.10.0
    *defines* `navigator` and `sessionStorage` at runtime. So the storage rule is the
    **only** thing holding the storage half, and it says so. Five documents carried the
    false claim and were corrected.
  - Two more: a **dead allowance** naming `packages/mailbox` for a seam it never calls
    (removed, since a list nothing exercises cannot fail), and `expectedPackages`
    omitting `mailbox` while being named for the roadmap's list.
- **M5 slice 4 added five more, and one assertion in the client suite that shipped
  with a defect found by the slice's own falsification pass.** The new rule requires a
  client's exported provider-id list to be **read as a value**, not merely declared.
  It exists because `apps/web`'s `WEBSITE_PROVIDER_IDS` documented itself as making
  "adding a provider ... a visible edit to one list rather than a change spread across
  call sites" while `createWebsiteProviderManager` never read it — so
  `provider-abstraction`'s clause that adding a second provider "SHALL remain additive
  through the abstraction" was true of the abstraction and **false of the client**.
  The rule strips comments first, which inverts the earlier lesson rather than
  repeating it: there, a comment had to be *ignored* so prose could not fail a rule;
  here, prose must not be able to *satisfy* one, because a module that only describes
  the coupling it lacks is exactly the defect. Controls are one per form and none is
  gathered — the pre-change factory shape, a list named only in a comment, a
  configuration declaring no list, and a positive control proving the declaration and
  the `typeof` derivation are not violations.

  The defect this slice authored is the **seventeenth** recorded instance of a check
  narrower than its rule, and the first one this repository wrote and then caught. The
  state-coverage test asserted `visibleText()` contained "Guerrilla Mail"; making that
  line conditional on the `ready` state left the suite **green**, because the
  `creating` state already says "Asking Guerrilla Mail for a new address" and the
  `failed` state names the provider in its own explanation. Two of three assertions
  were satisfied by unrelated text. Both now read the limits `region` by its
  accessible name.

  **The harness was wrong before the test was, and that is the part worth keeping.**
  Its first mutation for that case opened a JSX paren without closing it, so the suite
  failed to *collect* — and the harness reported "suite stayed GREEN", because it
  looked for failing test titles and found none. A non-zero exit with no named failure
  is now a distinct outcome rather than a pass, because counting a broken mutation as
  a catch is how a dead case gets filed as coverage. 8 of 8 mutations are now caught by
  the intended assertion, with restoration reported separately and verified by
  SHA-256.
- **M6 slice 1 added two, and its falsification pass found six defects in what this
  change authored — including the eighteenth instance of a check narrower than its
  rule.** The storage-API rule was generalised from `packages/mailbox` to every shared
  package, and the generalisation was *measured* rather than preferred: it immediately
  reported a real false positive in `packages/providers`, which holds a recorded
  `set-cookie` response header from the M0 spike and was being read as a cookie jar. So
  a hyphen now counts as a word character in that pattern, with the cost stated in the
  rule — no JavaScript global is written with one, and `document.cookie` is matched by
  the property alternative regardless. A pattern narrowed by a change, which is why the
  narrowing is one of the 27 mutations.

  Four mutations then left the suite green, all with one cause: **a control that calls
  the scan *function* is not a control on the *rule*.** Each rule's assertion is
  *negative* — no shared package reaches a store — so narrowing its package list to
  `["mailbox"]`, to `[]`, or shortening its scan loop all leave it satisfied, because
  every package it stopped scanning happens to be clean. Three attempts to catch that
  with a control placed elsewhere in the file also stayed green. The fix was to remove
  the surface rather than write a better control: each scan function takes **no package
  argument**, so there is no second spelling of the list to narrow; the shared-package
  list is checked against the **directory contents on disk**, so a package added
  without appearing in it fails rather than being silently exempt; and each rule asserts
  its positive and negative halves **in one test through one call site** — a probe
  planted in every package the rule must scan, which the rule must report *by name*,
  and only after that a claim that it reports nothing.

  Three further defects came from controls that computed their own expectations out of
  the value under test: one derived its expected package list by filtering out the
  allowance constant, so widening the allowance moved both sides and the rule silently
  stopped guarding `packages/core`; another filtered probe hits by *file name*, which
  also matched probes planted in other packages, so a form the rule genuinely missed was
  satisfied by an unrelated package's violation; and the two rules shared one allowance
  constant, so widening the storage-API allowance also silenced the *import* rule and
  reported through the wrong test. All three are recorded in the change's `design.md`.
  **27 of 27 mutations are now caught by the intended assertion**, restoration reported
  separately and verified by SHA-256, and `nocompile` counted as its own outcome.
- **M6 slice 2 added two more, bringing the count to 46, and its falsification pass
  found three defects — one of them in an assertion this change wrote, and one of them
  a mutation that was a no-op and so found a misleading comment instead.** The new rule
  is the first **client-scoped** boundary in this repository: until slice 2 no rule
  mentioned `apps/` for anything but provider identifiers, because no client wanted to
  reach a store. `apps/web` now does, through `createBrowserStorage()`, so a client
  naming `localStorage`, `sessionStorage`, `document.cookie`, `indexedDB`, `caches`,
  `location`, `history`, or a bare `navigator` fails the build. It carries exactly one
  carve-out, `navigator.clipboard`, which `Address.tsx` uses and which copying the
  mailbox address requires — so **the carve-out is load-bearing on shipped code, not
  only on a fixture**, and dropping it is one of the mutations.

  It took the same shape slice 1's rules were driven to, for the same reason. The scan
  function takes **no argument** — an argument would be a second spelling of which apps
  to scan — and its roots are checked against the **directory contents on disk**, so a
  new client is covered by being created rather than by being listed. Line-level
  filtering was tried and rejected before the negative lookahead: filtering lines that
  mention the clipboard would have silenced the rule by accident on any line whose
  comment mentioned storage. The rule covers `apps/extension` even though that directory
  has no `src/`, because a rule scoped to the only client that exists today is invisible
  until M8 creates the second one.

  The three defects were each a different way of being wrong. **The retry assertion was
  satisfied by the bug it was written for** — it checked only the state after the retry
  landed, which the buggy code also reached, so a mutation that stopped the page saying
  "checking" mid-retry stayed green; it now holds the attempt open and inspects the page
  while the read is out. **"Built once, not per render" was a comment**, so
  `useWebsiteStorage` now takes the builder and the claim is asserted on object identity
  across three renders — counting reads would not have caught it, because the boot is
  guarded and would read once regardless. And **the mutation that was a no-op** aimed at
  `inbox: listing` in `restore` and left the suite green, because `withInbox` reads the
  tracker's own state for the `ready` branch; the comment beside that field described
  the redundancy as a deliberate choice and implied a guarantee the line never provided,
  so it now states plainly that the field is required only by the type and that what
  actually delivers a pre-analysed inbox is reusing `inbox.check`'s own result. **31 of
  31 mutations caught by the intended assertion**, restoration verified by SHA-256, and
  one further mutation is **recorded as unfalsifiable rather than counted** — see below.
- **`browser-verification` added one, bringing the count to 47, and found the
  twenty-first instance of a check narrower than its rule — plus one of its own that
  shipped wrong on arrival.** The new rule requires every shipped `*.spec.ts` to be
  **collected by the browser suite and by nothing else**: a spec no suite collects reads
  as coverage while verifying nothing, which is the M5 slice 1 silent-skip failure
  arriving through a door one directory over. It is a **second** collection rule beside
  the unit one, which was the point: two runners mean two ways for a test to be
  uncollected, and one rule cannot guard both.

  Its roots come from the **directory contents on disk**, and — the part that made it
  worth writing — from **parsing `playwright.config.ts` rather than asserting a literal
  path**. A rule checking that specs sit under a hard-coded `apps/web/e2e` would pass
  unchanged after someone narrowed `testDir` to an empty directory, which is the one
  event it exists to catch. A configuration it cannot read is returned as *a suite that
  collects nothing*, so it reports; skipping would make it pass in exactly the case
  where it has stopped working.

  **The twenty-first instance was `isTestFile`, in the rule slice 2 added.** It matched
  `.test.tsx?` while its documented rule said *test files*, so the browser tier's own
  `*.spec.ts` was read as shipped source and would have been scanned for `localStorage`
  and `indexedDB` — the rule would have reported the suite for the substrate it exists
  to test. Widened to a pattern matching `test` **and** `spec`, and the fix is only
  credible because
  the exemption is tested **both ways**: controls plant `__exempt.spec.ts` *and*
  `__exempt.test.ts` beside a probe the rule must still report, so an over-wide exemption
  fails the half that is supposed to fire rather than passing unnoticed.

  **And the new rule shipped with a parser bug, caught by running it.** The `testMatch`
  capture is a regex *literal*, and handing `/…/flags` straight to `new RegExp` compiles
  the slashes as pattern text — producing a pattern that requires a literal `/` after
  its own end anchor and can therefore never match. The failure presented as
  `apps/web/e2e/storage.spec.ts (no browser suite collects it)` for a suite that
  collects it. **A rule that is wrong in the direction of reporting *more* than is true
  is the dangerous direction**, because it cries wolf and the natural response to a
  crying wolf is to delete it. Both narrowing forms are now mutation-tested separately,
  since an empty `testDir` and an empty `testMatch` fail for different reasons.
- **One branch is deliberately unfalsifiable, and saying so is the point.**
  `restore` reports rather than casts the case where the inbox tracker returns neither a
  listing nor a failure, because `InboxState` has four variants and the compiler cannot
  rule out the other two. Replacing that throw with a guess leaves the suite green,
  because `inbox.check` handed a mailbox cannot return `notStarted` (only when handed no
  mailbox) or `checking` (only as a transitional publish it has moved past before its
  promise resolves). It is therefore not covered by a test and does not claim to be. A
  branch no assertion can reach is not a gap in the suite, and filing it as coverage
  would be the same error in the other direction.
- **`pnpm test` proved a third check of that same shape was vacuous, and the fix
  was to delete the gap rather than to add an exemption.** The adapter-identifier
  rule listed `MailTmProvider`, `GuerrillaMailProvider`, and `SpectreMailProvider`
  — **none of which existed**. M3 named its exports `createMailTmAdapter` and
  `createGuerrillaAdapter`, so the rule stayed green while guarding nothing; a list
  of identifiers nothing references cannot fail. That is the **fourth** time this
  repository shipped a check narrower than the rule it documented (M1: the import
  pattern and this rule's scope; M2: the wire-format scope, then a type assertion
  that resolved to `never` for every input). M3 widened the list to the real
  exports and added a shape match for `create*Adapter`.
- **M3's falsification pass ran 16 deliberate violations and all were caught, with
  every file restored byte-identical.** Nine targeted the boundary and contract
  rules (a `subscribe` member, a push-transport name, a module-level `fetch`, a
  bare `fetch(` call, an adapter exported outside its package, an adapter-shaped
  identifier, a wire field name in `packages/core`, one in `apps/web`, and an
  adapter alias in the shared index). Seven reverted a behaviour the specs
  **require** — the Guerrilla dead-session check, the verbatim rate-limit header,
  the throttle path, the empty-subject preservation, the absence of a markup field,
  fallback honesty, and expiry invention — and each produced a red suite naming the
  matching test. One case initially went red on an assertion other than the intended
  one; it was re-run in isolation until the correct test was confirmed to be the
  one that failed, because "the suite went red" is not the same claim as "this test
  catches this defect".
- **Two M3 checks initially fired on their own documentation.** The contract test
  asserted the absence of `subscribe` and the source contained the word in prose
  explaining why it is absent; the `fetch` rule matched `fetch(` inside a doc
  comment. Both were fixed by stripping comments before matching, not by rewording
  the documentation until the rule went quiet — a rule that cannot tell a
  declaration from a comment about that declaration is measuring the wrong thing.
- **`format:check` is sensitive to working-tree line endings, and was silently
  broken on Windows until `.gitattributes` existed.** `.prettierrc.json` pins
  `"endOfLine": "lf"`, but with no `.gitattributes` the working-tree line ending
  fell to each contributor's `core.autocrlf`. Stock Git for Windows ships
  `core.autocrlf=true` (set in the system gitconfig, not by any local override), so
  a Windows checkout materialised CRLF and `format:check` failed on 34 files with
  `pnpm verify` exiting `1` — while CI on Linux stayed green, because `autocrlf`
  is inert there. Found by the independent verification pass, not by any test,
  because every gate that executes code passed. `.gitattributes` (`* text=auto
  eol=lf`) now makes LF a committed fact and overrides a contributor's local
  setting. **Keep that file. Do not remove it on the belief that "git handles line
  endings".** Note that adding it does not repair an existing working tree; the
  tracked files must be re-checked out.

See `docs/ARCHITECTURE.md` for what each boundary is for, and
`openspec/specs/build-and-verification/spec.md` for the contract these commands
implement.




<!--

Duplicate the "Verified project tool" section as required.



Examples of things that may deserve separate entries:



- unit tests

- integration tests

- E2E/browser checks

- schema generation

- schema validation

- API contract validation

- migration checks

- asset registry tools

- asset conversion tools

- replay tools

- state-diff tools

- data normalization tools

- content validation

- protocol catalog validation

- code generation

- static analysis

- package integrity checks

- deployment validation

-->



---



## Code style



<!--

Keep durable repository-wide style rules here.

Add language/framework-specific rules when needed.

-->



- Prefer small domain modules over giant dispatchers or god objects.

- Use explicit names and domain types; avoid untyped dictionaries/objects crossing modern domain boundaries.

- Keep transport, domain logic, persistence, and presentation separate.

- Prefer pure functions for reusable calculations where practical.

- Handle failures explicitly; never silently swallow exceptions.

- Do not leave dead compatibility code after its replacement is verified and the related migration explicitly retires it.

- Use consistent import conventions in new application packages.

- Keep scenes/components/modules focused; do not create giant global managers.

- Limit module-level singletons and mutable global state to genuine cross-cutting concerns, and document each one. In this repository the rule is enforced by behaviour rather than by review: `packages/mail-parser` is required to be a pure function of its input, and `analyse.test.ts` proves it by parsing the same body in between two others and asserting the results are unchanged. `packages/providers` adapters are required to hold no state between calls, asserted one test per adapter by driving a single instance across two mailboxes with different credentials.

- Match the existing formatter/linter conventions when they are already established.

- Prefer existing project abstractions over introducing parallel competing patterns.

- Avoid speculative abstractions that are not needed by the active task.

- Keep public interfaces small and explicit.

- Prefer composition over deep inheritance unless the framework or domain clearly benefits from inheritance.

- Keep framework-specific code at system boundaries where practical rather than spreading it through domain logic.



---



## Testing



- Every migrated or replaced legacy behavior must have a captured fixture or equivalent behavioral evidence before replacement when parity matters.

- Prefer golden fixtures containing `request`, `before`, `response`, and `after` state when applicable.

- Bug fixes require a regression test when the affected system has test infrastructure.

- Server-authoritative actions must test invalid ownership, insufficient resources, duplicate requests, stale revisions, and invalid state where applicable.

- Runtime/asset changes must not reintroduce retired or prohibited runtime dependencies.

- Run every relevant available check before finishing.

- Do not claim tests passed unless they were actually run.

- If a required check cannot be run, report exactly why.

- Never convert “code compiles” into “tests pass.”

- Test behavior at the narrowest useful layer first, then add integration/E2E coverage where system boundaries matter.

- Do not weaken existing tests simply to make a change pass.

- Do not delete failing tests without determining whether the implementation or the test is wrong.

- When a test is intentionally changed because behavior changed, ensure the approved requirement/specification supports that change.

- Verification evidence must distinguish automated tests, static checks, manual inspection, runtime checks, and inferred conclusions.



---



## Boundaries — do not touch



<!--

Keep universal safety boundaries and add project-specific protected areas.



For preservation projects, explicitly list source material that must never be

destroyed merely because replacements exist.

-->



- Never delete original/reference/source material merely because a replacement exists unless its retirement is explicitly approved.

- Never overwrite raw source assets during conversion; write generated/converted/runtime assets separately.

- Never silently drop unknown legacy/data fields during migration; preserve them for migration analysis when applicable.

- Never manually edit generated files under `.agents/skills/`.

- Never commit `.env`, `.env.*`, credentials, tokens, private keys, or production secrets.

- Never hardcode production secrets.

- Never package prohibited/retired runtimes or dependencies into the final application.

- Do not modify reference/legacy behavior merely to make modern implementation easier; document and reproduce it first when parity is required.

- Never modify generated artifacts by hand when a canonical generator owns them.

- Never bypass security boundaries for convenience.

- Never weaken authentication, authorization, validation, sandboxing, permission checks, or trust boundaries without explicit requirements.

- Never delete user data, migration data, production data, or preservation material as part of ordinary feature work.

- Do not modify CI/CD, deployment, infrastructure, security, or repository governance unless the active task requires it.

- Do not touch these without the active task explicitly requiring it: `.agents/skills/` (generated), `.github/workflows/` (CI), `docs/PROVIDERS.md` (the recorded measurement every provider decision cites), and anything under `openspec/changes/archive/`.



---



## Change scope



- Make the smallest coherent change that satisfies the active task/OpenSpec change.

- Do not perform unrelated refactors or cleanup.

- Do not modify unrelated files.

- Do not upgrade dependencies without a concrete reason.

- Do not reorganize existing files during feature work unless the active change requires it.

- Use `git mv` when relocating preserved repository files where practical.

- Preserve existing behavior unless the task or approved spec explicitly changes it.

- Do not alter unrelated product behavior during parity, migration, or focused feature work.

- Prefer one domain/vertical slice at a time.

- Avoid “while I am here” changes.

- Separate required cleanup from optional cleanup.

- When additional work is discovered outside scope, record/report it rather than silently expanding the current change.

- Do not broaden an OpenSpec change simply because related opportunities are discovered during implementation.



---



## Delivery order

SpectreMail has **no migration sequence**: it is a greenfield build, so there is no
legacy system being replaced and no staged compatibility layer to construct. The
phasing that exists is delivery phasing, and it is owned by docs/ROADMAP.md, not by
this file.

The one rule worth restating here, because it is the one most likely to be broken by
an agent trying to be efficient:

    Take the earliest incomplete milestone in docs/ROADMAP.md.
        -> finish it through its full OpenSpec lifecycle
        -> then take the next one.

Do not begin M6's storage contract because M5's is half done, and do not add the
extension manifest early because the roadmap schedules it at M8. A milestone is
established only by the scope its own OpenSpec change allows; shipping a feature ahead
of its milestone produces code no requirement describes and no verification pass will
check.

The roadmap's Project Status block is the cursor. It is a progress ledger rather than
a source of behavioural truth — openspec/specs/ is that — so reconcile it against
Git, OpenSpec, and the repository before trusting a value written in a previous session.

---

## Git / PR workflow



`main` is the integration branch. Never perform planned work directly on `main`.



Every repository-mutating OpenSpec stage must use a remote branch and PR. Local-only working branches are not allowed.



### Branch naming



Branch names describe the technical work, not the raw OpenSpec change name.



- Proposal/docs: `docs/<technical-scope>-proposal`

- Feature: `feat/<technical-scope>`

- Fix: `fix/<technical-scope>`

- Refactor: `refactor/<technical-scope>`

- Tests/validation: `test/<technical-scope>`

- Technical spike: `spike/<technical-scope>`

- Spec sync: `docs/<technical-scope>-spec-sync`

- Archive: `chore/archive-<technical-scope>`



Examples:



- `docs/<technical-scope>-proposal`

- `feat/<technical-scope>`

- `fix/<technical-scope>`

- `docs/<technical-scope>-spec-sync`

- `chore/archive-<technical-scope>`



Do not use the OpenSpec change ID as the branch name unless it is also the clearest technical description.



### Branch lifecycle



Before starting any repository-mutating stage:



1. Check `git status`.

2. Switch to `main`.

3. Pull the latest `origin/main`.

4. Create a new branch from the updated `main`.

5. Immediately push the new branch to `origin` and set upstream tracking.

6. Only then begin modifying files.



Never leave active repository work only on a local branch.



Recommended pattern:



    git switch main

    git pull --ff-only origin main

    git switch -c <branch-name>

    git push -u origin <branch-name>



### OpenSpec Git lifecycle



#### Explore



`/openspec-explore` is normally read-only.



If no repository files change, no branch or PR is required.



If exploration intentionally modifies tracked documentation, treat it as a normal repository-mutating stage and use a branch + PR.



#### Propose



For `/openspec-propose`:



1. Start from updated `main`.

2. Create a technical proposal branch such as `docs/<scope>-proposal`.

3. Immediately push the branch to `origin`.

4. Create/update the OpenSpec proposal, design, specs, tasks, and roadmap status.

5. Review the diff.

6. Commit using Conventional Commits.

7. Push all proposal commits to the remote branch.

8. Open a PR into `main`.

9. After required checks pass, merge the PR using a ****merge commit****.

10. Delete the merged local and remote branch.

11. Return to `main` and pull the merged result before starting Apply.



Proposal artifacts should be committed and pushed so the exact remote PR diff can be reviewed.



Do not reuse the proposal branch for Apply.



#### Apply



For `/openspec-apply-change`:



1. Ensure the proposal PR has already been merged.

2. Return to `main`.

3. Pull the latest `origin/main`.

4. Create a new implementation branch from `main`.

5. Immediately push the new branch to `origin`.

6. Apply only the approved OpenSpec tasks.

7. Commit coherent implementation steps using Conventional Commits.

8. Push commits regularly to the remote branch.

9. Run all required verification.

10. Review the final diff and test results.

11. Open or update the PR into `main`.

12. Merge after required checks pass.

13. Merge using a ****merge commit****.

14. Delete the merged local and remote branch.

15. Return to updated `main`.



Do not reuse the proposal branch for Apply.



Do not begin Sync or Archive from an unmerged Apply branch.



#### Sync



If `/openspec-sync` modifies repository files:



1. Ensure the Apply PR has already been merged.

2. Return to `main` and pull latest `origin/main`.

3. Create `docs/<scope>-spec-sync`.

4. Immediately push it to `origin`.

5. Run the approved OpenSpec sync.

6. Review the diff.

7. Commit using Conventional Commits.

8. Push the commit(s).

9. Open a PR into `main`.

10. Merge using a ****merge commit**** after required checks pass.

11. Delete the local and remote branch.

12. Return to updated `main`.



Skip this stage when no spec synchronization is required.



#### Archive



For `/openspec-archive`:



1. Archive only after Apply and any required Sync are merged.

2. Return to `main`.

3. Pull latest `origin/main`.

4. Create `chore/archive-<technical-scope>`.

5. Immediately push the branch to `origin`.

6. Run the OpenSpec archive workflow.

7. Update Project Status, roadmap references, and archive links where required.

8. Review the diff.

9. Commit using Conventional Commits.

10. Push the archive commit(s).

11. Open a PR into `main`.

12. Merge after required checks pass.

13. Merge using a ****merge commit****.

14. Delete the local and remote branch.

15. Return to `main` and pull latest `origin/main` before beginning the next roadmap phase.



### Commit conventions



Use Conventional Commits:



- `feat:` new product capability

- `fix:` bug fix

- `refactor:` behavior-preserving restructuring

- `test:` tests or technical validation

- `docs:` documentation/specification

- `chore:` repository/tooling/archive maintenance



Examples:



- `docs: propose <technical scope>`

- `test: add <technical validation>`

- `feat: add <product capability>`

- `fix: prevent <bug>`

- `docs: sync <technical scope> requirements`

- `chore: archive <technical scope>`



Keep commits coherent and scoped.



Do not bundle unrelated changes into one commit.



### PR / merge conventions



- Every Propose, Apply, Sync, and Archive stage that changes repository files must go through a PR into `main`.

- Never silently commit completed stage work directly to `main`.

- Keep one coherent OpenSpec stage per branch.

- Open the PR from the remote branch, not from local-only work.

- Use ****merge commits only**** for OpenSpec and development PRs.

- Do ****not**** squash merge.

- Do ****not**** rebase merge.

- Preserve branch topology and individual branch commits in Git history.

- When using GitHub CLI, merge with:



      gh pr merge <PR_NUMBER> --merge --delete-branch



- Do not use:



      gh pr merge <PR_NUMBER> --squash



  or:



      gh pr merge <PR_NUMBER> --rebase



- Do not replace the default GitHub merge-commit title unless there is a specific reason.

- Prefer preserving the normal GitHub merge message, for example:



      Merge pull request #123 from owner/feat/<technical-scope>



- Delete local and remote branches only after the PR has successfully merged.

- The PR and merge commit are the permanent historical record after branch deletion.

- Never begin the next OpenSpec stage from an unmerged branch.

- After every merge, switch back to `main` and update it from `origin/main` before creating the next branch.



### Expected OpenSpec branch flow



For one OpenSpec change, the normal flow is:



    main

      │

      ├── docs/<scope>-proposal

      │      ↓ push remote immediately

      │      ↓ /openspec-propose

      │      ↓ commit + push

      │      ↓ PR

      │      ↓ merge commit

      │

      ├── feat|spike|test/<scope>

      │      ↓ push remote immediately

      │      ↓ /openspec-apply-change

      │      ↓ implementation

      │      ↓ verification

      │      ↓ commit + push

      │      ↓ PR

      │      ↓ merge commit

      │

      ├── docs/<scope>-spec-sync

      │      ↓ only if sync is required

      │      ↓ /openspec-sync

      │      ↓ PR

      │      ↓ merge commit

      │

      └── chore/archive-<scope>

             ↓ /openspec-archive

             ↓ update roadmap/status

             ↓ PR

             ↓ merge commit

             ↓ delete branch

             ↓ return to updated main



### Git safety



- Check `git status` before significant work.

- Inspect `git diff` before every commit.

- Inspect the final diff before opening a PR.

- Never discard existing user changes.

- Never force-push unless explicitly authorized.

- Never use destructive Git operations unless explicitly authorized.

- Never rewrite history unless explicitly authorized.

- Never merge a PR with failing required checks unless explicitly authorized.

- Never claim a branch was pushed, a PR was opened, or a merge occurred unless it actually happened.



---



## Source of truth



When deciding what the project should do, use this order:



1. Explicit user/task requirements

2. Approved active OpenSpec change

3. `openspec/specs/`

4. Recorded reference/legacy behavior or golden fixtures when applicable

5. Existing implementation and architecture

6. Tests

7. Repository documentation

8. Agent assumptions



When sources conflict, investigate the conflict. Do not silently invent a resolution.



For preservation/parity work, observed reference behavior is evidence; an accidental implementation difference is not automatically an improvement.



<!--

If the project is greenfield and has no legacy/reference behavior, adapt item 4

to the appropriate project authority, for example:



4. Approved product/design/API contracts



Do not silently alter the precedence without documenting it here.

-->



---



## Existing / brownfield project rules



<!--

Keep this section for any existing project.



Replace project-specific file/path examples with the repositories' important

implementation surfaces.

-->



Before modifying an existing capability:



- Inspect its implementation.

- Search the implementation surfaces that matter: `packages/*/src/` for shared code, `apps/*/src/` for clients, `tests/architecture/boundaries.test.ts` for the enforced boundaries, and `docs/PROVIDERS.md` before any provider-shaped change.

- Read the relevant OpenSpec spec/change.

- Check `openspec/changes/` for active work.

- Identify the current request → state mutation → response/output behavior.

- Capture or locate behavioral fixtures before replacing existing behavior when parity matters.

- Do not assume undocumented means unused.

- Do not rewrite working systems merely because they are unfamiliar.

- Classify obscure systems explicitly as implemented, parity-verified, retired, deprecated, experimental, or out-of-scope.

- Identify consumers before changing public interfaces.

- Search for tests, documentation, migrations, fixtures, generated code, and external contracts connected to the capability.

- Preserve backwards compatibility when required by the active specification.

- Distinguish accidental implementation details from externally observable behavior before reproducing them.



---



## Spec-driven development — OpenSpec



This project uses OpenSpec for nontrivial behavioral and architectural changes.



Expected structure:



    openspec/

    ├── config.yaml

    ├── specs/

    └── changes/



Rules:



- Check `openspec/changes/` before starting nontrivial implementation.

- Continue an existing relevant change instead of creating a duplicate.

- Read the relevant `openspec/specs/` capability before modifying it.

- Create/propose a change before implementing new nontrivial behavior when no appropriate change exists.

- Keep implementation aligned with the active change's requirements, design, and tasks.

- If implementation reveals a missing or incorrect requirement, update the change instead of silently diverging.

- Do not expand an active change with unrelated work.

- Sync approved behavior back into main specs and archive completed changes using the installed OpenSpec workflow.

- Do not manually edit generated `.agents/skills/`; use `openspec update` when regeneration is required.



Typical workflow:



    Explore → Propose → Apply → Verify → Sync → Archive



Use exploration for investigation only; it is not permission to implement.



OpenSpec owns feature requirements and change artifacts. This file owns durable repository-wide engineering rules.



---



## Implementation workflow

Adapted from the migration/reconstruction template, as that template instructs for
greenfield projects. SpectreMail has no reference implementation to reconstruct, but
it does have a hard verification discipline that this preserves.

For each feature or milestone slice:

    1. Inspect the current implementation and the related OpenSpec artifacts.

    2. Identify the interfaces, state, and dependencies involved.

    3. Locate behavioural evidence. For provider work this means recorded responses
       and docs/PROVIDERS.md; for parsing work it means the authored corpus. If no
       evidence exists, say so in the change rather than inventing it.

    4. Read or create the OpenSpec change before writing code.

    5. Implement the smallest complete behaviour.

    6. Add or update tests with the implementation, not after it.

    7. Run the falsification pass: prove each new assertion can fail, and prove the
       conforming case still passes.

    8. Run every workspace gate and record what it proves and what it does not.

    9. Update the roadmap's Project Status and the documentation in AGENTS.md,
       README.md, and docs/ with observed counts only.

    10. Inspect the diff and report the checks actually run.

Do not declare a milestone complete until its exit criteria are met, its full
OpenSpec lifecycle has run, and the verification pass has compared the
implementation against the change's artifacts rather than against the ticked boxes.

---



## Orchestration mode



For nontrivial OpenSpec changes, the root Codex agent acts as the orchestrator.



- Use real Codex subagents when work can be divided into concrete, independent tasks without overlapping file ownership.

- The root orchestrator owns the active OpenSpec artifacts and task status.

- Implementation subagents must not independently edit `proposal.md`, `design.md`, specs, or `tasks.md` unless explicitly assigned that responsibility.

- Assign each worker a bounded task, owned files/directories, requirements, dependencies, and required verification.

- Do not parallelize tasks that depend on unfinished interfaces or behavior.

- Do not have multiple agents edit the same files unless intentionally coordinated.

- Worker agents must report files changed, checks run, results, and unresolved concerns.

- The root orchestrator must review worker diffs/results before accepting them.

- After implementation, use a separate verification pass or verifier subagent to compare the actual implementation against the active OpenSpec artifacts.

- Do not trust checked task boxes as evidence; inspect the implementation.

- Run OpenSpec strict validation and the installed OpenSpec verification workflow before considering the change complete.

- Any unresolved CRITICAL verification issue blocks completion.

- Any unresolved WARNING blocks completion unless explicitly accepted by the user or active specification.

- If verification fails, create bounded repair tasks, delegate when useful, then rerun verification.

- Only the root orchestrator may declare the OpenSpec change complete.

- Worker subagents should not spawn additional subagents unless the root explicitly authorizes nested delegation.



### Subagent



- Default to at most two active subagents per root session.

- Preferred roles are:

  1. implementation agent

  2. verification agent

- The root agent remains the orchestrator and owns OpenSpec artifacts, architectural decisions, integration, and final acceptance.

- Do not spawn additional agents merely because work can technically be parallelized.

- Prefer sequential delegation when the verifier depends on implementation output.

- Spawn additional agents beyond this default only when the task has clearly independent workstreams and the expected benefit outweighs duplicated context/token cost.

- Give subagents only the context necessary for their assigned task; do not require every subagent to rediscover the entire repository.



### OpenSpec bootstrap and resume



The root orchestrator must support both bootstrap and resume workflows.



Before creating a new OpenSpec change:



- Inspect `openspec/changes/` and the project status recorded in the development roadmap.

- If a relevant active change already exists, resume it instead of creating a duplicate.

- If a completed but unverified or unarchived change exists, finish its verification/lifecycle before creating another dependent change.

- If no active change exists, use the development roadmap and current repository state to determine the smallest coherent next change.

- Use OpenSpec exploration before proposing a new change when repository investigation, existing/reference behavior, architecture, dependencies, or scope need confirmation.

- Exploration must not implement code.

- After exploration is sufficiently resolved, create the change with the installed OpenSpec propose workflow.

- Validate the generated change before implementation.

- Do not create an OpenSpec change for the entire development roadmap. The roadmap is the program-level plan; OpenSpec changes are bounded implementation units.

- Do not skip ahead to a later roadmap milestone while required exit criteria or dependencies of the current milestone remain incomplete.

- Default to completing one OpenSpec change per orchestration run unless the user explicitly requests continuous milestone execution.



### Development roadmap ownership



The development roadmap contains a root-orchestrator-owned `Project Status` block.



- Only the root orchestrator may update the roadmap's `Project Status` block.

- Implementation and verification subagents must not modify the roadmap unless explicitly assigned.

- Treat the status block as a progress ledger, not as the behavioral source of truth.

- OpenSpec specs and active change artifacts remain the source of truth for specified behavior.

- Repository implementation and tests provide implementation evidence.

- Reconcile the roadmap status against Git, OpenSpec, and the repository before trusting stale status from a previous session.

- Update project status whenever the active change enters a meaningful lifecycle transition: proposed, implementing, verifying, blocked, verified, archived, or completed.

- Record blockers and unresolved verification findings rather than hiding them.

- After archiving a verified change, update the roadmap cursor to the next eligible objective but do not automatically begin that change unless the current orchestration request allows it.
