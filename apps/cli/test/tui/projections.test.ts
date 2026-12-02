import { describe, expect, it } from 'vitest';
import type { AuditEvent } from '@lou/audit';
import {
  buildAgents,
  buildLogs,
  buildTimeline,
  buildToolCalls,
} from '../../src/tui/data/projections';

const EVENTS: readonly AuditEvent[] = [
  {
    timestamp: '2026-09-29T09:00:00.000Z',
    runId: 'run-12',
    event: 'agent_started',
    agent: 'planner',
  },
  {
    timestamp: '2026-09-29T09:00:05.000Z',
    runId: 'run-12',
    event: 'agent_finished',
    agent: 'planner',
    result: 'success',
  },
  {
    timestamp: '2026-09-29T09:00:20.000Z',
    runId: 'run-12',
    event: 'test_finished',
    target: 'pnpm test',
    result: 'success',
  },
  {
    timestamp: '2026-09-29T09:00:40.000Z',
    runId: 'run-12',
    event: 'pr_created',
    target: 'https://hub.example/pr/42',
  },
];

describe('buildTimeline', () => {
  it('turns audit events into ordered steps with elapsed time', () => {
    const entries = buildTimeline(EVENTS);

    expect(entries.map((entry) => entry.label)).toEqual([
      'Planning Agent',
      'Planning Agent',
      'Validation',
      'Run completed',
    ]);
    expect(entries[1]?.offsetMs).toBe(5000);
    expect(entries[3]?.tone).toBe('good');
  });

  it('reports a failed validation as a bad tone', () => {
    const entries = buildTimeline([
      {
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-12',
        event: 'test_finished',
        result: 'failure',
        reason: '3 tests failed',
      },
    ]);

    expect(entries[0]?.tone).toBe('bad');
    expect(entries[0]?.detail).toBe('3 tests failed');
  });
});

describe('buildAgents', () => {
  it('pairs the start and the finish of an agent', () => {
    const agents = buildAgents(EVENTS);

    expect(agents).toHaveLength(1);
    expect(agents[0]?.agent).toBe('planner');
    expect(agents[0]?.status).toBe('success');
    expect(agents[0]?.durationMs).toBe(5000);
  });
});

describe('buildToolCalls', () => {
  it('keeps the command and its exit code', () => {
    const calls = buildToolCalls([
      {
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-12',
        event: 'command_executed',
        tool: 'git.commit',
        command: 'git commit -m fix: thing',
        exitCode: 1,
        result: 'failure',
      },
    ]);

    expect(calls[0]?.status).toBe('failure');
    expect(calls[0]?.input).toBe('git commit -m fix: thing');
    expect(calls[0]?.exitCode).toBe(1);
  });

  it('marks a denied tool as denied', () => {
    const calls = buildToolCalls([
      {
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-12',
        event: 'tool_denied',
        tool: 'rm',
        reason: 'destructive',
      },
    ]);

    expect(calls[0]?.status).toBe('denied');
  });
});

describe('buildLogs', () => {
  it('maps an audit failure to an error level', () => {
    const logs = buildLogs([
      {
        timestamp: '2026-09-29T09:00:00.000Z',
        runId: 'run-12',
        event: 'tool_denied',
        tool: 'rm',
        reason: 'destructive',
      },
    ]);

    expect(logs[0]?.level).toBe('error');
    expect(logs[0]?.message).toContain('destructive');
  });
});
