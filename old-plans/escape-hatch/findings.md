# Findings

## Does the feature already exist?

**No.** Searched thoroughly:
- `REMOTE_PANE_ACTION_SHORTCUTS` (remotePaneActions.ts:12-25): 12 shortcuts, none select the control pane
- Only tmux-level binding is `M-M` (Alt+M) → triggers remote menu (`m` shortcut)
- `PaneAction.VIEW` / shortcut `j` → jumps focus to the *work* pane itself (not the sidebar)
- No `select-pane -t @dmux_control_pane` anywhere in the codebase

## Key Files

| File | Role |
|------|------|
| `src/utils/remotePaneActions.ts` | Binding constants, install/cleanup helpers, queue I/O |
| `src/index.ts:784` | `setupRemotePaneActionBindings()` — where bindings are installed at startup |
| `src/index.ts:52` | Imports `DMUX_CONTROL_PANE_OPTION` — the tmux session option holding control pane ID |
| `src/hooks/useInputHandling.ts` | All keyboard handling in the sidebar TUI (not relevant for this feature) |
| `src/actions/types.ts` | PaneAction registry — no "focus sidebar" action exists |

## How the control pane ID is tracked

`@dmux_control_pane` is a tmux session-scoped option set at startup. To select it from a binding:
```bash
tmux select-pane -t "$(tmux show-options -v -t '#{session_name}' @dmux_control_pane)"
```
Or inline in a `run-shell` with no-prefix binding.

## Key binding conflict analysis

- `M-M` (Alt+M) already taken by dmux (remote menu)
- Claude Code uses: `Ctrl+C`, `Ctrl+D`, `Escape`, `Enter`, arrow keys — NOT Alt combos typically
- OpenCode uses similar set
- `M-Z` (Alt+Z), `M-N` (Alt+N), `M-\`` are all likely safe candidates
- `M-Z` feels most natural (like "zoom out") and is unlikely to conflict

## Implementation complexity

Very low. This is a pure tmux binding with a `run-shell` inline command — no new dmux CLI flag, no IPC, no React/Ink changes needed. Just:
1. Add constant + two helper functions to `remotePaneActions.ts`
2. Wire into `setupRemotePaneActionBindings()` in `index.ts`
3. Add to shortcuts popup
