import type { TimelineEntry } from '../model.ts';
import type { ViewContext } from './header.ts';

export function renderTimeline(
  entries: readonly TimelineEntry[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  if (entries.length === 0) {
    return [
      `  ${theme.accent('▸')} ${theme.heading('EXECUTION FLOW')}`,
      '',
      `  ${theme.muted('No step was recorded for this run.')}`,
      '',
    ];
  }
  const lines = [`  ${theme.accent('▸')} ${theme.heading('EXECUTION FLOW')}`, ''];
  entries.forEach((entry, index) => {
    const last = index === entries.length - 1;
    lines.push(
      `    ${stepMark(entry, context)} ${theme.muted(offset(entry.offsetMs))}  ${theme.heading(entry.label)}`,
    );
    if (entry.detail !== '') {
      lines.push(
        `    ${last ? ' ' : theme.muted(context.icons.trunk)}         ${theme.muted(entry.detail)}`,
      );
    }
    if (!last) {
      lines.push(`    ${theme.muted(context.icons.trunk)}`);
    }
  });
  lines.push('');
  return lines;
}

function stepMark(entry: TimelineEntry, context: ViewContext): string {
  if (entry.tone === 'bad') {
    return context.theme.danger(context.icons.cross);
  }
  if (entry.tone === 'warn') {
    return context.theme.warning(context.icons.pending);
  }
  if (entry.tone === 'good') {
    return context.theme.success(context.icons.check);
  }
  return context.theme.accent(context.icons.arrow);
}

function offset(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
