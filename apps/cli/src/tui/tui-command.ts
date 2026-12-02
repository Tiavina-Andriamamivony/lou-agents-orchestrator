import { join } from 'node:path';
import { createNodeRunStore } from './data/run-store.ts';
import type { Screen } from './app/state.ts';
import type { AppState } from './app/state.ts';
import { INITIAL_STATE } from './app/state.ts';
import { TuiApp } from './app/tui-app.ts';
import { TuiTerminal } from './terminal.ts';
import { createTheme, detectColorDepth } from './theme.ts';
import { createIcons, supportsUnicode } from './icons.ts';
import { renderFrame } from './app/render.ts';
import type { ConfigEntry } from './views/config.ts';
import type { InspectorTab } from './views/inspector.ts';
import type { Theme } from './theme.ts';
import type { IconSet } from './icons.ts';

interface TuiCommandOptions {
  readonly cwd: string;
  readonly version: string;
  readonly screen?: Screen;
  readonly issueNumber?: number;
  readonly tab?: InspectorTab;
  readonly interactive: boolean;
  readonly out: (line: string) => void;
}

export async function runTui(options: TuiCommandOptions): Promise<number> {
  const store = createNodeRunStore(join(options.cwd, '.lou', 'runs'));
  const theme = createTheme(detectColorDepth(process.env, options.interactive));
  const icons = createIcons(supportsUnicode(process.env));
  const runs = store.runs();
  const selectedIndex = indexOfRun(runs, options.issueNumber);
  const state = {
    ...INITIAL_STATE,
    screen: options.screen ?? 'overview',
    runs,
    selectedIndex,
    tab: options.tab ?? 'timeline',
  };
  if (selectedIndex < 0) {
    options.out(`No run found for issue #${options.issueNumber ?? '?'}.`);
    return 1;
  }
  const config = configEntries(options.cwd, options.version);
  if (!options.interactive) {
    printStatic({ options, state, theme, icons, config });
    return 0;
  }
  const terminal = new TuiTerminal({ input: process.stdin, output: process.stdout });
  const app = new TuiApp({
    terminal,
    store,
    theme,
    icons,
    version: options.version,
    projectRoot: options.cwd,
    engine: 'ready',
    provider: 'opencode',
    config,
    initial: state,
  });
  return app.start();
}

interface StaticInput {
  readonly options: TuiCommandOptions;
  readonly state: AppState;
  readonly theme: Theme;
  readonly icons: IconSet;
  readonly config: readonly ConfigEntry[];
}

function printStatic(input: StaticInput): void {
  const { options, state, theme, icons, config } = input;
  const lines = renderFrame({
    state,
    context: { theme, icons, width: 100, height: 40 },
    version: options.version,
    projectRoot: options.cwd,
    engine: 'ready',
    provider: 'opencode',
    config,
  });
  lines.forEach((line) => {
    options.out(line);
  });
}

function indexOfRun(
  runs: ReadonlyArray<{ readonly issueNumber: number }>,
  issueNumber: number | undefined,
): number {
  if (issueNumber === undefined) {
    return 0;
  }
  const index = runs.findIndex((run) => run.issueNumber === issueNumber);
  return index < 0 ? -1 : index;
}

function configEntries(cwd: string, version: string): readonly ConfigEntry[] {
  return [
    { label: 'Version', value: version },
    { label: 'Project root', value: cwd },
    { label: 'Runtime', value: 'opencode (default)' },
    { label: 'Runs', value: join(cwd, '.lou', 'runs') },
    { label: 'Audit trail', value: join(cwd, '.lou', 'runs', 'run-<issue>.jsonl') },
    { label: 'Constitution', value: join(cwd, '.add', 'constitution.md') },
    { label: 'Policy', value: 'fail-closed rulebook (ALLOW / DENY / ASK_HUMAN)' },
  ];
}
