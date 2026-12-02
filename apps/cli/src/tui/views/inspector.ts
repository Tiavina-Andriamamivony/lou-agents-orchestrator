import { formatTokens, humanDuration } from '../layout.ts';
import type { RunRecord } from '../model.ts';
import type { ViewContext } from './header.ts';
import { statusLabel } from './overview.ts';

export type InspectorTab = 'timeline' | 'agents' | 'tools' | 'logs' | 'usage';

export const INSPECTOR_TABS: readonly InspectorTab[] = [
  'timeline',
  'agents',
  'tools',
  'logs',
  'usage',
];

interface InspectorInput extends ViewContext {
  readonly run: RunRecord;
  readonly tab: InspectorTab;
}

export function renderInspectorHeader(input: InspectorInput): readonly string[] {
  const { theme, icons } = input;
  const run = input.run;
  const agentCount = run.agents.length;
  const tokens =
    run.usage === undefined ? undefined : run.usage.inputTokens + run.usage.outputTokens;
  const facts = [
    statusLabel(run, icons),
    run.durationMs === undefined ? '—' : humanDuration(run.durationMs),
    `${agentCount} ${agentCount === 1 ? 'agent' : 'agents'}`,
    tokens === undefined ? 'tokens not recorded' : `${formatTokens(tokens)} tokens`,
  ];
  return [
    `${theme.accent('▍')} ${theme.heading('LOU')} ${theme.muted('/ RUNS /')} ${theme.accent(`run-${run.issueNumber}`)}`,
    `  ${theme.value(run.title ?? `Issue #${run.issueNumber}`)}`,
    '',
    `  ${facts.map((fact) => theme.value(fact)).join(theme.muted('   ·   '))}`,
    '',
    `  ${theme.muted('Started')}     ${theme.value(clock(run.startedAt))}`,
    ...finishedLine(run, theme),
    '',
  ];
}

function finishedLine(run: RunRecord, theme: ViewContext['theme']): readonly string[] {
  if (run.finishedAt === undefined) {
    return [];
  }
  return [`  ${theme.muted('Completed')}   ${theme.value(clock(run.finishedAt))}`];
}

export function renderTabs(active: InspectorTab, context: ViewContext): readonly string[] {
  const cells = INSPECTOR_TABS.map((tab) => {
    const label = tab.toUpperCase();
    return tab === active ? context.theme.accent(label) : context.theme.muted(label);
  });
  return [`  ${cells.join(context.theme.muted('  ·  '))}`, ''];
}

function clock(timestamp: string): string {
  const time = timestamp.split('T')[1];
  return time === undefined ? timestamp : time.slice(0, 8);
}
