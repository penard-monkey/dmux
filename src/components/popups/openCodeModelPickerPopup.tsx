#!/usr/bin/env node

/**
 * Standalone popup for picking an OpenCode model.
 * Dynamically fetches models from `opencode models`, falls back to a curated
 * static list if opencode is not available or the command fails.
 * Runs in a tmux popup modal and writes the selected model string to a file.
 */

import React, { useMemo, useState } from 'react';
import { render, Box, Text, useInput, useApp } from 'ink';
import * as fs from 'fs';
import { execFileSync } from 'child_process';
import { PopupContainer, PopupWrapper, writeSuccessAndExit } from './shared/index.js';
import { POPUP_CONFIG } from './config.js';

export interface OpenCodeModel {
  id: string;    // model string passed to opencode -m (empty string = default)
  label: string; // display name
}

const FALLBACK_MODELS: OpenCodeModel[] = [
  { id: 'anthropic/claude-sonnet-4-5', label: 'anthropic/claude-sonnet-4-5' },
  { id: 'anthropic/claude-opus-4-5', label: 'anthropic/claude-opus-4-5' },
  { id: 'anthropic/claude-haiku-4-5', label: 'anthropic/claude-haiku-4-5' },
  { id: 'openai/gpt-4o', label: 'openai/gpt-4o' },
  { id: 'openai/gpt-4o-mini', label: 'openai/gpt-4o-mini' },
  { id: 'openai/o3', label: 'openai/o3' },
  { id: 'openai/o4-mini', label: 'openai/o4-mini' },
  { id: 'google/gemini-2.5-pro', label: 'google/gemini-2.5-pro' },
  { id: 'google/gemini-2.5-flash', label: 'google/gemini-2.5-flash' },
  { id: 'deepseek/deepseek-r1', label: 'deepseek/deepseek-r1' },
  { id: 'deepseek/deepseek-v3', label: 'deepseek/deepseek-v3' },
];

function fetchModelsFromOpenCode(): OpenCodeModel[] {
  try {
    const output = execFileSync('opencode', ['models'], {
      timeout: 8000,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const models = output
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((id) => ({ id, label: id }));
    return models.length > 0 ? models : FALLBACK_MODELS;
  } catch {
    return FALLBACK_MODELS;
  }
}

interface PopupData {
  title?: string;
  defaultModel?: string;
}

interface OpenCodeModelPickerPopupProps {
  resultFile: string;
  data: PopupData;
  models: OpenCodeModel[];
}

const MAX_VISIBLE_ROWS = 14;

const DEFAULT_OPTION: OpenCodeModel = { id: '', label: 'Default (use opencode config)' };

const OpenCodeModelPickerPopupApp: React.FC<OpenCodeModelPickerPopupProps> = ({
  resultFile,
  data,
  models,
}) => {
  const { exit } = useApp();

  // Prepend the Default option
  const allModels = [DEFAULT_OPTION, ...models];

  const defaultIndex = Math.max(
    0,
    allModels.findIndex((m) => m.id === (data.defaultModel ?? ''))
  );
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);

  const visibleWindow = useMemo(() => {
    const total = allModels.length;
    const visibleCount = Math.min(MAX_VISIBLE_ROWS, total);
    if (visibleCount <= 0) return { start: 0, end: 0 };
    const centeredStart = selectedIndex - Math.floor(visibleCount / 2);
    const boundedStart = Math.max(0, Math.min(centeredStart, total - visibleCount));
    return { start: boundedStart, end: boundedStart + visibleCount };
  }, [allModels.length, selectedIndex]);

  useInput((_, key) => {
    if (key.upArrow) {
      setSelectedIndex((prev) => Math.max(0, prev - 1));
      return;
    }
    if (key.downArrow) {
      setSelectedIndex((prev) => Math.min(allModels.length - 1, prev + 1));
      return;
    }
    if (key.return) {
      const selected = allModels[selectedIndex];
      if (!selected) return;
      writeSuccessAndExit(resultFile, selected.id, exit);
    }
  });

  const visibleModels = allModels.slice(visibleWindow.start, visibleWindow.end);
  const hasItemsAbove = visibleWindow.start > 0;
  const hasItemsBelow = visibleWindow.end < allModels.length;

  return (
    <PopupWrapper resultFile={resultFile}>
      <PopupContainer footer="↑↓ navigate • Enter select • ESC cancel (use default)">
        <Box marginBottom={1}>
          <Text dimColor>Select a model for OpenCode  </Text>
          <Text dimColor>({allModels.length - 1} available)</Text>
        </Box>

        {hasItemsAbove && (
          <Box>
            <Text dimColor>↑ more</Text>
          </Box>
        )}

        <Box flexDirection="column">
          {visibleModels.map((model, visibleIndex) => {
            const index = visibleWindow.start + visibleIndex;
            const isSelected = index === selectedIndex;
            const marker = isSelected ? '◉' : '◎';

            return (
              <Box key={`${model.id || 'default'}-${index}`}>
                <Text
                  color={isSelected ? POPUP_CONFIG.successColor : 'white'}
                  bold={isSelected}
                >
                  {marker}
                </Text>
                <Text
                  color={isSelected ? POPUP_CONFIG.titleColor : 'white'}
                  bold={isSelected}
                  dimColor={model.id === ''}
                >
                  {' '}
                  {model.label}
                </Text>
              </Box>
            );
          })}
        </Box>

        {hasItemsBelow && (
          <Box>
            <Text dimColor>↓ more</Text>
          </Box>
        )}
      </PopupContainer>
    </PopupWrapper>
  );
};

function main() {
  const resultFile = process.argv[2];
  const dataFile = process.argv[3];

  if (!resultFile) {
    console.error('Error: Result file required');
    process.exit(1);
  }

  let data: PopupData = {};
  if (dataFile) {
    try {
      data = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
    } catch {
      // Use empty defaults
    }
  }

  const models = fetchModelsFromOpenCode();

  render(
    <OpenCodeModelPickerPopupApp
      resultFile={resultFile}
      data={data}
      models={models}
    />
  );
}

main();
