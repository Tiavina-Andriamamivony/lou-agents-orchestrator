import type { InspectorTab } from '../views/inspector.ts';
import type { LogLevel } from '../views/logs.ts';
import type { RunRecord } from '../model.ts';

export type Screen = 'overview' | 'inspector' | 'agents' | 'config';

export interface AppState {
  readonly screen: Screen;
  readonly runs: readonly RunRecord[];
  readonly selectedIndex: number;
  readonly tab: InspectorTab;
  readonly scroll: number;
  readonly query: string;
  readonly searching: boolean;
  readonly logLevel: LogLevel;
  readonly status: string;
  readonly quit: boolean;
  readonly copyRequest: number;
}

export const INITIAL_STATE: AppState = {
  screen: 'overview',
  runs: [],
  selectedIndex: 0,
  tab: 'timeline',
  scroll: 0,
  query: '',
  searching: false,
  logLevel: 'all',
  status: '',
  quit: false,
  copyRequest: 0,
};

export function selectedRun(state: AppState): RunRecord | undefined {
  return state.runs[state.selectedIndex];
}

export function visibleRuns(state: AppState): readonly RunRecord[] {
  if (state.query === '') {
    return state.runs;
  }
  const needle = state.query.toLowerCase();
  return state.runs.filter((run) => {
    const haystack = `${run.issueNumber} ${run.title ?? ''} ${run.state}`.toLowerCase();
    return haystack.includes(needle);
  });
}
