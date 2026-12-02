export type Key =
  | { readonly kind: 'up' }
  | { readonly kind: 'down' }
  | { readonly kind: 'left' }
  | { readonly kind: 'right' }
  | { readonly kind: 'enter' }
  | { readonly kind: 'escape' }
  | { readonly kind: 'tab' }
  | { readonly kind: 'backspace' }
  | { readonly kind: 'char'; readonly value: string }
  | { readonly kind: 'ctrl'; readonly value: string };

interface DecodedKeys {
  readonly keys: readonly Key[];
  readonly rest: string;
}

const ESCAPE = '\u001b';

export function decodeKeys(buffer: string): DecodedKeys {
  const keys: Key[] = [];
  let index = 0;
  while (index < buffer.length) {
    const decoded = decodeOne(buffer, index);
    if (decoded === null) {
      break;
    }
    keys.push(decoded.key);
    index = decoded.next;
  }
  return { keys, rest: buffer.slice(index) };
}

function decodeOne(
  buffer: string,
  index: number,
): { readonly key: Key; readonly next: number } | null {
  const char = buffer[index];
  if (char === undefined) {
    return null;
  }
  if (char === ESCAPE) {
    return decodeEscape(buffer, index);
  }
  const special = decodeSpecial(char, index);
  if (special !== null) {
    return special;
  }
  return { key: { kind: 'char', value: char }, next: index + 1 };
}

function decodeSpecial(
  char: string,
  index: number,
): { readonly key: Key; readonly next: number } | null {
  if (char === '\r' || char === '\n') {
    return { key: { kind: 'enter' }, next: index + 1 };
  }
  if (char === '\t') {
    return { key: { kind: 'tab' }, next: index + 1 };
  }
  if (char === '\u007f' || char === '\b') {
    return { key: { kind: 'backspace' }, next: index + 1 };
  }
  if (char < ' ') {
    return { key: { kind: 'ctrl', value: controlName(char) }, next: index + 1 };
  }
  return null;
}

function controlName(char: string): string {
  const code = char.charCodeAt(0);
  return String.fromCharCode(code + 96);
}

function decodeEscape(
  buffer: string,
  index: number,
): { readonly key: Key; readonly next: number } | null {
  const sequence = buffer.slice(index, index + 3);
  if (sequence === `${ESCAPE}[A`) {
    return { key: { kind: 'up' }, next: index + 3 };
  }
  if (sequence === `${ESCAPE}[B`) {
    return { key: { kind: 'down' }, next: index + 3 };
  }
  if (sequence === `${ESCAPE}[C`) {
    return { key: { kind: 'right' }, next: index + 3 };
  }
  if (sequence === `${ESCAPE}[D`) {
    return { key: { kind: 'left' }, next: index + 3 };
  }
  if (buffer.length < index + 3 && buffer.slice(index).startsWith(`${ESCAPE}[`)) {
    return null;
  }
  return { key: { kind: 'escape' }, next: index + 1 };
}
