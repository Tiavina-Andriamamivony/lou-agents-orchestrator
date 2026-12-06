import { Buffer } from 'node:buffer';

const OSC52 = '\u001b]52;c;';
const BEL = '\u0007';
const ESC = String.fromCharCode(27);
const ANSI = new RegExp(`${ESC}\\[[0-9;]*m`, 'g');

export function clipboardSequence(text: string): string {
  return `${OSC52}${Buffer.from(text, 'utf8').toString('base64')}${BEL}`;
}

export function plainText(lines: readonly string[]): string {
  return lines.map((line) => line.replace(ANSI, '')).join('\n');
}
