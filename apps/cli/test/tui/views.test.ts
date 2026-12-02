import { describe, expect, it } from 'vitest';
import { createIcons } from '../../src/tui/icons';
import { createTheme } from '../../src/tui/theme';
import { renderOverview } from '../../src/tui/views/overview';
import { renderInspectorHeader, renderTabs } from '../../src/tui/views/inspector';
import { renderUsage } from '../../src/tui/views/usage';
import { filterLogs, renderLogs } from '../../src/tui/views/logs';
import type { RunRecord } from '../../src/tui/model';

const CONTEXT = {
  theme: createTheme('none'),
  icons: createIcons(false),
  width: 100,
  height: 40,
};

function run(issueNumber: number, title: string): RunRecord {
  return {
    issueNumber,
    title,
    state: 'success',
    startedAt: '2026-09-29T09:00:00.000Z',
    finishedAt: '2026-09-29T09:00:42.800Z',
    durationMs: 42_800,
    agents: [],
    toolCalls: [],
    timeline: [],
    usageByAgent: [],
    eventCount: 0,
    logs: [],
  };
}

describe('renderOverview', () => {
  it('shows the metrics and the recent runs', () => {
    const lines = renderOverview({
      ...CONTEXT,
      metrics: {
        totalRuns: 3,
        running: 1,
        successRate: 0.5,
        totalTokens: 18_420,
        averageDurationMs: 42_800,
      },
      runs: [run(12, 'build authentication')],
      selectedIndex: 0,
    });
    const text = lines.join('\n');

    expect(text).toContain('RECENT RUNS');
    expect(text).toContain('run-12');
    expect(text).toContain('build authentication');
    expect(text).toContain('42.8s');
  });

  it('tells the user how to start a run when there is none', () => {
    const lines = renderOverview({
      ...CONTEXT,
      metrics: {
        totalRuns: 0,
        running: 0,
        successRate: 0,
        totalTokens: 0,
        averageDurationMs: 0,
      },
      runs: [],
      selectedIndex: 0,
    });

    expect(lines.join('\n')).toContain('lou run <issue-number>');
  });
});

describe('renderInspectorHeader', () => {
  it('shows the run identity, status and duration', () => {
    const lines = renderInspectorHeader({
      ...CONTEXT,
      run: run(12, 'build auth'),
      tab: 'timeline',
    });
    const text = lines.join('\n');

    expect(text).toContain('LOU / RUNS / run-12');
    expect(text).toContain('build auth');
    expect(text).toContain('SUCCESS');
    expect(text).toContain('42.8s');
  });
});

describe('renderTabs', () => {
  it('lists every panel', () => {
    expect(renderTabs('timeline', CONTEXT).join('\n')).toContain('TIMELINE');
  });
});

describe('renderUsage', () => {
  it('says nothing was recorded instead of estimating a cost', () => {
    const lines = renderUsage(undefined, [], CONTEXT);

    expect(lines.join('\n')).toContain('no token usage');
  });

  it('shows the recorded totals and the per agent breakdown', () => {
    const lines = renderUsage(
      { inputTokens: 12_300, outputTokens: 6_120, costUsd: 0.0842 },
      [{ agent: 'planner', inputTokens: 2_100, outputTokens: 0, costUsd: 0.01 }],
      CONTEXT,
    );
    const text = lines.join('\n');

    expect(text).toContain('18.4k');
    expect(text).toContain('$0.0842');
    expect(text).toContain('planner');
  });
});

describe('filterLogs', () => {
  const logs = [
    { at: '2026-09-29T09:00:00.000Z', level: 'info', message: 'started', agent: 'planner' },
    { at: '2026-09-29T09:00:01.000Z', level: 'error', message: 'failed', agent: 'developer' },
  ] as const;

  it('keeps every entry with the filter on all', () => {
    expect(filterLogs(logs, { level: 'all', query: '' })).toHaveLength(2);
  });

  it('keeps only the errors', () => {
    expect(filterLogs(logs, { level: 'error', query: '' })).toHaveLength(1);
  });

  it('searches the message', () => {
    expect(filterLogs(logs, { level: 'all', query: 'started' })).toHaveLength(1);
  });

  it('renders the time of day', () => {
    expect(renderLogs(logs, CONTEXT).join('\n')).toContain('09:00:00.000');
  });
});
