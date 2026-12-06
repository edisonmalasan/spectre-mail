# SpectreMail

A temporary-email product: a disposable address you can read without leaving the
page or signup flow you were on, shipped as a website and a browser extension over
one shared provider abstraction.

Global rules: Agent-kit `rules/GLOBAL.md`, `local/MODELS.md` and `local/PREFS.md`,
usually loaded by the harness. If they are not in your context, read them from
`~/Desktop/Agent-kit/` before anything else. This file wins where they conflict.
Project state lives in `docs/STATE.md`; behaviour in `docs/SPEC.md`.

## Model routing (project override)

For this project only, **every role** uses the same model: provider `opencode`,
model `opencode/tinsel-alpha-free`, variant `max`. This overrides Agent-kit's global
routing for every layer - advisor, lead, implementation, bulk, researcher, auditor,
verifier, designer and image. Project-level settings live in `.agent-kit/local/`
(`MODELS.md` plus `routing.json`); this file is the authoritative override and
those two files mirror it. The main Agent-kit repo at `~/Desktop/Agent-kit` is
read-only for project routing: do not edit its `local/` files, do not re-run its
installer for this project, and leave the managed block in `~/.claude/CLAUDE.md`
untouched.

**Delegation:** pass the assignment explicitly on every delegated or child task -
provider `opencode` / `providerInstanceId: "opencode"`, model
`opencode/tinsel-alpha-free`, option `variant: "max"`. Do not inherit global routing
or rely on a default, because a default can silently select a different tier.

## Playbooks
- web client and browser extension (see the `playbooks` skill)

## Stack
- Language / runtime: TypeScript 5.9.3, strict + `noUncheckedIndexedAccess` +
  `exactOptionalPropertyTypes`, ESM; Node.js v26.10.0.
- Framework: React 19.3.0 with Vite 7.3.6 for both clients.
- Tooling: pnpm 12.6.0 workspace, Vitest 3.2.7, Playwright 1.63.0 (Chromium only).
- Data: IndexedDB on the website, `chrome.storage.local` in the extension.
- Hosting: none. No backend, no deployment pipeline.

## Commands
| Job | Command |
|---|---|
| Install | `pnpm install` |
| Dev (website) | `pnpm dev:web` |
| Test | `pnpm test` |
| Lint | `pnpm lint` |
| Typecheck | `pnpm typecheck` |
| Format check | `pnpm format:check` |
| Build | `pnpm build` (both clients) |
| All browser-free gates | `pnpm verify` |
| Browser tier | `pnpm test:browser` (needs `pnpm --dir apps/web exec playwright install chromium`) |

`pnpm verify` must keep working with no browser installed. The browser tier is a
separate command and a separate CI job. `pnpm build` emits nothing for the shared
packages — they are consumed as TypeScript source, and correctness is established
by `pnpm typecheck`.

## Layout
- `apps/web/` — website client and its browser tier.
- `apps/extension/` — MV3 popup, content script, side panel and service worker.
- `packages/core/` — normalized domain model; no wire format, no runtime behaviour.
- `packages/providers/` — one provider contract, two measured adapters.
- `packages/mail-parser/` — pure function of message text; no network, no clock.
- `packages/mailbox/` — mailbox lifecycle and polling; DOM-free by compiler.
- `packages/storage/` — persistence contracts and adapters.
- `packages/ui/` — design tokens for both declared schemes.
- `tests/architecture/` — enforced boundaries and document checks.
- `docs/` — STATE, SPEC, PLAN, DECISIONS, LESSONS plus design, provider and privacy
  records. `docs/PROVIDERS.md` is the measured reference every provider decision cites.

## Project rules
1. All provider access goes through the provider abstraction. Presentation code
   never interprets a provider response or names a wire field. Why: adapters own
   the wire format and both clients share one contract.
2. Never proxy a provider API. No SpectreMail-operated relay may stand in front of
   either provider, to work around an origin restriction or for any other reason:
   this is a product policy, independent of what any provider's terms permit.
   Why: the correct response to a CORS restriction is to exclude that provider
   from the client that cannot reach it.
3. Provider terms are not an authority: do not rely on them for an architectural decision. No Mail.tm terms document was located at `https://mail.tm/terms` (404, first checked 2026-10-02, re-checked 2026-10-16) or at any other route tried; Guerrilla Mail's Terms of Service were
   read at `https://www.guerrillamail.com/tos` on 2026-10-16 and contain no
   attribution clause. A 404 on a guessed path proves only that that path is not
   served, and silence is neither permission nor prohibition. Why: an unmeasured
   obligation is not a measured absence of one.
4. Provider roles are assigned per client, not globally. The website uses
   Guerrilla Mail only; the extension uses Mail.tm primary with Guerrilla Mail
   fallback. Why: CORS reachability is a property of where the code runs.
5. Expiry follows an observed signal, never elapsed time. No countdown is derived
   from provider documentation. Why: neither mailbox lifetime nor retention appears
   in any API response, so no client can discover it.
6. Surface provider throttling to the person rather than silently retrying or
   queueing. Why: Mail.tm's measured budgets include `30; w=60` for listing
   (unauthenticated only); Guerrilla Mail publishes no rate limit and warns clients
   not to check too often.
7. Add no push transport or subscription method until one is measured against the
   live API. Why: five SSE paths and two WebSocket paths were probed and none
   connected.
8. Never render raw message content as HTML and never trust a declared content
   type. Why: Guerrilla Mail was measured returning `content_type: "text"` with an
   HTML body.
9. Manifest host permissions use the wildcard path form
   (`https://api.example.com/*`). A slash-less pattern is a silent no-op and must
   be covered by a test that exercises the declared pattern. Why: Chromium reports
   no error when an extension fails to load or reach an origin.
10. Reach persisted state only through the storage contracts. Removal deletes the
    whole area, not a named key. Why: a named-key removal quietly misses record
    kinds added by later builds; an unrecognised store is planted as a control.
11. Prove every new assertion can fail before calling it coverage; show conforming
    cases still pass and paste real command output. Why: a green that cannot fail
    measures nothing, and a red that vanishes without a tree change means nothing.
12. Keep at most twelve project rules; merge or retire one before adding another,
    and keep rules here rather than in agent memory. Why: a countable list is one
    a reader can check.

## Never
- Commit `.env*`, credentials, tokens, private keys or production secrets.
- Hardcode a production secret, or infer a provider obligation from a guessed URL.
- Edit generated files under `.agents/skills/`, CI under `.github/workflows/`,
  `docs/PROVIDERS.md`, or anything under an archived change directory without the
  active task explicitly requiring it.
- Claim a browser-free gate proves anything about a rendered pixel or a live provider.
