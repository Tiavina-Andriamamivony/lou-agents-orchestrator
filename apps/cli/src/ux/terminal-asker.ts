const MAX_QUEUED_LINES = 32;

interface TerminalAskerOptions {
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
  private readonly input: NodeJS.ReadableStream;
  private readonly output: NodeJS.WritableStream;
  private readonly lines: string[] = [];
  private readonly pending: string[] = [];
  private readonly waiting: ((line: string) => void)[] = [];
  private buffer = '';
  private ended = false;

  constructor(options?: TerminalAskerOptions) {
    this.input = options?.input ?? process.stdin;
    this.output = options?.output ?? process.stdout;
    this.input.on('data', (chunk: Buffer | string) => {
      this.receive(chunk.toString());
    });
    this.input.on('end', () => {
      this.end();
    });
    this.input.on('close', () => {
      this.end();
    });
  }

  ask(question: string): Promise<string> {
    this.output.write(question);
    const ready = this.lines.shift();
    if (ready !== undefined) {
      this.refill();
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
    this.input.pause();
    this.input.removeAllListeners('data');
    this.input.removeAllListeners('end');
    this.input.removeAllListeners('close');
  }

  private receive(chunk: string): void {
    this.buffer += chunk;
    const segments = this.buffer.split('\n');
    this.buffer = segments.pop() ?? '';
    this.pending.push(...segments);
    this.drain();
  }

  private drain(): void {
    while (this.pending.length > 0) {
      const line = this.pending[0] ?? '';
      if (!this.deliver(line)) {
        this.input.pause();
        return;
      }
      this.pending.shift();
    }
  }

  private deliver(line: string): boolean {
    const waiting = this.waiting.shift();
    if (waiting !== undefined) {
      waiting(line);
      return true;
    }
    if (this.lines.length < MAX_QUEUED_LINES) {
      this.lines.push(line);
      return true;
    }
    return false;
  }

  private refill(): void {
    this.drain();
    if (this.pending.length === 0) {
      this.input.resume();
    }
  }

  private end(): void {
    this.ended = true;
    for (const waiting of this.waiting.splice(0)) {
      waiting('');
    }
  }
}
