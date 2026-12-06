import type { AppState } from './state.ts';
import { applyKey } from './reducer.ts';
import { renderFrame } from './render.ts';
import { plainText } from '../clipboard.ts';
import type { RunStore } from '../data/run-store.ts';
import type { Theme } from '../theme.ts';
import type { IconSet } from '../icons.ts';
import type { ConfigEntry } from '../views/config.ts';
import type { TuiTerminal } from '../terminal.ts';

interface TuiAppOptions {
  readonly terminal: TuiTerminal;
  readonly store: RunStore;
  readonly theme: Theme;
  readonly icons: IconSet;
  readonly version: string;
  readonly projectRoot: string;
  readonly engine: string;
  readonly provider: string;
  readonly config: readonly ConfigEntry[];
  readonly initial: AppState;
  readonly refreshMs?: number;
}

const DEFAULT_REFRESH_MS = 1500;

export class TuiApp {
  private readonly options: TuiAppOptions;
  private state: AppState;
  private timer: NodeJS.Timeout | undefined;
  private resolve: ((code: number) => void) | undefined;
  private copied = 0;

  constructor(options: TuiAppOptions) {
    this.options = options;
    this.state = options.initial;
  }

  async start(): Promise<number> {
    const { terminal } = this.options;
    terminal.start();
    terminal.onKey((key) => {
      this.state = applyKey(this.state, key);
      this.render();
      if (this.state.quit) {
        this.finish();
      }
    });
    terminal.onResize(() => {
      this.render();
    });
    this.timer = setInterval(() => {
      this.refresh();
    }, this.options.refreshMs ?? DEFAULT_REFRESH_MS);
    this.refresh();
    return this.finished();
  }

  stop(): void {
    this.finish();
  }

  private finish(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    this.options.terminal.stop();
    this.resolve?.(0);
    this.resolve = undefined;
  }

  private finished(): Promise<number> {
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }

  private refresh(): void {
    const runs = this.options.store.runs();
    this.state = { ...this.state, runs };
    this.render();
  }

  private render(): void {
    const { theme, icons, terminal } = this.options;
    const lines = renderFrame({
      state: this.state,
      context: { theme, icons, width: terminal.columns(), height: terminal.rows() },
      version: this.options.version,
      projectRoot: this.options.projectRoot,
      engine: this.options.engine,
      provider: this.options.provider,
      config: this.options.config,
    });
    terminal.render(lines);
    this.copyIfRequested(lines);
  }

  private copyIfRequested(lines: readonly string[]): void {
    if (this.state.copyRequest === this.copied) {
      return;
    }
    this.copied = this.state.copyRequest;
    this.options.terminal.copyToClipboard(plainText(lines));
  }
}
