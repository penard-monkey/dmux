# Findings

## OpenCode CLI flag for model selection
- Flag: `-m <provider/model>` or `--model <provider/model>`
- Example: `opencode -m anthropic/claude-sonnet-4-6 --prompt "..."`
- `opencode models` lists all available models (hundreds)

## Key curated models for picker
Popular/useful ones from `opencode models` output:
- anthropic/claude-sonnet-4-6
- anthropic/claude-opus-4-6  
- anthropic/claude-haiku-4-5
- openai/gpt-4o
- openai/gpt-4o-mini
- openai/o3
- openai/o4-mini
- google/gemini-2.5-pro (likely available via google provider)
- deepseek/deepseek-r1

## Current opencode launch in agentLaunch.ts:610-636
- With prompt: `opencode --prompt "$DMUX_PROMPT_CONTENT"` (via file) or `opencode --prompt "escaped"`
- Without prompt: `opencode`
- Model flag needs to be injected before `--prompt`

## Popup pattern
- Standalone popup scripts under `src/components/popups/`
- Use `choicePopup.tsx` or `singleAgentChoicePopup.tsx` as template
- PopupManager has `launchPopup<T>` generic launcher
- Popups pass data via temp JSON file (using `tempData` arg)
- Result written to file, read by parent process

## useInputHandling.ts flow (line ~905-956)
1. Select agents
2. Show prompt input  
3. For each agent, call attachAgentToWorktree
- Model picker should go between step 1 and step 2

## attachAgentToWorktree signature
- Takes `{ targetPane, prompt, agent, existingPanes, sessionProjectRoot, sessionConfigPath }`
- Calls `launchAgentInPane` internally

## launchAgentInPane signature (agentLaunch.ts:541)
- Takes `{ paneId, agent, prompt, slug, projectRoot, dmuxPaneId?, codexHookEventFile?, permissionMode? }`
