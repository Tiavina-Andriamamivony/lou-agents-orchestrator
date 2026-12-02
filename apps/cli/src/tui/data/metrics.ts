import type { RunRecord } from '../model.ts';

export interface OverviewMetrics {
  readonly totalRuns: number;
  readonly running: number;
  readonly successRate: number;
  readonly totalTokens: number;
  readonly averageDurationMs: number;
}

export function computeMetrics(runs: readonly RunRecord[]): OverviewMetrics {
  const finished = runs.filter((run) => run.state !== 'running');
  const successful = finished.filter((run) => run.state === 'success');
  const durations = finished
    .map((run) => run.durationMs)
    .filter((value): value is number => value !== undefined);
  return {
    totalRuns: runs.length,
    running: runs.filter((run) => run.state === 'running').length,
    successRate: finished.length === 0 ? 0 : successful.length / finished.length,
    totalTokens: runs.reduce((sum, run) => sum + totalTokensOf(run), 0),
    averageDurationMs:
      durations.length === 0
        ? 0
        : durations.reduce((sum, value) => sum + value, 0) / durations.length,
  };
}

function totalTokensOf(run: RunRecord): number {
  if (run.usage !== undefined) {
    return run.usage.inputTokens + run.usage.outputTokens;
  }
  return run.usageByAgent.reduce((sum, usage) => sum + usage.inputTokens + usage.outputTokens, 0);
}
