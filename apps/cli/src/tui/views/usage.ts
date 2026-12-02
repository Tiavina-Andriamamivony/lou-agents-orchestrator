import { formatCost, formatTokens } from '../layout.ts';
import type { AgentUsage, UsageTotals } from '../model.ts';
import type { ViewContext } from './header.ts';

export function renderUsage(
  totals: UsageTotals | undefined,
  byAgent: readonly AgentUsage[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  const lines = [`  ${theme.accent('▸')} ${theme.heading('COSTS & USAGE')}`, ''];
  if (totals === undefined && byAgent.length === 0) {
    lines.push(`  ${theme.muted('This run recorded no token usage. Nothing is estimated here.')}`);
    lines.push('');
    return lines;
  }
  lines.push(...renderTotals(totals, byAgent, context));
  lines.push(...renderByAgent(byAgent, context));
  return lines;
}

function renderTotals(
  totals: UsageTotals | undefined,
  byAgent: readonly AgentUsage[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  const input = totals?.inputTokens ?? sum(byAgent, 'inputTokens');
  const output = totals?.outputTokens ?? sum(byAgent, 'outputTokens');
  const cost = totals?.costUsd ?? sum(byAgent, 'costUsd');
  return [
    `    ${theme.muted('Total tokens')}     ${theme.value(formatTokens(input + output))}`,
    `    ${theme.muted('Input tokens')}     ${theme.value(formatTokens(input))}`,
    `    ${theme.muted('Output tokens')}    ${theme.value(formatTokens(output))}`,
    `    ${theme.muted('Cost')}             ${theme.value(formatCost(cost))}`,
  ];
}

function renderByAgent(byAgent: readonly AgentUsage[], context: ViewContext): readonly string[] {
  if (byAgent.length === 0) {
    return [];
  }
  const { theme } = context;
  const lines = ['', `  ${theme.muted('BY AGENT')}`, ''];
  const peak = Math.max(...byAgent.map((usage) => usage.inputTokens + usage.outputTokens));
  byAgent.forEach((usage) => {
    const tokens = usage.inputTokens + usage.outputTokens;
    lines.push(
      `    ${theme.value(usage.agent.padEnd(16, ' '))} ${theme.muted(formatTokens(tokens).padStart(7, ' '))}  ${bar(tokens, peak, context)}`,
    );
  });
  lines.push('');
  return lines;
}

function bar(tokens: number, peak: number, context: ViewContext): string {
  const width = 20;
  const filled = peak === 0 ? 0 : Math.round((tokens / peak) * width);
  const block = context.icons.blocks;
  const rest = context.icons.empty;
  return (
    context.theme.accent(block.repeat(filled)) + context.theme.muted(rest.repeat(width - filled))
  );
}

function sum(
  byAgent: readonly AgentUsage[],
  key: 'inputTokens' | 'outputTokens' | 'costUsd',
): number {
  return byAgent.reduce((total, usage) => total + usage[key], 0);
}
