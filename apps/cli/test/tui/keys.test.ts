import { describe, expect, it } from 'vitest';
import { decodeKeys } from '../../src/tui/app/keys';

describe('decodeKeys', () => {
  it('decodes the arrow keys', () => {
    expect(decodeKeys('\u001b[A\u001b[B').keys).toEqual([{ kind: 'up' }, { kind: 'down' }]);
  });

  it('decodes enter, tab and backspace', () => {
    expect(decodeKeys('\r\t\u007f').keys).toEqual([
      { kind: 'enter' },
      { kind: 'tab' },
      { kind: 'backspace' },
    ]);
  });

  it('decodes a bare escape sequence as escape', () => {
    expect(decodeKeys('\u001b').keys).toEqual([{ kind: 'escape' }]);
  });

  it('decodes printable characters', () => {
    expect(decodeKeys('q/').keys).toEqual([
      { kind: 'char', value: 'q' },
      { kind: 'char', value: '/' },
    ]);
  });

  it('decodes control characters by name', () => {
    expect(decodeKeys('\u0003').keys).toEqual([{ kind: 'ctrl', value: 'c' }]);
  });

  it('keeps an incomplete escape sequence for the next chunk', () => {
    const decoded = decodeKeys('\u001b[');

    expect(decoded.keys).toEqual([]);
    expect(decoded.rest).toBe('\u001b[');
  });
});
