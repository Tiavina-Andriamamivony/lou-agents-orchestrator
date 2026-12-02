const READ_ONLY_ROLES: ReadonlySet<string> = new Set(['planner', 'test-designer', 'reviewer']);
const WRITING_ROLES: ReadonlySet<string> = new Set(['test-writer', 'developer']);
const READ_ONLY_AGENT = 'plan';
const WRITING_AGENT = 'build';

export function openCodeAgent(role: string): string {
  if (WRITING_ROLES.has(role)) {
    return WRITING_AGENT;
  }
  if (READ_ONLY_ROLES.has(role)) {
    return READ_ONLY_AGENT;
  }
  return READ_ONLY_AGENT;
}
