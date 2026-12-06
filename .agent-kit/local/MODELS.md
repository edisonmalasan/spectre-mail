# Model routing — SpectreMail project level

Written by the `setup` skill; project-level settings for this repository only.
Keep in sync with `.agent-kit/local/routing.json`. The main Agent-kit repo at
`~/Desktop/Agent-kit` is read-only for this setup: do not edit its `local/`
files and do not re-run its installer for project routing. `AGENTS.md` in this
repo is the authoritative override; this file and `routing.json` mirror it in
table and machine-readable form.

Preset A — one vendor. Every layer uses Tinsel Alpha Free on OpenCode.

## Routing table

| Layer          | Job                                                  | Model                                         | Runs on                                            |
| -------------- | ---------------------------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| Advisor        | Hard choices, architecture, stuck > 2 tries          | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |
| Lead           | Talks to you, plans, routes, small edits             | `opencode/tinsel-alpha-free` (`variant: max`) | User's thread, OpenCode                            |
| Implementation | Features, fixes, multi-file changes                  | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |
| Bulk           | Boilerplate, tests, mass edits                       | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |
| Researcher     | Exploration, docs/web lookup, codebase scan          | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |
| Auditor        | Fresh-context review (high-stakes work only, async)  | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`), fresh context |
| Verifier       | Independent check of worker results                  | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`), fresh context |
| Designer       | Visual design, interface polish, and design critique | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |
| Image          | App icons, logos, illustrations, mascots             | `opencode/tinsel-alpha-free` (`variant: max`) | Child thread, OpenCode (`opencode`)                |

## Lead effort

- **Planning** (kickoff, spec, plan, hard debugging): `medium`
- **Default** (everything else): `medium`

## Host notes (T3 Code `delegate_task`)

- Check `orchestrator_capabilities` once per thread to verify available `providerInstanceId` values and model IDs.
- **OpenCode (`opencode`):** pass `target: { providerInstanceId: "opencode", model: "opencode/tinsel-alpha-free", options: { variant: "max" } }` for every layer, including auditor, verifier, designer and image. Do not inherit a default model or variant.

One OpenCode account, so there is no account pool and no fallback row.
