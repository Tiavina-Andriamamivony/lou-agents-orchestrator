import type { LogEntry } from '../model.ts';
import type { ViewContext } from './header.ts';

export type LogLevel = 'all' | 'debug' | 'info' | 'warn' | 'error';

interface LogFilter {
  readonly level: LogLevel;
  readonly agent?: string;
  readonly query: string;
}

export function filterLogs(logs: readonly LogEntry[], filter: LogFilter): readonly LogEntry[] {
  return logs.filter(
    (log) =>
      matchesLevel(log, filter.level) &&
      matchesAgent(log, filter) &&
      matchesQuery(log, filter.query),
  );
}

function matchesLevel(log: LogEntry, level: LogLevel): boolean {
  if (level === 'all') {
    return true;
  }
  if (level === 'warn') {
    return log.level === 'warn';
  }
  if (level === 'error') {
    return log.level === 'error';
  }
  if (level === 'debug') {
    return true;
  }
  return log.level === 'info' || log.level === 'warn';
}

function matchesAgent(log: LogEntry, filter: LogFilter): boolean {
  return filter.agent === undefined || log.agent === filter.agent;
}

function matchesQuery(log: LogEntry, query: string): boolean {
  if (query === '') {
    return true;
  }
  const haystack = `${log.message} ${log.agent ?? ''}`.toLowerCase();
  return haystack.includes(query.toLowerCase());
}

export function renderLogs(logs: readonly LogEntry[], context: ViewContext): readonly string[] {
  const { theme } = context;
  if (logs.length === 0) {
    return [
      `  ${theme.accent('▸')} ${theme.heading('RUN LOGS')}`,
      '',
      `  ${theme.muted('No log entry matches the current filter.')}`,
      '',
    ];
  }
  const lines = [`  ${theme.accent('▸')} ${theme.heading('RUN LOGS')}`, ''];
  logs.forEach((log) => {
    lines.push(
      `  ${theme.muted(clockOf(log.at))}  ${levelText(log.level, context)}  ${theme.value(log.message)}`,
    );
  });
  lines.push('');
  return lines;
}

function levelText(level: LogEntry['level'], context: ViewContext): string {
  const { theme } = context;
  if (level === 'error') {
    return theme.danger('ERROR ');
  }
  if (level === 'warn') {
    return theme.warning('WARN  ');
  }
  if (level === 'debug') {
    return theme.muted('DEBUG ');
  }
  return theme.accent('INFO  ');
}

function clockOf(timestamp: string): string {
  const time = timestamp.split('T')[1];
  return time === undefined ? timestamp : time.slice(0, 12);
}
