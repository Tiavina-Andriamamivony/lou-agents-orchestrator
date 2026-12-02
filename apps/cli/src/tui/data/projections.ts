import type { AuditEvent } from '@lou/audit';
import type { AgentRecord, LogEntry, TimelineEntry, ToolCallRecord } from '../model.ts';

const AGENT_LABELS: Readonly<Record<string, string>> = {
  planner: 'Planning Agent',
  'test-designer': 'Test Design Agent',
  'test-writer': 'Test Writer Agent',
  developer: 'Developer Agent',
  reviewer: 'Review Agent',
};

type EntryBuilder = (event: AuditEvent, offset: number) => TimelineEntry;

function agentLabel(agent: string): string {
  return AGENT_LABELS[agent] ?? `${agent} Agent`;
}

const ENTRY_BUILDERS: Readonly<Record<string, EntryBuilder>> = {
  agent_started: (event, offset) => ({
    offsetMs: offset,
    label: agentLabel(event.agent ?? 'agent'),
    detail: 'started',
    tone: 'info',
    kind: 'agent',
  }),
  agent_finished: (event, offset) => {
    const ok = event.result === 'success';
    return {
      offsetMs: offset,
      label: agentLabel(event.agent ?? 'agent'),
      detail: ok ? 'finished' : (event.reason ?? 'failed'),
      tone: ok ? 'good' : 'bad',
      kind: 'agent',
    };
  },
  review_started: (_event, offset) => ({
    offsetMs: offset,
    label: 'Review',
    detail: 'started',
    tone: 'info',
    kind: 'agent',
  }),
  review_finished: (event, offset) => {
    const ok = event.result === 'success';
    return {
      offsetMs: offset,
      label: 'Review',
      detail: ok ? 'approved' : (event.reason ?? 'changes requested'),
      tone: ok ? 'good' : 'warn',
      kind: 'agent',
    };
  },
  test_started: (_event, offset) => ({
    offsetMs: offset,
    label: 'Validation',
    detail: 'tests started',
    tone: 'info',
    kind: 'test',
  }),
  test_finished: (event, offset) => {
    const ok = event.result === 'success';
    return {
      offsetMs: offset,
      label: 'Validation',
      detail: ok ? 'tests passed' : (event.reason ?? 'tests failed'),
      tone: ok ? 'good' : 'bad',
      kind: 'test',
    };
  },
  human_approval: (_event, offset) => ({
    offsetMs: offset,
    label: 'Human gate',
    detail: 'approved',
    tone: 'good',
    kind: 'gate',
  }),
  human_rejection: (_event, offset) => ({
    offsetMs: offset,
    label: 'Human gate',
    detail: 'rejected',
    tone: 'warn',
    kind: 'gate',
  }),
  permission_requested: (event, offset) => ({
    offsetMs: offset,
    label: 'Permission',
    detail: event.target ?? 'requested',
    tone: 'warn',
    kind: 'gate',
  }),
  file_changed: (event, offset) => ({
    offsetMs: offset,
    label: 'Files',
    detail: event.target ?? 'changed',
    tone: 'info',
    kind: 'step',
  }),
  git_commit: (event, offset) => ({
    offsetMs: offset,
    label: 'Commit',
    detail: event.target ?? 'created',
    tone: 'info',
    kind: 'git',
  }),
  git_push: (event, offset) => ({
    offsetMs: offset,
    label: 'Push',
    detail: event.target ?? 'branch pushed',
    tone: 'info',
    kind: 'git',
  }),
  pr_created: (event, offset) => ({
    offsetMs: offset,
    label: 'Run completed',
    detail: event.target ?? 'pull request created',
    tone: 'good',
    kind: 'done',
  }),
};

export function buildTimeline(events: readonly AuditEvent[]): readonly TimelineEntry[] {
  const start = events[0]?.timestamp;
  const entries: TimelineEntry[] = [];
  for (const event of events) {
    const entry = entryFor(event, start);
    if (entry !== undefined) {
      entries.push(entry);
    }
  }
  return entries;
}

function entryFor(event: AuditEvent, start: string | undefined): TimelineEntry | undefined {
  const builder = ENTRY_BUILDERS[event.event];
  if (builder === undefined) {
    return undefined;
  }
  return builder(event, offsetOf(event.timestamp, start));
}

function offsetOf(timestamp: string, start: string | undefined): number {
  if (start === undefined) {
    return 0;
  }
  const from = Date.parse(start);
  const to = Date.parse(timestamp);
  if (Number.isNaN(from) || Number.isNaN(to)) {
    return 0;
  }
  return Math.max(0, to - from);
}

export function buildAgents(events: readonly AuditEvent[]): readonly AgentRecord[] {
  const records = new Map<string, AgentRecord>();
  for (const event of events) {
    if (event.event === 'agent_started') {
      records.set(event.agent ?? 'agent', startedAgent(event));
      continue;
    }
    if (event.event === 'agent_finished') {
      const agent = event.agent ?? 'agent';
      records.set(agent, finishedAgent(event, records.get(agent)));
    }
  }
  return [...records.values()];
}

function startedAgent(event: AuditEvent): AgentRecord {
  return {
    agent: event.agent ?? 'agent',
    status: 'running',
    startedAt: event.timestamp,
    tools: [],
    retries: 0,
  };
}

function finishedAgent(event: AuditEvent, current: AgentRecord | undefined): AgentRecord {
  const agent = event.agent ?? 'agent';
  const startedAt = current === undefined ? event.timestamp : current.startedAt;
  const tools = current === undefined ? [] : current.tools;
  const retries = current === undefined ? 0 : current.retries;
  const durationMs = durationBetween(startedAt, event.timestamp);
  return {
    agent,
    status: event.result === 'success' ? 'success' : 'failure',
    startedAt,
    finishedAt: event.timestamp,
    ...(durationMs === undefined ? {} : { durationMs }),
    tools,
    retries,
  };
}

export function buildToolCalls(events: readonly AuditEvent[]): readonly ToolCallRecord[] {
  const calls: ToolCallRecord[] = [];
  for (const event of events) {
    if (event.event === 'tool_called') {
      calls.push(toolCalled(event));
      continue;
    }
    if (event.event === 'tool_denied') {
      calls.push(toolDenied(event));
      continue;
    }
    if (event.event === 'command_executed') {
      calls.push(commandExecuted(event));
    }
  }
  return calls;
}

function toolCalled(event: AuditEvent): ToolCallRecord {
  return {
    tool: event.tool ?? 'tool',
    ...(event.agent !== undefined ? { agent: event.agent } : {}),
    status: 'success',
    at: event.timestamp,
    ...(event.target !== undefined ? { input: event.target } : {}),
    ...(event.command !== undefined ? { input: event.command } : {}),
  };
}

function toolDenied(event: AuditEvent): ToolCallRecord {
  return {
    tool: event.tool ?? 'tool',
    ...(event.agent !== undefined ? { agent: event.agent } : {}),
    status: 'denied',
    at: event.timestamp,
    ...(event.reason !== undefined ? { output: event.reason } : {}),
  };
}

function commandExecuted(event: AuditEvent): ToolCallRecord {
  return {
    tool: event.tool ?? 'command',
    ...(event.agent !== undefined ? { agent: event.agent } : {}),
    status: event.result === 'failure' ? 'failure' : 'success',
    at: event.timestamp,
    ...(event.command !== undefined ? { input: event.command } : {}),
    ...(event.excerpt !== undefined ? { output: event.excerpt } : {}),
    ...(event.exitCode !== undefined ? { exitCode: event.exitCode } : {}),
  };
}

const LEVEL_BY_EVENT: Readonly<Record<string, LogEntry['level']>> = {
  tool_denied: 'error',
  human_rejection: 'error',
  permission_requested: 'info',
  human_approval: 'info',
  file_changed: 'debug',
  command_executed: 'debug',
};

export function buildLogs(events: readonly AuditEvent[]): readonly LogEntry[] {
  return events.map((event) => ({
    at: event.timestamp,
    level: levelOf(event),
    message: messageOf(event),
    ...(event.agent !== undefined ? { agent: event.agent } : {}),
  }));
}

function levelOf(event: AuditEvent): LogEntry['level'] {
  const mapped = LEVEL_BY_EVENT[event.event];
  if (mapped !== undefined) {
    return mapped;
  }
  if (event.result === 'failure' || event.result === 'denied') {
    return 'error';
  }
  return 'info';
}

function messageOf(event: AuditEvent): string {
  const subject = event.agent ?? event.tool ?? event.target ?? event.event;
  const detail = event.reason ?? event.excerpt ?? event.command ?? '';
  return detail === '' ? subject : `${subject} — ${detail}`;
}

export function durationBetween(start: string | undefined, end: string): number | undefined {
  if (start === undefined) {
    return undefined;
  }
  const from = Date.parse(start);
  const to = Date.parse(end);
  if (Number.isNaN(from) || Number.isNaN(to)) {
    return undefined;
  }
  return Math.max(0, to - from);
}
