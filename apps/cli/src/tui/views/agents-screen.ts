import type { ViewContext } from './header.ts';

interface AgentRole {
  readonly name: string;
  readonly duty: string;
}

const AGENT_ROLES: readonly AgentRole[] = [
  { name: 'planner', duty: 'Understands the ticket, asks the human, proposes the plan' },
  { name: 'test-designer', duty: 'Designs the acceptance tests for the plan' },
  { name: 'test-writer', duty: 'Writes the tests before the implementation exists' },
  { name: 'developer', duty: 'Implements the plan, one bounded attempt at a time' },
  { name: 'reviewer', duty: 'Reviews the diff and returns a verdict: approved or changes' },
];

export function renderAgentRoles(context: ViewContext): readonly string[] {
  const { theme } = context;
  const lines = [
    `  ${theme.accent('▸')} ${theme.heading('AGENTS')}`,
    '',
    `  ${theme.muted('Every agent has one job, the least privilege it needs, and a gate in front of it.')}`,
    '',
  ];
  AGENT_ROLES.forEach((role) => {
    lines.push(`    ${theme.accent(role.name.padEnd(14, ' '))} ${theme.value(role.duty)}`);
  });
  lines.push('');
  return lines;
}
