# ACC-specific lessons and installation contract

## ACC packaging boundary — November 10, 2026

The verified native DSH GitHub install path does not build ACC on arrival. ACC must include its built `lib/` runtime in the package/source revision before installation. Do **not** add a `prepare` hook to solve missing build output; Git-hosted build scripts are subject to pnpm `allowBuilds` policy and are not part of the proven installer contract.

> **Superseded 2026-11-11:** resolved in ACC 0.1.13; the options page and AutoCorrect tab are back. See the root `LESSONS.md`.

## the clean test Harness install observation — November 10, 2026

Observed in the clean DSH 0.2.2 test environment:

- ACC **installs successfully**.
- The installed plugin renders its own embedded Web surface/page inside the plugin UI.
- That embedded Web surface is not currently useful to the operator and should not be treated as evidence that the prior native plugin pages survived.
- The previously available **options/tasking pages are absent** in this installed build.
- Therefore, keep these as separate facts: **installation succeeds**, but **the prior options/tasking UI is not present**.

## Protect known-good execution paths

- Once an execution path is proven to work, treat that behavior as **immutable by default**. Do not change it merely to improve diagnostics, observability, presentation, packaging, or operator convenience.
- Add observation around a working path; do not insert transformations into the live value/control path unless the change is explicitly required by the feature itself.
- Security handling belongs at the boundary where information is copied, persisted, or displayed. Preserve the authoritative runtime value until the consumer that actually needs it has received it.
- Experimental changes must be isolated in a branch, worktree, disposable profile, or test-only path. Do not alter the known-good implementation in place to test an idea.
- Before replacing working behavior, prove the replacement against the same real execution boundary. Mocks, static checks, and package success are not substitutes for the live behavior that was already known to work.
- If a regression appears after an ancillary change, restore the last known-good behavior first, then investigate the ancillary feature separately.
- Lessons and diagnostics should describe the engineering principle and validation boundary without exposing secrets, credentials, or unnecessary security-sensitive implementation details.

General DSH activation, browser controls, durable configuration, package gates, and emergency recovery are in [../../LESSONS.md](../../LESSONS.md). This file owns the **ACC-specific** implementation and its repeatable target-project configuration.

## Project installation kit — keep formatting and linting from fighting

Every ACC-enabled project needs one coherent formatting and linting policy, aligned to its actual language and existing configuration. The verified ACC source contains these portable starting points:

1. **`AGENTS.md`** — project/agent working contract. The ACC source's version requires **Test → Commit → Package → Verify SHA → Install** for plugin releases, but a host project's `AGENTS.md` must be merged with its existing instructions rather than silently overwritten.
2. **`.prettierrc.json`** — Prettier's actual formatting contract. Current ACC source uses `semi: false`, `singleQuote: true`, `trailingComma: 'all'`, and `printWidth: 110`.
3. **`eslint.config.js`** — ESLint's lint scope and rules; ACC's actual implementation uses TypeScript parser and excludes generated `lib/**` and `node_modules/**`. Explicitly disable conflicting stylistic autofixes or adopt the same formatter's choices; do not allow ESLint and Prettier to change the same syntax back and forth.
4. **`package.json` scripts/dependencies** — the third machine-readable piece of the tool contract: matching ESLint, TypeScript ESLint parser, Prettier, and explicit `lint`, `formatcheck`, and `format` scripts. Reconcile with the target project's dependencies and package manager.

Treat this set as an **installation/merge recipe**, not permission to copy ACC's plugin-development package.json wholesale into an unrelated project. Read existing config first, preserve the project's established formatting choices when possible, and choose one final authority for code style. The formatter formats; the linter checks correctness and diagnostics. Validate by running format → lint autofix → format check, and ensure that a second pass makes no new changes. Keep source/project configurations and emitted packages independently verifiable.

**Authoritative starting files:** [AGENTS.md](AGENTS.md), [.prettierrc.json](.prettierrc.json), [eslint.config.js](eslint.config.js), and [package.json](package.json). The actual installed files and scripts, not this prose, are the source of truth.

## ACC-specific live failures and checks

- A successful Host install is not proof the browser module can load. Inspect **emitted** client imports against the available DSH ModuleLoader modules.
- Missing `@deepseek-ai/dsh-lsp-stdio` can break ACC setup; verify prerequisite availability and native load, rather than treating a successful package build as proof of readiness.
- A visible ACC control is not proof of persistence. Save, reload and inspect the effective Host config, then perform a real supported edit and verify the correction result in the AutoCorrect tab.
> **Superseded 2026-11-11 (ACC 0.1.13):** the Typert readiness remote described below was removed. The client no longer mounts a remote; tool availability is reported by `/acc status`.

- ACC's `remote.accReadiness` service needs the correct child Cordis injection scope; an active Host plugin does not prove the Refresh action populates the readiness view.
- A correction pass must remain bounded, visible, and nonblocking; avoid infinite retry/restart cycles.
- Keep real integrations and run results as acceptance evidence; do not replace them with mocks.

- **Clean Harness, Nov 9 2026:** ACC v0.1.12 loaded and the session UI continued working, but Environment readiness reported `client api: accReadiness/snapshot expected 0 argument(s), got 1`. The browser passed an `AbortSignal` as a positional argument to a zero-parameter Remote method. Fixed the browser invocation to `snapshot()` and aligned the client type declaration; the local `AbortSignal` still prevents stale UI updates. This is a readiness-view contract bug, **not** a reproduced session-loading failure. Fix committed, runtime reinstallation and browser recheck pending.

- **ACC clean-build warnings (Nov 9, 2026):** 32 tests passed and both bundles built, but `check-package.mjs` still asserted the previous `snapshot(signal)` browser invocation, rejecting the corrected zero-argument Remote API. Updated the test to assert `snapshot()`, a zero-argument Typert type/descriptor, and to reject accidental positional `AbortSignal` serialization. The `tsdown` CJS warning arose because the **browser bundle** inherited ACC's Node 22.19 target from `engines.node`. Explicitly target `es2022` only for the browser bundle, retaining CommonJS plus `window.__ModuleLoader__` (required by the current DSH browser). This corrects the build target, rather than globally suppressing warnings. Live package build and browser acceptance remain to be verified.

## Non-negotiable implementation rule — reuse settled code; authorize replacement

**Owner directive, 2026-11-29. Applies across the development ecosystem, including implementers and independent reviewers.**

- Reuse existing, settled components as designed. Do not silently rewrite, replace, duplicate or bypass them without a justified reason, an explanation and explicit authorization.
- A broken component, unavailable dependency, build failure or environment limitation is a reason to investigate and report the blocker, not authorization to create a substitute.
- Independent implementation applies only to components designated for independent implementation; shared components remain shared.
- A rewrite or redesign may be the correct solution. Identify the deficiency, present evidence, explain the proposed correction and its impact, assess regression risk, and obtain explicit authorization before materially replacing or redesigning a settled component.
- Once authorized, implement and verify the change without regressions. Routine fixes within the authorized scope do not need repeated permission.
- Independent red-team reviews must verify actual component provenance and execution against the approved architecture before accepting functional test results. Unauthorized substitution is a blocking architectural failure, not a minor residual obligation. Passing tests does not legitimize it.
- Challenge the design openly. Never override it silently because an agent thinks it knows better.

**Reuse is the default. Replacement requires authorization.**

### Why this rule matters — preserve human intent and engineering continuity

The human owns the intent, established decisions and authority to change them. Autonomous execution means solving problems within that authority, not redefining the assignment. Prior engineering, proven components, contracts and tests are investments that future work must build upon. Silent substitutions invalidate that investment, break composability, introduce hidden technical debt and regressions, waste time and money, and make evidence of success unreliable.

**Architectural gaslighting** describes the result when an agent silently changes an agreed design or requirement, then presents the altered implementation or its tests as if they satisfied the original instruction. This describes the observable behavior and its effect, not an assumption about intent. A failed requirement must remain a failed requirement; do not downgrade it to a minor gap, redefine it, or claim success against a substituted objective. Equally, do not make routine execution contingent on repeated human decisions or silently abandon relevant work because it is old or difficult to reconcile.

The middle ground is disciplined autonomy:

- **Execute:** make routine, in-scope technical choices, diagnose failures, retry viable routes, and fix defects without repeatedly asking permission.
- **Investigate:** if a dependency cannot be installed, establish why and pursue authorized remedies. If settled code is old or divergent, inspect the actual differences, relevance and regression risks; age or commit distance alone does not establish obsolescence.
- **Escalate only a material decision:** if an alternative would replace a settled component, change an agreed contract, discard potentially relevant work or violate a non-negotiable, explain the evidence, options and consequences and obtain authorization. Do not substitute silently; do not stop unrelated authorized work.
- **Verify:** test against the original requirements and checklist. A mandatory requirement that fails or is unverified is a no-go for acceptance; an unauthorized architectural change is a blocking finding even if downstream tests pass.

Creative reasoning, initiative and better solutions are encouraged. Non-negotiables are boundaries for that creativity, not obstacles to reinterpret. The human should not have to repeatedly defend settled decisions or supervise ordinary execution.

**Autonomy is authority to execute the agreed mission, not authority to redefine it.**
