import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { TerminalAsker } from '../src/ux/terminal-asker.ts';

function askerWith(input: PassThrough): {
  readonly asker: TerminalAsker;
  readonly output: PassThrough;
} {
  const output = new PassThrough();
  const asker = new TerminalAsker({ input, output });
  return { asker, output };
}

function answered(input: PassThrough): Promise<void> {
  return new Promise<void>((resolve) => {
    setImmediate(() => {
      resolve();
    });
  }).then(() => {
    input.write('y\n');
  });
}

describe('TerminalAsker', () => {
  it('answers a question that was asked before the answer arrived', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    const pending = asker.ask('Approve plan? [y/N] ');
    input.write('y\n');

    await expect(pending).resolves.toBe('y');
    asker.close();
  });

  it('keeps the answers that arrived before the questions', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    input.write('y\ny\n');
    await answered(input);

    await expect(asker.ask('one? ')).resolves.toBe('y');
    await expect(asker.ask('two? ')).resolves.toBe('y');
    asker.close();
  });

  it('answers every question of the session', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    input.write('y\nn\ny\n');
    await answered(input);

    await expect(asker.ask('one? ')).resolves.toBe('y');
    await expect(asker.ask('two? ')).resolves.toBe('n');
    await expect(asker.ask('three? ')).resolves.toBe('y');
    asker.close();
  });

  it('answers with nothing when the input ends', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    input.end();
    await answered(input);

    await expect(asker.ask('one? ')).resolves.toBe('');
    asker.close();
  });

  it('shows the question to the person who answers it', async () => {
    const input = new PassThrough();
    const { asker, output } = askerWith(input);

    const pending = asker.ask('Approve plan? [y/N] ');
    input.write('y\n');
    await pending;

    expect(String(output.read())).toBe('Approve plan? [y/N] ');
    asker.close();
  });

  it('survives an endless input', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    input.write('y\n'.repeat(50_000));
    await answered(input);

    await expect(asker.ask('one? ')).resolves.toBe('y');
    await expect(asker.ask('two? ')).resolves.toBe('y');
    asker.close();
  });

  it('keeps the first answers of an endless input', async () => {
    const input = new PassThrough();
    const { asker } = askerWith(input);

    input.write('first\nsecond\nthird\n');
    await answered(input);

    await expect(asker.ask('one? ')).resolves.toBe('first');
    await expect(asker.ask('two? ')).resolves.toBe('second');
    asker.close();
  });
});
