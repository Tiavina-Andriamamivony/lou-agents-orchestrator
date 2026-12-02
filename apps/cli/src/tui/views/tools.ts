import { humanDuration } from '../layout.ts';
import type { ToolCallRecord } from '../model.ts';
import type { ViewContext } from './header.ts';

export function renderToolCalls(
  calls: readonly ToolCallRecord[],
  context: ViewContext,
): readonly string[] {
  const { theme } = context;
  if (calls.length === 0) {
    return [
      `  ${theme.accent('▸')} ${theme.heading('TOOL CALLS')}`,
      '',
      `  ${theme.muted('No tool call was recorded for this run.')}`,
      '',
    ];
  }
  const lines = [`  ${theme.accent('▸')} ${theme.heading('TOOL CALLS')}`, ''];
  calls.forEach((call) => {
    lines.push(...renderCall(call, context));
  });
  return lines;
}

function renderCall(call: ToolCallRecord, context: ViewContext): readonly string[] {
  const { theme } = context;
  const lines = [`  ${theme.heading(`TOOL CALL / ${call.tool}`)}`, ''];
  if (call.agent !== undefined) {
    lines.push(`    ${theme.muted('AGENT')}      ${theme.value(call.agent)}`);
  }
  lines.push(`    ${theme.muted('STATUS')}     ${statusText(call, context)}`);
  if (call.durationMs !== undefined) {
    lines.push(`    ${theme.muted('DURATION')}   ${theme.value(humanDuration(call.durationMs))}`);
  }
  lines.push(...section('INPUT', call.input, context));
  lines.push(...section('OUTPUT', call.output, context));
  if (call.exitCode !== undefined) {
    lines.push(...section('EXIT CODE', String(call.exitCode), context));
  }
  lines.push('');
  return lines;
}

function section(title: string, body: string | undefined, context: ViewContext): readonly string[] {
  if (body === undefined || body === '') {
    return [];
  }
  const { theme } = context;
  return [
    `    ${theme.muted(title)}`,
    ...body.split('\n').map((line) => `      ${theme.value(line)}`),
    '',
  ];
}

function statusText(call: ToolCallRecord, context: ViewContext): string {
  if (call.status === 'denied') {
    return context.theme.danger('DENIED');
  }
  if (call.status === 'failure') {
    return context.theme.danger('FAILED');
  }
  return context.theme.success('SUCCESS');
}
