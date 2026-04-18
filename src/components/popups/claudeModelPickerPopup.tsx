#!/usr/bin/env node

/**
 * Standalone popup for picking a Claude Code model.
 * Uses a curated static list of Claude models (claude --model <model>).
 * Runs in a tmux popup modal and writes the selected model string to a file.
 */

import React, { useMemo, useState } from 'react';
import { render, Box, Text, useInput, useApp } from 'ink';
import * as fs from 'fs';
import { PopupContainer, PopupWrapper, writeSuccessAndExit } from './shared/index.js';
import { POPUP_CONFIG } from './config.js';

export interface ClaudeModel {
  id: string;    // model string passed to claude --model (empty string = default)
  label: string; // display name
}

const CLAUDE_MODELS: ClaudeModel[] = [
  { id: 'claude-opus-4-6', label: 'claude-opus-4-6 (most capable)' },
  { id: 'claude-sonnet-4-6', label: 'claude-sonnet-4-6 (balanced)' },
  { id: 'claude-haiku-4-5', label: 'claude-haiku-4-5 (fast)' },
  { id: 'claude-opus-4-5', label: 'claude-opus-4-5' },
  { id: 'claude-sonnet-4-5', label: 'claude-sonnet-4-5' },
];

interface PopupData {
  title?: string;
  defaultModel?: string;
}

interface ClaudeModelPickerPopupProps {
  resultFile: string;
  data: PopupData;
}

const MAX_VISIBLE_ROWS = 10;

const DEFAULT_OPTION: ClaudeModel = { id: '', label: 'Default (use claude config)' };

const ClaudeModelPickerPopupApp: React.FC<ClaudeModelPickerPopupProps> = ({
  resultFile,
  data,
}) => {
  const { exit } = useApp();

  const allModels = [DEFAULT_OPTION, ...CLAUDE_MODELS];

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
          <Text dimColor>Select a model for Claude Code</Text>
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

  render(
    <ClaudeModelPickerPopupApp
      resultFile={resultFile}
      data={data}
    />
  );
}

main();
