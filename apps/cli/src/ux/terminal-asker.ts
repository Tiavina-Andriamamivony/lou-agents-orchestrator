import { createInterface } from 'node:readline';
import type { Interface } from 'node:readline';

export interface TerminalAskerOptions {
  readonly input?: NodeJS.ReadableStream;
  readonly output?: NodeJS.WritableStream;
}

let shared: TerminalAsker | undefined;

export function sharedAsk(question: string): Promise<string> {
  shared ??= new TerminalAsker();
  return shared.ask(question);
}

export function closeSharedAsker(): void {
  shared?.close();
  shared = undefined;
}

export class TerminalAsker {
  private readonly output: NodeJS.WritableStream;
  private readonly readline: Interface;
  private readonly lines: string[] = [];
  private readonly waiting: ((line: string) => void)[] = [];
  private ended = false;

  constructor(options?: TerminalAskerOptions) {
    this.output = options?.output ?? process.stdout;
    this.readline = createInterface({
      input: options?.input ?? process.stdin,
      terminal: false,
    });
    this.readline.on('line', (line) => {
      this.deliver(line);
    });
    this.readline.on('close', () => {
      this.end();
    });
  }

  ask(question: string): Promise<string> {
    this.output.write(question);
    const ready = this.lines.shift();
    if (ready !== undefined) {
      return Promise.resolve(ready);
    }
    if (this.ended) {
      return Promise.resolve('');
    }
    return new Promise((resolve) => {
      this.waiting.push(resolve);
    });
  }

  close(): void {
    this.readline.close();
  }

  private deliver(line: string): void {
    const waiting = this.waiting.shift();
    if (waiting !== undefined) {
      waiting(line);
      return;
    }
    this.lines.push(line);
  }

  private end(): void {
    this.ended = true;
    for (const waiting of this.waiting.splice(0)) {
      waiting('');
    }
  }
}
