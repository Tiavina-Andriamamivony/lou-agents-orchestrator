import { describe, expect, it } from 'vitest';
import { clipboardSequence, plainText } from '../../src/tui/clipboard';

describe('the clipboard', () => {
  it('sends the text to the terminal as an OSC 52 sequence', () => {
    const sequence = clipboardSequence('lou');

    expect(sequence.startsWith('\u001b]52;c;')).toBe(true);
    expect(sequence.endsWith('\u0007')).toBe(true);
    expect(Buffer.from(sequence.slice('\u001b]52;c;'.length, -1), 'base64').toString('utf8')).toBe(
      'lou',
    );
  });

  it('encodes the text in base64, so no byte breaks the sequence', () => {
    const sequence = clipboardSequence('héllo ✨');

    expect(sequence).not.toContain('héllo');
    expect(Buffer.from(sequence.slice('\u001b]52;c;'.length, -1), 'base64').toString('utf8')).toBe(
      'héllo ✨',
    );
  });

  it('copies the visible text without the colour codes', () => {
    const copied = plainText(['\u001b[1mLOU\u001b[0m', '  run #80']);

    expect(copied).toBe('LOU\n  run #80');
  });
});
