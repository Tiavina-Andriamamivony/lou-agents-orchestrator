import type { AppState } from './state.ts';
import { selectedRun, visibleRuns } from './state.ts';
import { visibleRange } from '../layout.ts';
import type { RunRecord } from '../model.ts';
import type { ViewContext } from '../views/header.ts';
import { renderHeader } from '../views/header.ts';
import { renderOverview } from '../views/overview.ts';
import { renderInspectorHeader, renderTabs } from '../views/inspector.ts';
import { renderTimeline } from '../views/timeline.ts';
import { renderAgents } from '../views/agents.ts';
import { renderToolCalls } from '../views/tools.ts';
import { filterLogs, renderLogs } from '../views/logs.ts';
import { renderUsage } from '../views/usage.ts';
import { renderAgentRoles } from '../views/agents-screen.ts';
import { renderConfig } from '../views/config.ts';
import type { ConfigEntry } from '../views/config.ts';
import {
  AGENTS_HINTS,
  CONFIG_HINTS,
  INSPECTOR_HINTS,
  OVERVIEW_HINTS,
  renderFooter,
} from '../views/footer.ts';
import { computeMetrics } from '../data/metrics.ts';

interface FrameInput {
  readonly state: AppState;
  readonly context: ViewContext;
  readonly version: string;
  readonly projectRoot: string;
  readonly engine: string;
  readonly provider: string;
  readonly config: readonly ConfigEntry[];
}

export function renderFrame(input: FrameInput): readonly string[] {
  const { state, context } = input;
  if (state.screen === 'inspector') {
    return renderInspectorFrame(input);
  }
  if (state.screen === 'agents') {
    return [...renderAgentRoles(context), ...renderFooter(AGENTS_HINTS, context)];
  }
  if (state.screen === 'config') {
    return [...renderConfig(input.config, context), ...renderFooter(CONFIG_HINTS, context)];
  }
  return renderOverviewFrame(input);
}

function renderOverviewFrame(input: FrameInput): readonly string[] {
  const { state, context } = input;
  const runs = visibleRuns(state);
  const header = renderHeader({
    ...context,
    version: input.version,
    projectRoot: input.projectRoot,
    engine: input.engine,
    provider: input.provider,
  });
  const overview = renderOverview({
    ...context,
    metrics: computeMetrics(runs),
    runs,
    selectedIndex: state.selectedIndex,
  });
  return [
    ...header,
    ...overview,
    ...renderStatus(state, context),
    ...renderFooter(OVERVIEW_HINTS, context),
  ];
}

function renderInspectorFrame(input: FrameInput): readonly string[] {
  const { state, context } = input;
  const run = selectedRun(state);
  if (run === undefined) {
    return [...renderStatus(state, context), ...renderFooter(OVERVIEW_HINTS, context)];
  }
  const header = renderInspectorHeader({ ...context, run, tab: state.tab });
  const tabs = renderTabs(state.tab, context);
  return [
    ...header,
    ...tabs,
    ...renderTabBody(input, run),
    ...renderStatus(state, context),
    ...renderFooter(INSPECTOR_HINTS, context),
  ];
}

function renderTabBody(input: FrameInput, run: RunRecord): readonly string[] {
  const { state, context } = input;
  const body = bodyLines(input, run);
  const height = Math.max(1, context.height - 14);
  return visibleRange(body.length, state.scroll, height).map((index) => body[index] ?? '');
}

function bodyLines(input: FrameInput, run: RunRecord): readonly string[] {
  const { state, context } = input;
  if (state.tab === 'timeline') {
    return renderTimeline(run.timeline, context);
  }
  if (state.tab === 'agents') {
    return renderAgents(run.agents, context);
  }
  if (state.tab === 'tools') {
    return renderToolCalls(run.toolCalls, context);
  }
  if (state.tab === 'logs') {
    const logs = filterLogs(run.logs, { level: state.logLevel, query: '' });
    return renderLogs(logs, context);
  }
  return renderUsage(run.usage, run.usageByAgent, context);
}

function renderStatus(state: AppState, context: ViewContext): readonly string[] {
  if (state.searching) {
    return [
      '',
      `  ${context.theme.accent('/')} ${context.theme.value(state.query)}${context.theme.muted('▏')}`,
    ];
  }
  if (state.status === '') {
    return [];
  }
  return ['', `  ${context.theme.warning(state.status)}`];
}
