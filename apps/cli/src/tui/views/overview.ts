import { formatTokens, humanDuration, renderHeader, renderRow } from '../layout.ts';
import type { Column } from '../layout.ts';
import type { OverviewMetrics } from '../data/metrics.ts';
import type { RunRecord } from '../model.ts';
import type { ViewContext } from './header.ts';

interface OverviewInput extends ViewContext {
  readonly metrics: OverviewMetrics;
  readonly runs: readonly RunRecord[];
  readonly selectedIndex: number;
}

const METRIC_COLUMNS: readonly Column[] = [
  { title: 'Total runs', width: 12, align: 'left' },
  { title: 'Running', width: 10, align: 'left' },
  { title: 'Success rate', width: 14, align: 'left' },
  { title: 'Tokens', width: 12, align: 'left' },
  { title: 'Avg duration', width: 14, align: 'left' },
];

const RUN_COLUMNS: readonly Column[] = [
  { title: 'ID', width: 10, align: 'left' },
  { title: 'Task', width: 42, align: 'left' },
  { title: 'Status', width: 14, align: 'left' },
  { title: 'Duration', width: 10, align: 'right' },
];

export function renderOverview(input: OverviewInput): readonly string[] {
  return [...renderMetrics(input), ...renderRuns(input)];
}

function renderMetrics(input: OverviewInput): readonly string[] {
  const { theme } = input;
  const cells = [
    String(input.metrics.totalRuns),
    String(input.metrics.running),
    `${Math.round(input.metrics.successRate * 100)}%`,
    formatTokens(input.metrics.totalTokens),
    humanDuration(input.metrics.averageDurationMs),
  ];
  return [
    `  ${theme.accent('▸')} ${theme.heading('OVERVIEW')}`,
    '',
    `  ${renderRow(
      METRIC_COLUMNS.map((column) => column.title),
      METRIC_COLUMNS,
    )}`,
    `  ${renderRow(cells, METRIC_COLUMNS)}`,
    '',
  ];
}

function renderRuns(input: OverviewInput): readonly string[] {
  const { theme } = input;
  if (input.runs.length === 0) {
    return [
      `  ${theme.accent('▸')} ${theme.heading('RECENT RUNS')}`,
      '',
      `  ${theme.muted('No runs recorded yet. Start one with')} ${theme.value('lou run <issue-number>')}${theme.muted('.')}`,
      '',
    ];
  }
  const lines = [
    `  ${theme.accent('▸')} ${theme.heading('RECENT RUNS')}`,
    '',
    `  ${theme.muted(renderHeader(RUN_COLUMNS))}`,
  ];
  input.runs.forEach((run, index) => {
    lines.push(renderRunRow(run, index === input.selectedIndex, input));
  });
  lines.push('');
  return lines;
}

function renderRunRow(run: RunRecord, selected: boolean, input: OverviewInput): string {
  const { theme, icons } = input;
  const cells = [
    `run-${run.issueNumber}`,
    run.title ?? `#${run.issueNumber}`,
    statusLabel(run, icons),
    run.durationMs === undefined ? '—' : humanDuration(run.durationMs),
  ];
  const row = `  ${renderRow(cells, RUN_COLUMNS)}`;
  if (!selected) {
    return row;
  }
  const marker = theme.accent('▍');
  const body = row.slice(2);
  return `${marker}${theme.selected(body)}`;
}

export function statusLabel(
  run: RunRecord,
  icons: {
    readonly pending: string;
    readonly running: string;
    readonly check: string;
    readonly cross: string;
  },
): string {
  if (run.state === 'success') {
    return `${icons.check} SUCCESS`;
  }
  if (run.state === 'running') {
    return `${icons.running} RUNNING`;
  }
  if (run.state === 'needs-human') {
    return `${icons.pending} NEEDS HUMAN`;
  }
  if (run.state === 'blocked') {
    return `${icons.pending} BLOCKED`;
  }
  return `${icons.cross} FAILED`;
}
