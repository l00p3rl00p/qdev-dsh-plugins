# SOUP lessons learned

Specific integration findings from SOUP 0.5.x–0.6.3. Shared principles live in [../../LESSONS.md](../../LESSONS.md); verification evidence lives in [BASELINE_VERIFICATION.md](BASELINE_VERIFICATION.md) and [FEATURE2_VERIFICATION.md](FEATURE2_VERIFICATION.md).

- **A Settings page needs the actual native configuration seam.** The initial page rendered with disabled controls because the installed DSH Settings namespace exposed no usable fields. Inspect the running SDK and a working plugin before adopting `configForms`, `settings.section`, or a version-specific `.volatile()` mechanism.
- **The form namespace is the Loader entry ID.** It is not necessarily the npm package name. Read `cordis.patch.yml`, rather than guessing the ID when calling `configForms.get(...)`.
- **Saving a setting is not applying it.** SOUP's master OFF persisted while observation continued because the Host cached a value at startup. Read committed configuration at the update boundary and cancel/fence old detector generations and pending human replies.
- **Independent chats need independent state.** Sparse overrides inherit global values unless explicitly set; an explicit `false` or `0` is not absence. A chat's detector, strikes, and revision must not spill into another chat.
- **Mounting must be lazy.** Eager enumeration/replay of retained chats during startup can block the entire Harness. Activate only the chat receiving a committed event and replay only the history needed for that chat.
- **One authority for the Python interpreter.** The saved plugin `python` setting determines the interpreter; `python3` is the portable default. A hidden environment-variable fallback masks the user's setting. The worker needs an interpreter with official `soup_cli`, but this is a runtime dependency, not a Git-install requirement.
- **An installed plugin is not an operating detector.** Host import, Settings display, a real Python evaluation, and actual inbox delivery are separate observations. Never infer the later steps from the earlier ones.
- **A single package identity prevents double registration.** Remove obsolete linked/tarball packages through the native plugin manager rather than hand-editing profile internals.
- **Shipped code must be reproducible.** Because Git installation uses committed `dist/` rather than `prepare`, regenerate `dist/` with source changes. Keep the README to the active install/configure/build procedure; retain old investigations in dedicated evidence records or Git history.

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
