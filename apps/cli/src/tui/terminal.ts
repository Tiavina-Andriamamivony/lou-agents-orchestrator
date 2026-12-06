import type { Key } from './app/keys.ts';
import { decodeKeys } from './app/keys.ts';
import { clipboardSequence } from './clipboard.ts';

const ALT_SCREEN_ON = '\u001b[?1049h';
const ALT_SCREEN_OFF = '\u001b[?1049l';
const HIDE_CURSOR = '\u001b[?25l';
const SHOW_CURSOR = '\u001b[?25h';
const HOME = '\u001b[H';
const CLEAR = '\u001b[2J';

interface TerminalOptions {
  readonly input: NodeJS.ReadStream;
  readonly output: NodeJS.WriteStream;
}

export class TuiTerminal {
  private readonly input: NodeJS.ReadStream;
  private readonly output: NodeJS.WriteStream;
  private buffer = '';
  private keyHandler: ((key: Key) => void) | undefined;
  private started = false;

  constructor(options: TerminalOptions) {
    this.input = options.input;
    this.output = options.output;
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.input.setEncoding('utf8');
    if (this.input.isTTY) {
      this.input.setRawMode(true);
    }
    this.input.resume();
    this.input.on('data', this.handleData);
    this.output.write(`${ALT_SCREEN_ON}${HIDE_CURSOR}${HOME}${CLEAR}`);
  }

  stop(): void {
    if (!this.started) {
      return;
    }
    this.started = false;
    this.input.off('data', this.handleData);
    if (this.input.isTTY) {
      this.input.setRawMode(false);
    }
    this.input.pause();
    this.output.write(`${SHOW_CURSOR}${ALT_SCREEN_OFF}`);
  }

  onKey(handler: (key: Key) => void): void {
    this.keyHandler = handler;
  }

  onResize(handler: () => void): void {
    this.output.on('resize', handler);
  }

  render(lines: readonly string[]): void {
    this.output.write(`${HOME}${CLEAR}${lines.join('\r\n')}\r\n`);
  }

  copyToClipboard(text: string): void {
    this.output.write(clipboardSequence(text));
  }

  columns(): number {
    return this.output.columns || 100;
  }

  rows(): number {
    return this.output.rows || 30;
  }

  private readonly handleData = (chunk: string): void => {
    const decoded = decodeKeys(this.buffer + chunk);
    this.buffer = decoded.rest;
    decoded.keys.forEach((key) => {
      this.keyHandler?.(key);
    });
  };
}
