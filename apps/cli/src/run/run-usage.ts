import type { AgentActivity } from '@lou/agent-runtime';
import type { AuditEventPayload } from '@lou/audit';

export interface AgentUsage {
  readonly agent: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: number;
}

export interface UsageTotals {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: number;
}

interface RecordedUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: number;
}

export class RunUsageTracker {
  private readonly agents = new Map<string, RecordedUsage>();
  private currentAgent: string | undefined;
  private current: RecordedUsage | undefined;

  onActivity(activity: AgentActivity): void {
    if (activity.kind !== 'usage') {
      return;
    }
    this.current = {
      inputTokens: activity.inputTokens,
      outputTokens: activity.outputTokens,
      costUsd: activity.costUsd,
    };
  }

  onAuditEvent(payload: AuditEventPayload): void {
    if (payload.event === 'agent_started') {
      this.currentAgent = payload.agent ?? 'agent';
      this.current = undefined;
      return;
    }
    if (payload.event === 'agent_finished' || payload.event === 'review_finished') {
      this.commit();
    }
  }

  totals(): UsageTotals {
    const all = [...this.agents.values()];
    return {
      inputTokens: sum(all, 'inputTokens'),
      outputTokens: sum(all, 'outputTokens'),
      costUsd: sum(all, 'costUsd'),
    };
  }

  byAgent(): readonly AgentUsage[] {
    return [...this.agents.entries()].map(([agent, usage]) => ({ agent, ...usage }));
  }

  private commit(): void {
    const agent = this.currentAgent;
    const usage = this.current;
    if (agent === undefined || usage === undefined) {
      return;
    }
    this.agents.set(agent, usage);
    this.current = undefined;
  }
}

function sum(
  usages: readonly RecordedUsage[],
  key: 'inputTokens' | 'outputTokens' | 'costUsd',
): number {
  return usages.reduce((total, usage) => total + usage[key], 0);
}
