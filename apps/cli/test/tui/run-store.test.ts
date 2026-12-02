import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readRuns } from '../../src/tui/data/run-store';

const roots: string[] = [];

afterEach(() => {
  roots.splice(0).forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), 'lou-tui-'));
  roots.push(root);
  mkdirSync(join(root, '.lou', 'runs'), { recursive: true });
  return root;
}

describe('readRuns', () => {
  it('returns an empty list when no run was recorded', () => {
    expect(readRuns(workspace())).toEqual([]);
  });

  it('reads the summary and the audit trail of a finished run', () => {
    const root = workspace();
    writeFileSync(
      join(root, '.lou', 'runs', 'run-12.summary.json'),
      JSON.stringify({
        status: 'pr-created',
        startedAt: '2026-09-29T09:00:00.000Z',
        finishedAt: '2026-09-29T09:10:00.000Z',
        title: 'build authentication',
        pullRequestUrl: 'https://hub.example/pr/42',
        usage: { inputTokens: 100, outputTokens: 50, costUsd: 0.01 },
      }),
    );
    writeFileSync(
      join(root, '.lou', 'runs', 'run-12.jsonl'),
      `${JSON.stringify({
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-12',
        event: 'agent_started',
        agent: 'planner',
      })}\n`,
    );

    const runs = readRuns(join(root, '.lou', 'runs'));

    expect(runs).toHaveLength(1);
    expect(runs[0]?.state).toBe('success');
    expect(runs[0]?.title).toBe('build authentication');
    expect(runs[0]?.durationMs).toBe(600_000);
    expect(runs[0]?.usage?.inputTokens).toBe(100);
    expect(runs[0]?.agents[0]?.agent).toBe('planner');
  });

  it('shows a run that has no summary yet as running', () => {
    const root = workspace();
    writeFileSync(
      join(root, '.lou', 'runs', 'run-13.jsonl'),
      `${JSON.stringify({
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-13',
        event: 'agent_started',
        agent: 'planner',
      })}\n`,
    );

    const runs = readRuns(join(root, '.lou', 'runs'));

    expect(runs[0]?.state).toBe('running');
  });

  it('skips a malformed audit line instead of failing', () => {
    const root = workspace();
    writeFileSync(join(root, '.lou', 'runs', 'run-14.jsonl'), 'not json\n');

    const runs = readRuns(join(root, '.lou', 'runs'));

    expect(runs).toHaveLength(1);
    expect(runs[0]?.eventCount).toBe(0);
    expect(runs[0]?.state).toBe('running');
  });
});
