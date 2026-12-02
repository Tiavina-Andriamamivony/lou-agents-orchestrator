import type { ViewContext } from './header.ts';

interface Hint {
  readonly key: string;
  readonly label: string;
}

export function renderFooter(hints: readonly Hint[], context: ViewContext): readonly string[] {
  const { theme } = context;
  const cells = hints.map((hint) => `${theme.accent(hint.key)} ${theme.muted(hint.label)}`);
  return ['', `  ${cells.join(theme.muted('   '))}`];
}

export const OVERVIEW_HINTS: readonly Hint[] = [
  { key: '↑↓', label: 'Navigate' },
  { key: '⏎', label: 'Inspect' },
  { key: '/', label: 'Search' },
  { key: 'n', label: 'New run' },
  { key: 'q', label: 'Quit' },
];

export const INSPECTOR_HINTS: readonly Hint[] = [
  { key: '↑↓', label: 'Scroll' },
  { key: 'Tab', label: 'Panel' },
  { key: 'f', label: 'Filter' },
  { key: 'c', label: 'Copy' },
  { key: 'Esc', label: 'Back' },
  { key: 'q', label: 'Quit' },
];

export const AGENTS_HINTS: readonly Hint[] = [
  { key: '↑↓', label: 'Navigate' },
  { key: '⏎', label: 'Inspect' },
  { key: 'Esc', label: 'Back' },
  { key: 'q', label: 'Quit' },
];

export const CONFIG_HINTS: readonly Hint[] = [
  { key: '↑↓', label: 'Scroll' },
  { key: 'Esc', label: 'Back' },
  { key: 'q', label: 'Quit' },
];
