# Task Plan: Escape-to-Navigation Key Binding

## Goal

Add a tmux key binding (e.g. `Alt+Z` or `Alt+N`) that, when pressed from inside any interactive work pane (Claude Code, OpenCode, terminal), instantly refocuses the dmux sidebar navigation pane — without going through the remote-pane-action queue.

## Verification Result

**Feature does NOT exist yet.** Confirmed:
- `REMOTE_PANE_ACTION_SHORTCUTS` in `src/utils/remotePaneActions.ts` has 12 shortcuts (`j`, `m`, `x`, `a`, `b`, `f`, `A`, `h`, `H`, `P`, `r`, `S`) — none focus the control pane.
- The only existing tmux-level binding (`M-M` / Alt+M) triggers the remote menu action.
- `j` ("Jump to pane") via `PaneAction.VIEW` jumps to the *work* pane, not the sidebar.
- No `select-pane -t <control_pane>` binding exists anywhere.

## Key Architecture Facts

- Control pane ID is stored as tmux session option `@dmux_control_pane` (constant `DMUX_CONTROL_PANE_OPTION`)
- Bindings are installed via `setupRemotePaneActionBindings()` in `src/index.ts:784`
- Binding install helpers live in `src/utils/remotePaneActions.ts`:
  - `buildRemotePaneActionBindingCommands()` → installs bindings
  - `buildRemotePaneActionCleanupCommands()` → removes them on teardown
- Because this is a pure tmux focus action (not a dmux-state action), it does NOT need to go through the remote-pane-action queue / IPC signal — it can be a direct tmux `select-pane` call

## Approach

Add a new standalone tmux key binding (separate from REMOTE_MENU_TRIGGER_BINDINGS) that:
1. Reads `@dmux_control_pane` from the current tmux session
2. Runs `tmux select-pane -t <control_pane_id>`

This is a one-liner tmux binding, not a dmux CLI invocation. Simpler and faster than the existing remote-action queue.

---

## Phases

### Phase 1: Decide binding key [x]
- Candidate: `M-Z` (Alt+Z) — mnemonic "zoom back", not used by Claude/OpenCode
- Alt: `M-N` (Alt+N) — mnemonic "navigation", but may conflict in some terminals
- Alt: `M-\`` (Alt+backtick) — easy to reach
- Decision needed: pick a key that won't conflict with Claude Code or OpenCode's own bindings

### Phase 2: Implement binding in remotePaneActions.ts [x]
File: `src/utils/remotePaneActions.ts`

Add a new constant array (e.g. `REMOTE_NAV_BINDINGS`) and two new helpers:
- `buildNavFocusBindingCommands()` — returns the `bind-key -n M-Z run-shell "tmux select-pane -t ..."` command
- Add cleanup for this binding in `buildRemotePaneActionCleanupCommands()`

The tmux run-shell command:
```
bind-key -n M-Z run-shell "tmux select-pane -t $(tmux show-options -v -t '#{session_name}' @dmux_control_pane) 2>/dev/null || true"
```

### Phase 3: Install binding at startup [x]
File: `src/index.ts`, method `setupRemotePaneActionBindings()` (line 784)

Call `buildNavFocusBindingCommands()` alongside the existing binding commands.

### Phase 4: Update shortcuts popup / docs [x]
File: `src/services/PopupManager.ts` (shortcuts popup) and `docs/` if applicable

Add the new binding to the `?` shortcuts popup so users can discover it.

### Phase 5: Test [x]
- pnpm run typecheck
- pnpm run test
- Manual: press Alt+Z from inside Claude/OpenCode pane → confirms focus jumps to sidebar

---

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
| — | — | — |
