import type { Key } from './keys.ts';
import { INSPECTOR_TABS } from '../views/inspector.ts';
import type { LogLevel } from '../views/logs.ts';
import type { AppState } from './state.ts';
import { visibleRuns } from './state.ts';

const LOG_LEVELS: readonly LogLevel[] = ['all', 'info', 'debug', 'warn', 'error'];

export function applyKey(state: AppState, key: Key): AppState {
  if (key.kind === 'ctrl' && (key.value === 'c' || key.value === 'd')) {
    return { ...state, quit: true };
  }
  if (state.searching) {
    return applySearchKey(state, key);
  }
  if (state.screen === 'overview') {
    return applyOverviewKey(state, key);
  }
  if (state.screen === 'inspector') {
    return applyInspectorKey(state, key);
  }
  return applySimpleKey(state, key);
}

function applySearchKey(state: AppState, key: Key): AppState {
  if (key.kind === 'escape') {
    return { ...state, searching: false, query: '', selectedIndex: 0 };
  }
  if (key.kind === 'enter') {
    return { ...state, searching: false, status: `Filtering on "${state.query}"` };
  }
  if (key.kind === 'backspace') {
    const query = state.query.slice(0, -1);
    return { ...state, query, selectedIndex: 0 };
  }
  if (key.kind === 'char') {
    return { ...state, query: state.query + key.value, selectedIndex: 0 };
  }
  return state;
}

function applyOverviewKey(state: AppState, key: Key): AppState {
  if (key.kind === 'up') {
    return move(state, -1);
  }
  if (key.kind === 'down') {
    return move(state, 1);
  }
  if (key.kind === 'enter') {
    return openInspector(state);
  }
  if (key.kind === 'escape') {
    return { ...state, query: '', selectedIndex: 0 };
  }
  if (key.kind === 'char') {
    return applyOverviewChar(state, key.value);
  }
  return state;
}

function applyOverviewChar(state: AppState, value: string): AppState {
  if (value === '/') {
    return { ...state, searching: true, query: '', selectedIndex: 0 };
  }
  if (value === 'n') {
    return { ...state, status: 'Start a run with: lou run <issue-number>' };
  }
  if (value === 'r') {
    return { ...state, status: 'Re-run with: lou run <issue-number>' };
  }
  if (value === 'q') {
    return { ...state, quit: true };
  }
  return state;
}

function openInspector(state: AppState): AppState {
  if (visibleRuns(state).length === 0) {
    return { ...state, status: 'No run to inspect.' };
  }
  return { ...state, screen: 'inspector', tab: 'timeline', scroll: 0, status: '' };
}

function applyInspectorKey(state: AppState, key: Key): AppState {
  if (key.kind === 'up') {
    return { ...state, scroll: Math.max(0, state.scroll - 1) };
  }
  if (key.kind === 'down') {
    return { ...state, scroll: state.scroll + 1 };
  }
  if (key.kind === 'tab') {
    return { ...state, tab: nextTab(state.tab) };
  }
  if (key.kind === 'escape') {
    return { ...state, screen: 'overview', scroll: 0, status: '' };
  }
  if (key.kind === 'char') {
    return applyInspectorChar(state, key.value);
  }
  return state;
}

function applyInspectorChar(state: AppState, value: string): AppState {
  if (value === 'f') {
    const level = nextLevel(state.logLevel);
    return { ...state, logLevel: level, status: `Log filter: ${level}` };
  }
  if (value === 'c') {
    return {
      ...state,
      copyRequest: state.copyRequest + 1,
      status: 'Sent the visible panel to the terminal clipboard.',
    };
  }
  if (value === 'q') {
    return { ...state, quit: true };
  }
  return state;
}

function applySimpleKey(state: AppState, key: Key): AppState {
  if (key.kind === 'escape') {
    return { ...state, screen: 'overview', status: '' };
  }
  if (key.kind === 'char' && key.value === 'q') {
    return { ...state, quit: true };
  }
  return state;
}

function move(state: AppState, delta: number): AppState {
  const runs = visibleRuns(state);
  if (runs.length === 0) {
    return state;
  }
  const next = Math.max(0, Math.min(runs.length - 1, state.selectedIndex + delta));
  return { ...state, selectedIndex: next };
}

function nextTab(tab: AppState['tab']): AppState['tab'] {
  const index = INSPECTOR_TABS.indexOf(tab);
  return INSPECTOR_TABS[(index + 1) % INSPECTOR_TABS.length] ?? 'timeline';
}

function nextLevel(level: LogLevel): LogLevel {
  const index = LOG_LEVELS.indexOf(level);
  return LOG_LEVELS[(index + 1) % LOG_LEVELS.length] ?? 'all';
}
