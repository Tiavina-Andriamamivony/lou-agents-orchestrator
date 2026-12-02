import type { ViewContext } from './header.ts';

export interface ConfigEntry {
  readonly label: string;
  readonly value: string;
}

export function renderConfig(
  entries: readonly ConfigEntry[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  const lines = [`  ${theme.accent('▸')} ${theme.heading('CONFIGURATION')}`, ''];
  entries.forEach((entry) => {
    lines.push(`    ${theme.muted(entry.label.padEnd(16, ' '))} ${theme.value(entry.value)}`);
  });
  lines.push('');
  return lines;
}
