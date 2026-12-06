import { describe, expect, it } from 'vitest';
import { applyKey } from '../../src/tui/app/reducer';
import { INITIAL_STATE } from '../../src/tui/app/state';
import type { RunRecord } from '../../src/tui/model';

function run(issueNumber: number, title: string): RunRecord {
  return {
    issueNumber,
    title,
    state: 'success',
    startedAt: '2026-09-29T09:00:00.000Z',
    finishedAt: '2026-09-29T09:10:00.000Z',
    durationMs: 600_000,
    agents: [],
    toolCalls: [],
    timeline: [],
    usageByAgent: [],
    eventCount: 0,
    logs: [],
  };
}

const RUNS = [run(12, 'build authentication'), run(11, 'refactor api')];

describe('applyKey', () => {
  it('moves the selection down and stops at the last run', () => {
    const once = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'down' });
    const twice = applyKey(once, { kind: 'down' });

    expect(twice.selectedIndex).toBe(1);
  });

  it('does not move above the first run', () => {
    const state = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'up' });

    expect(state.selectedIndex).toBe(0);
  });

  it('opens the inspector on enter', () => {
    const state = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'enter' });

    expect(state.screen).toBe('inspector');
    expect(state.tab).toBe('timeline');
  });

  it('searches runs by title', () => {
    const searching = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'char', value: '/' });
    const typed = applyKey(searching, { kind: 'char', value: 'r' });

    expect(typed.query).toBe('r');
  });

  it('returns to the overview on escape from the inspector', () => {
    const inspecting = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'enter' });
    const state = applyKey(inspecting, { kind: 'escape' });

    expect(state.screen).toBe('overview');
  });

  it('cycles the inspector tabs with tab', () => {
    const inspecting = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'enter' });
    const state = applyKey(inspecting, { kind: 'tab' });

    expect(state.tab).toBe('agents');
  });

  it('quits on q', () => {
    expect(applyKey(INITIAL_STATE, { kind: 'char', value: 'q' }).quit).toBe(true);
  });

  it('quits on ctrl+c', () => {
    expect(applyKey(INITIAL_STATE, { kind: 'ctrl', value: 'c' }).quit).toBe(true);
  });

  it('clears the query on escape while searching', () => {
    const searching = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'char', value: '/' });
    const typed = applyKey(searching, { kind: 'char', value: 'a' });
    const state = applyKey(typed, { kind: 'escape' });

    expect(state.query).toBe('');
    expect(state.searching).toBe(false);
  });

  it('asks for a copy of the visible panel when c is pressed', () => {
    const inspecting = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'enter' });
    const state = applyKey(inspecting, { kind: 'char', value: 'c' });

    expect(state.copyRequest).toBe(1);
  });

  it('says what it did without promising a clipboard that may not be there', () => {
    const inspecting = applyKey({ ...INITIAL_STATE, runs: RUNS }, { kind: 'enter' });
    const state = applyKey(inspecting, { kind: 'char', value: 'c' });

    expect(state.status).toBe('Sent the visible panel to the terminal clipboard.');
  });
});
