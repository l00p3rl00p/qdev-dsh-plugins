> **Archived history, not current instructions** (added 2026-11-28). This spec was never merged. For what was built, see `../CHECKLIST.md` section F.

# SOUP remaining build — sequenced spec

Package `qdev-trajectory-drift-soup`, directory `plugins/qdev-soup-drift`. Start from SOUP 0.6.3.
Engine: `soup_worker.py` calls the official `soup-cli`; never reimplement it.
Build, package and install rules are in `LESSONS.md` and the package README. Follow them.

This file supersedes the remaining-feature sections of the older SOUP build specs and `FEATURE3-HANDOFF.md`. Keep the owner correction: **no card anywhere; the SOUP tab stays beside DSH's own Trajectory tab.** "Trajectory" is DSH's name for its built-in tab. SOUP's panels must not use that name.

## Order

Build in this order. Finish each step's tests before starting the next.

1. Feature 6 — per-chat intervention toggle (proof + label)
2. Feature 5 — escalation wording
3. Feature 4 — Gentle Mentor message, plan and amendments, editable per chat
4. Feature 7 — live drift telemetry per chat
5. Feature 3 — Live & Mentor view inside the SOUP tab

## Rules

- Commit only on the feature branch. Never commit to `main`.
- Keep the full test suite passing after each step. Never delete or weaken a test. If an assertion must change, change only that one and say so in the commit message.
- Allowed seams only: `ctx.storageDomain`, `ctx.on('session/event')`, `ctx.agents`, `agent.inject`, `ctx.userQuestions`, the existing `connection.fetch` route pattern, slots `settings.section`, `plugins.row.config`, `conversation.view`. No `conversation.composer.dock`.
- No mocks. Use real Cordis context and the real Python worker, in the style of the existing tests.
- Never change the `source` fields of injected messages (`kind`, `form`, `attempt`, `kl`, `threshold`).
- Global master off means everything off.
- Public repository: no private paths, container names or machine values. Use placeholders such as `<path-to-python>`.

## Step 1 — Feature 6: per-chat intervention toggle

- Placement: the existing per-chat `reanchoring` field in the SOUP tab.
- Must-haves: label `Mentor intervention (this chat)`; hint `Off: SOUP still observes, detects and records drift.`
- Do not change other behaviour. `runtime.mjs` already skips only `mentor.drift` when `reanchoring` is false.
- Interaction: off in chat A stops injections in chat A only.
- Tests (style of `test/runtime-config.test.mjs`): with `reanchoring: false`, a drifting window gives an evaluation and `notify`, with zero `inject` or `escalate`. Setting it back to `true` lets the next drift inject. Chat B is unaffected.

## Step 2 — Feature 5: escalation wording

- Placement: `reanchor.mjs` only.
- Drift 1 injects exactly: `I think what you are doing is interesting; however, I would like to return focus to the current plan.`
- Drift 2 injects: the mentor message, a blank line, `Current plan:`, a blank line, the plan, then if there are amendments `Plan amendments:` and one `- ` line each. The message is a new exported default constant; the plan is the captured original intent.
- Drift 3 is unchanged. Do not touch `carry`, `decisionPending`, `decide`, or stale and missing handling.
- Tests: drift 1 exact string; drift 2 contains message and plan; drift 3 calls `escalate` once. Update only the old drift-1 assertion in `test/policy.test.mjs`.

## Step 3 — Feature 4: Gentle Mentor editing per chat

- Placement: a **Gentle Mentor** section in the SOUP tab of each chat (inside the Live & Mentor view once step 5 exists).
- Must-haves: read-only **Original plan**; editable **Current plan**; editable **Mentor message**; **Amendments** list with add and remove; `Use default` per field; one read-only line showing the fixed first-drift sentence.
- Do not: no modal, no rich-text editor, no save on each keystroke, nothing written to the transcript.
- Interactions: `Save` shows the saved value with a `chat` badge. `Use default` returns to the default and shows a `default` badge. A failed save shows the server message inline and keeps the typed text.
- Used by: the next second-drift intervention in that chat only.
- Host:
  - `mentor-context.mjs`: zod record `{ message?, plan?, amendments?: string[] }`, optional keys, strict. Limits: message 4000 characters, plan 20000, 50 amendments of 2000 characters. A missing key means default. An empty amendment list is stored as absent.
  - Storage domain `qdev_soup_mentor_context` v1, table `sessions`, keyed by session id. Do not change the existing domains.
  - `reanchor.mjs`: option `contextFor(sessionId)`; drift 2 uses `message ?? default`, `plan ?? original intent`, `amendments ?? []`. Add a method returning the captured original plan. Pass through `runtime.mjs`.
  - Route `/api/qdev-soup/session-view` beside the settings route, same admission and `exists` check. `GET ?sessionId=` returns `{ ok, view }`. `POST` with header `x-qdev-soup-action: session-mentor` and body `{ sessionId, field, value }` validates, saves and returns the view; `value: null` means default. Refuse edits when the master is off.
- Tests: record validation (limits, unknown key rejected, empty amendments become absent); drift-2 text contains the saved plan and amendment; chat B unaffected; value survives reopening the domain; route refuses anonymous and non-owner callers (copy `test/session-host.test.mjs`).

## Step 4 — Feature 7: live drift telemetry per chat

- Host only: a per-chat ring buffer of the last 50 evaluations `{ at, turn, kl, threshold, drift }` and the last 50 events `{ at, kind, attempt }`. Evaluations come from `onEvaluation`. Events are added in the `session/event` handler only when `record.state = 'delivered'`. Memory only. Add the lists, effective threshold, mentor state and intervention on/off to the `session-view` response.
- No new telemetry path and no new session events.
- Tests: order kept and capped at 50; a crossing is an entry with `drift === true`; chat A never contains chat B's entries.

## Step 5 — Feature 3: Live & Mentor view

- Placement: the existing SOUP tab (`conversation.view`, id `soup-session-settings`), beside DSH's own Trajectory tab (a DSH tab, not SOUP's). Position and registration unchanged.
- Must-haves: a switch at the top with `Settings` (default, unchanged) and `Live & Mentor`. The Live & Mentor view shows the current score and effective threshold as two numbers; one inline SVG line of KL over the last 50 evaluations with a horizontal threshold line; markers for crossings and each reminder, escalation and clarification; the Gentle Mentor section from step 3 below it.
- Do not: no card in any form (no dock, no top-of-chat, no card under Settings). Remove any card code left from the earlier work-in-progress branch. No chart library, no animation, no colours outside `--dsw-alias-*` tokens, no headings beyond the section title, no transcript data.
- Interactions: fetches `session-view` only when opened; refreshes every 5 s while open; stops when closed or unmounted; requests are fenced per chat. Empty state `Waiting for measurements`. Note in view: `History resets when the Harness restarts.`
- Used by: a read-only glance by the human.
- Fix inside this step: `mentorError` is declared and read in `sessionLiveView` but never assigned. Capture a failed `userQuestions.ask` per chat, prefer it over `escalated`, keep the three-strike guard. Test: chat B unaffected; reset and recovery work.
- Tests: default view is Settings and makes no `session-view` request; switching fetches once; no card or dock registration exists. Update `scripts/check-client.mjs` and add client tests in the style of `test/session-controls.test.mjs`.

## Done

Run the full suite and report the counts for each step. Report each step as DONE, PARTIAL, FAILED or BLOCKED. Do not bump the version, merge, or tag.

## Owner decision — 2026-11-12 (overrides Step 5 placement and the no-card rule above)

Source: owner screenshots of Settings → SOUP Drift and of the chat's SOUP tab.

### Layout of the per-chat SOUP tab (existing, do not move)

- Top bar: `SOUP settings`, `Only this chat`, override count, `Reload`.
- Row 1: CONTROLS (left: Monitoring, Drift detector, Gentle Mentor) and DETECTION (right: Sensitivity, Baseline messages, Comparison window, Effective KL threshold).
- Row 2: RUNTIME (Python interpreter, per chat).

### Step 5 — replaces the earlier Step 5

- **No switch and no separate screen.** The monitor sits in the SOUP tab of the chat, below RUNTIME.
- **Placement:** a full-width SOUP panel titled `WHAT SOUP SEES RIGHT NOW`, scoped to this chat. Do not name it Trajectory.
- **Content:** the same content as the global card in Settings → SOUP Drift, computed from this chat's data only:
  - the state headline (for example `Waiting for measurements`);
  - accountability: qualifying drifts, carried across turns, and the reminder-then-escalation rule;
  - tiles: session events, assistant messages, SOUP calculations, average KL, latest KL, inbox deliveries;
  - the status line and the mentor delivery line.
- **Gentle Mentor panel (Step 3)** goes below the monitor, in the same tab.
- **Chart:** the KL line and threshold from the earlier Step 5 go inside the monitor panel, if space allows. Otherwise they are omitted.
- **Not allowed:** a card in the chat body, the composer dock, or the top of the chat. Still no card under Settings in the per-chat view.

### Prompts that block the chat

- Any SOUP popup or modal must not cover the transcript or the composer.
- Use an inline panel in the SOUP tab, or a strip that slides up from the bottom and can be dismissed.
- If the blocking prompt is the Harness's own question dialog from `ctx.userQuestions`, the plugin cannot restyle it. Stop and ask the owner before changing that flow.

### Open points (owner to confirm)

1. Whether the monitor panel should include the KL chart.
2. Which prompt is blocking: SOUP's own popup, or the Harness's question dialog.

## Harmonized feature 3 status — single authority (appended 2026-11-12)

This file is the one thing to work from. Where older text conflicts, the order is: owner decision 2026-11-12 > v2 §7 (2026-11-11) > Step 5 above > `SOUP-CHAT2-BUILD-SPEC.md` and `SOUP-CHAT2-BUILD-SPEC-v2.md` > `FEATURE3-HANDOFF.md`.

| Topic | Older text | Governing decision | Result |
|---|---|---|---|
| Placement | v2 §7: Settings / Live & Mentor switch in the SOUP tab | Owner 2026-11-12: full-width panel below RUNTIME, no switch | Panel only |
| Card | v2 §4 composer-dock card; handoff card; Settings → SOUP Drift panel | Owner (this session, after 2026-11-12): the card stays, moves to each chat's SOUP tab, is improved, and is removed from Settings. The "no card anywhere" text in the 2026-11-12 block is superseded. | Per-chat card only; no card in Settings |
| Host route | Handoff: `session-status` | Steps 4–5: `session-view` | Use `session-view` (recommended: port the read model from `session-status`) |
| Version | v2 §5: bump to 0.7.0 | "Done" section: do not bump | No bump |
| Build order | v2: features 2 → 7 | "Order" section: 6, 5, 4, 7, 3 | Order above |
| Mentor error | Handoff item 1 | Step 5 fix | Fix in step 5 |
| `conversation.composer.dock` | v2 allowed seams | v2 §7 and "Rules" | Not allowed |
| KL chart inside monitor | Step 5 must-have | Owner open point 1 | **OPEN** |
| Blocking prompt | Owner decision | Owner open point 2 | **OPEN** |
| Chat "not marked ignorable" error | Handoff §6 | None | **OPEN**, out of scope; see root `LESSONS.md` §4 on `appendPluginRecord` |

**Current code on `spec/soup-feature3-clean`** (checked by grep only; not run in this pass):
- `client.js` about lines 484–515: the "Live trajectory" card. This is the code the owner decision removes; its content moves into the monitor panel.
- `src/index.ts` line 24: the `/api/qdev-soup/session-status` route. Line 98 declares `mentorError` and line 400 reads it. Nothing assigns it, so the step 5 fix is still needed.
- `test/session-controls.test.mjs` and `test/session-host.test.mjs`: tests for the card and `session-status`.
- No `conversation.composer.dock` reference in `src`, `client.js`, `scripts` or `test`.
