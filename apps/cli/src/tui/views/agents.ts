import { humanDuration } from '../layout.ts';
import type { AgentRecord } from '../model.ts';
import type { ViewContext } from './header.ts';

export function renderAgents(
  agents: readonly AgentRecord[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  if (agents.length === 0) {
    return [
      `  ${theme.accent('▸')} ${theme.heading('AGENTS')}`,
      '',
      `  ${theme.muted('No agent ran during this run.')}`,
      '',
    ];
  }
  const lines = [`  ${theme.accent('▸')} ${theme.heading('AGENTS')}`, ''];
  agents.forEach((agent) => {
    lines.push(...renderAgent(agent, context));
  });
  return lines;
}

function renderAgent(agent: AgentRecord, context: ViewContext): readonly string[] {
  const { theme } = context;
  const lines = [
    `  ${theme.heading(`AGENT / ${agent.agent}`)}`,
    '',
    `    ${theme.muted('STATUS')}     ${statusText(agent, context)}`,
  ];
  if (agent.durationMs !== undefined) {
    lines.push(`    ${theme.muted('DURATION')}   ${theme.value(humanDuration(agent.durationMs))}`);
  }
  lines.push(`    ${theme.muted('RETRIES')}    ${theme.value(String(agent.retries))}`);
  if (agent.tools.length > 0) {
    lines.push('', `    ${theme.muted('TOOLS')}`);
    agent.tools.forEach((tool) => {
      lines.push(`      ${theme.success(context.icons.check)} ${theme.value(tool)}`);
    });
  }
  lines.push('');
  return lines;
}

function statusText(agent: AgentRecord, context: ViewContext): string {
  if (agent.status === 'success') {
    return context.theme.success('SUCCESS');
  }
  if (agent.status === 'failure') {
    return context.theme.danger('FAILED');
  }
  return context.theme.warning('RUNNING');
}
