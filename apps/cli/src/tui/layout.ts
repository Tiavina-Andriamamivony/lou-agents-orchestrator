function truncate(text: string, width: number): string {
  if (width <= 0) {
    return '';
  }
  if (text.length <= width) {
    return text;
  }
  if (width === 1) {
    return '…';
  }
  return `${text.slice(0, width - 1)}…`;
}

function padEnd(text: string, width: number): string {
  if (text.length >= width) {
    return truncate(text, width);
  }
  return text + ' '.repeat(width - text.length);
}

function padStart(text: string, width: number): string {
  if (text.length >= width) {
    return truncate(text, width);
  }
  return ' '.repeat(width - text.length) + text;
}

export interface Column {
  readonly title: string;
  readonly width: number;
  readonly align: 'left' | 'right';
}

export function renderRow(cells: readonly string[], columns: readonly Column[]): string {
  return columns
    .map((column, index) => {
      const cell = cells[index] ?? '';
      return column.align === 'right' ? padStart(cell, column.width) : padEnd(cell, column.width);
    })
    .join('  ')
    .trimEnd();
}

export function renderHeader(columns: readonly Column[]): string {
  return renderRow(
    columns.map((column) => column.title.toUpperCase()),
    columns,
  );
}

export function visibleRange(total: number, offset: number, height: number): number[] {
  const start = Math.max(0, Math.min(offset, Math.max(0, total - 1)));
  const end = Math.min(total, start + Math.max(1, height));
  const indexes: number[] = [];
  for (let index = start; index < end; index += 1) {
    indexes.push(index);
  }
  return indexes;
}

export function humanDuration(ms: number): string {
  if (ms < 60_000) {
    return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
  }
  const seconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) {
    return `${minutes}m ${String(rest).padStart(2, '0')}s`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}k`;
  }
  return String(tokens);
}

export function formatCost(costUsd: number): string {
  return `$${costUsd.toFixed(4)}`;
}
