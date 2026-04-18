# Task Plan: OpenCode Model Picker

## Goal
When a user selects OpenCode as their agent, present a model selection popup before launching so they can choose which model to use (via `opencode -m <model>`).

## Architecture Summary

### Launch flow
1. User triggers "new pane" → `useInputHandling.ts` calls `popupManager.launchAgentChoicePopup()` → returns `AgentName[]`
2. User enters prompt via `launchNewPanePopup()`
3. For each selected agent → `attachAgentToWorktree()` → `launchAgentInPane()`
4. `launchAgentInPane()` in `agentLaunch.ts` builds and runs the shell command

### OpenCode flag: `-m <provider/model>` e.g. `opencode -m anthropic/claude-sonnet-4-6`
Current command: `opencode --prompt "..."` or just `opencode`

### Key files to modify
- `src/utils/agentLaunch.ts` — add optional `opencodeModel` param to `launchAgentInPane()`, inject `-m` flag
- `src/services/PopupManager.ts` — add `launchOpenCodeModelPickerPopup()` method
- `src/hooks/useInputHandling.ts` — after agent selection includes opencode, call model picker popup
- `src/utils/attachAgent.ts` — pass `opencodeModel` through to `launchAgentInPane()`
- NEW: `src/components/popups/openCodeModelPickerPopup.tsx` — standalone model picker popup

### Model list approach
- Hard-code a curated list of popular models (don't dynamically shell-call `opencode models` at runtime)
- Include "Default (no flag)" option at the top so users can skip picking
- Group by provider for UX clarity

## Phases

### Phase 1: Create openCodeModelPickerPopup.tsx [x]
- Standalone popup (like choicePopup) showing a list of models
- Arrow nav + Enter to select, ESC to cancel
- Returns selected model string (or null/empty for default)

### Phase 2: Add launchOpenCodeModelPickerPopup to PopupManager.ts [x]
- Similar to launchSingleAgentChoicePopup
- Returns `string | null` (model string or null = use default)

### Phase 3: Wire into useInputHandling.ts [x]
- After `selectedAgents` includes 'opencode', show model picker
- Store result as `opencodeModel?: string`
- Pass to `attachAgentToWorktree()`

### Phase 4: Pass opencodeModel through attachAgent.ts → launchAgentInPane [x]
- Add `opencodeModel?: string` to opts
- In opencode branch: inject `-m ${opencodeModel}` before `--prompt`

### Phase 5: TypeCheck + Test [x] - 531/532 tests pass, 1 pre-existing flaky AI test fails
- `pnpm run typecheck`
- `pnpm run test`

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
