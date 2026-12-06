import { describe, expect, it } from 'vitest';
import { TuiTerminal } from '../../src/tui/terminal';

interface FakeOutput {
  readonly written: string[];
  readonly columns: number;
  readonly rows: number;
  write(chunk: string): boolean;
}

function fakeOutput(): FakeOutput {
  return {
    written: [],
    columns: 100,
    rows: 30,
    write(chunk: string): boolean {
      this.written.push(chunk);
      return true;
    },
  };
}

function terminal(output: FakeOutput): TuiTerminal {
  return new TuiTerminal({
    input: { on: () => undefined, off: () => undefined, resume: () => undefined } as never,
    output: output as never,
  });
}

describe('TuiTerminal', () => {
  it('sends the text to the terminal clipboard', () => {
    const output = fakeOutput();

    terminal(output).copyToClipboard('lou');

    const written = output.written.join('');
    expect(written.startsWith('\u001b]52;c;')).toBe(true);
    expect(Buffer.from(written.slice('\u001b]52;c;'.length, -1), 'base64').toString('utf8')).toBe(
      'lou',
    );
  });
});
