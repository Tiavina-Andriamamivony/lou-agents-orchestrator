export type RunState = 'running' | 'success' | 'failed' | 'blocked' | 'needs-human';

export type Tone = 'good' | 'info' | 'warn' | 'bad';

export interface UsageTotals {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: number;
}

export interface AgentUsage extends UsageTotals {
  readonly agent: string;
}

export interface AgentRecord {
  readonly agent: string;
  readonly status: 'success' | 'failure' | 'running';
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
  readonly tools: readonly string[];
  readonly retries: number;
  readonly usage?: UsageTotals;
}

export interface ToolCallRecord {
  readonly tool: string;
  readonly agent?: string;
  readonly status: 'success' | 'failure' | 'denied';
  readonly at: string;
  readonly durationMs?: number;
  readonly input?: string;
  readonly output?: string;
  readonly exitCode?: number;
}

export interface TimelineEntry {
  readonly offsetMs: number;
  readonly label: string;
  readonly detail: string;
  readonly tone: Tone;
  readonly kind: 'agent' | 'gate' | 'test' | 'git' | 'done' | 'step';
}

export interface RunRecord {
  readonly issueNumber: number;
  readonly title?: string;
  readonly state: RunState;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
  readonly pullRequestUrl?: string;
  readonly reason?: string;
  readonly agents: readonly AgentRecord[];
  readonly toolCalls: readonly ToolCallRecord[];
  readonly timeline: readonly TimelineEntry[];
  readonly usage?: UsageTotals;
  readonly usageByAgent: readonly AgentUsage[];
  readonly eventCount: number;
  readonly logs: readonly LogEntry[];
}

export interface LogEntry {
  readonly at: string;
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly message: string;
  readonly agent?: string;
}
