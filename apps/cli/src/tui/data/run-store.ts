import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { AuditEvent } from '@lou/audit';
import type { AgentUsage, RunRecord, RunState, UsageTotals } from '../model.ts';
import {
  buildAgents,
  buildLogs,
  buildTimeline,
  buildToolCalls,
  durationBetween,
} from './projections.ts';

export interface RunStore {
  readonly runs: () => readonly RunRecord[];
}

interface StoredSummary {
  readonly issueNumber: number;
  readonly state: RunState;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly title?: string;
  readonly reason?: string;
  readonly pullRequestUrl?: string;
  readonly usage?: UsageTotals;
  readonly usageByAgent: readonly AgentUsage[];
}

const SUMMARY_FILE = /^run-(\d+)\.summary\.json$/;
const AUDIT_FILE = /^run-(\d+)\.jsonl$/;

export function createNodeRunStore(directory: string): RunStore {
  return { runs: () => readRuns(directory) };
}

export function readRuns(directory: string): readonly RunRecord[] {
  const names = listNames(directory);
  const summaries = summariesFrom(directory, names);
  const records = summaries.map((summary) => {
    const events = readEvents(directory, summary.issueNumber);
    return buildRecord(summary, events);
  });
  const covered = new Set(summaries.map((summary) => summary.issueNumber));
  const inProgress = inProgressNumbers(names, covered);
  return [...records, ...inProgress.map((issueNumber) => runningRecord(issueNumber))].sort(
    byRecency,
  );
}

function listNames(directory: string): readonly string[] {
  try {
    return readdirSync(directory);
  } catch {
    return [];
  }
}

function summariesFrom(directory: string, names: readonly string[]): readonly StoredSummary[] {
  const summaries: StoredSummary[] = [];
  for (const name of names) {
    const match = SUMMARY_FILE.exec(name);
    if (match === null) {
      continue;
    }
    const issueNumber = Number(match[1]);
    const parsed = parseSummary(readFileSync(join(directory, name), 'utf8'));
    if (parsed === null) {
      continue;
    }
    summaries.push({ issueNumber, ...parsed });
  }
  return summaries;
}

function parseSummary(content: string): Omit<StoredSummary, 'issueNumber'> | null {
  const value = parseJson(content);
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const status = record['status'];
  const startedAt = record['startedAt'];
  if (typeof status !== 'string' || typeof startedAt !== 'string') {
    return null;
  }
  return {
    state: stateOf(status),
    startedAt,
    ...optionalFields(record),
    ...usageOf(record),
  };
}

function optionalFields(record: Record<string, unknown>): {
  readonly finishedAt?: string;
  readonly title?: string;
  readonly reason?: string;
  readonly pullRequestUrl?: string;
} {
  const finishedAt = optionalString(record, 'finishedAt');
  const title = optionalString(record, 'title');
  const reason = optionalString(record, 'reason');
  const pullRequestUrl = optionalString(record, 'pullRequestUrl');
  return {
    ...(finishedAt === undefined ? {} : { finishedAt }),
    ...(title === undefined ? {} : { title }),
    ...(reason === undefined ? {} : { reason }),
    ...(pullRequestUrl === undefined ? {} : { pullRequestUrl }),
  };
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function usageOf(record: Record<string, unknown>): {
  readonly usage?: UsageTotals;
  readonly usageByAgent: readonly AgentUsage[];
} {
  const usage = record['usage'];
  const byAgent = record['usageByAgent'];
  const totals = totalsOf(usage);
  const agents = Array.isArray(byAgent) ? byAgent.flatMap((entry) => agentUsageOf(entry)) : [];
  return {
    ...(totals !== undefined ? { usage: totals } : {}),
    usageByAgent: agents,
  };
}

function totalsOf(value: unknown): UsageTotals | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const inputTokens = record['inputTokens'];
  const outputTokens = record['outputTokens'];
  if (typeof inputTokens !== 'number' || typeof outputTokens !== 'number') {
    return undefined;
  }
  const costUsd = record['costUsd'];
  return {
    inputTokens,
    outputTokens,
    costUsd: typeof costUsd === 'number' ? costUsd : 0,
  };
}

function agentUsageOf(value: unknown): readonly AgentUsage[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const record = value as Record<string, unknown>;
  const agent = record['agent'];
  const totals = totalsOf(record);
  if (typeof agent !== 'string' || totals === undefined) {
    return [];
  }
  return [{ agent, ...totals }];
}

function stateOf(status: string): RunState {
  if (status === 'pr-created') {
    return 'success';
  }
  if (status === 'failed') {
    return 'failed';
  }
  if (status === 'blocked') {
    return 'blocked';
  }
  if (status === 'human-intervention') {
    return 'needs-human';
  }
  return 'running';
}

function readEvents(directory: string, issueNumber: number): readonly AuditEvent[] {
  let content: string;
  try {
    content = readFileSync(join(directory, `run-${issueNumber}.jsonl`), 'utf8');
  } catch {
    return [];
  }
  const events: AuditEvent[] = [];
  for (const line of content.split('\n')) {
    if (line.trim().length === 0) {
      continue;
    }
    const parsed = parseJson(line);
    if (typeof parsed === 'object' && parsed !== null) {
      events.push(parsed as AuditEvent);
    }
  }
  return events;
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function inProgressNumbers(
  names: readonly string[],
  covered: ReadonlySet<number>,
): readonly number[] {
  const numbers: number[] = [];
  for (const name of names) {
    const match = AUDIT_FILE.exec(name);
    if (match === null) {
      continue;
    }
    const issueNumber = Number(match[1]);
    if (!covered.has(issueNumber)) {
      numbers.push(issueNumber);
    }
  }
  return numbers;
}

function runningRecord(issueNumber: number): RunRecord {
  return {
    issueNumber,
    state: 'running',
    startedAt: new Date().toISOString(),
    agents: [],
    toolCalls: [],
    timeline: [],
    usageByAgent: [],
    eventCount: 0,
    logs: [],
  };
}

function buildRecord(summary: StoredSummary, events: readonly AuditEvent[]): RunRecord {
  return {
    issueNumber: summary.issueNumber,
    ...(summary.title !== undefined ? { title: summary.title } : {}),
    state: summary.state,
    startedAt: summary.startedAt,
    ...(summary.finishedAt !== undefined ? { finishedAt: summary.finishedAt } : {}),
    ...durationOf(summary.startedAt, summary.finishedAt),
    ...(summary.reason !== undefined ? { reason: summary.reason } : {}),
    ...(summary.pullRequestUrl !== undefined ? { pullRequestUrl: summary.pullRequestUrl } : {}),
    agents: buildAgents(events),
    toolCalls: buildToolCalls(events),
    timeline: buildTimeline(events),
    ...(summary.usage !== undefined ? { usage: summary.usage } : {}),
    usageByAgent: summary.usageByAgent,
    eventCount: events.length,
    logs: buildLogs(events),
  };
}

function durationOf(
  startedAt: string,
  finishedAt: string | undefined,
): { readonly durationMs?: number } {
  const durationMs = durationBetween(startedAt, finishedAt ?? '');
  return durationMs === undefined ? {} : { durationMs };
}

function byRecency(a: RunRecord, b: RunRecord): number {
  if (a.startedAt < b.startedAt) {
    return 1;
  }
  return a.startedAt > b.startedAt ? -1 : 0;
}
