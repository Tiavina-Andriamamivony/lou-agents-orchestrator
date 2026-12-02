type ColorDepth = 'truecolor' | 'ansi256' | 'none';

export interface Theme {
  readonly heading: (text: string) => string;
  readonly value: (text: string) => string;
  readonly muted: (text: string) => string;
  readonly accent: (text: string) => string;
  readonly selected: (text: string) => string;
  readonly success: (text: string) => string;
  readonly warning: (text: string) => string;
  readonly danger: (text: string) => string;
}

const TRUE_INDIGO = '38;2;165;180;252';
const TRUE_GREEN = '38;2;74;222;128';
const TRUE_AMBER = '38;2;251;191;36';
const TRUE_ROSE = '38;2;251;113;133';
const TRUE_MUTED = '38;2;139;144;160';
const TRUE_VALUE = '38;2;230;232;239';
const TRUE_SELECTED = '48;2;39;42;58;38;2;165;180;252';

const ANSI_INDIGO = '38;5;189';
const ANSI_GREEN = '38;5;114';
const ANSI_AMBER = '38;5;214';
const ANSI_ROSE = '38;5;210';
const ANSI_MUTED = '38;5;245';
const ANSI_VALUE = '38;5;252';
const ANSI_SELECTED = '48;5;236;38;5;189';

interface Palette {
  readonly indigo: string;
  readonly green: string;
  readonly amber: string;
  readonly rose: string;
  readonly muted: string;
  readonly value: string;
  readonly selected: string;
}

const TRUE_PALETTE: Palette = {
  indigo: TRUE_INDIGO,
  green: TRUE_GREEN,
  amber: TRUE_AMBER,
  rose: TRUE_ROSE,
  muted: TRUE_MUTED,
  value: TRUE_VALUE,
  selected: TRUE_SELECTED,
};

const ANSI_PALETTE: Palette = {
  indigo: ANSI_INDIGO,
  green: ANSI_GREEN,
  amber: ANSI_AMBER,
  rose: ANSI_ROSE,
  muted: ANSI_MUTED,
  value: ANSI_VALUE,
  selected: ANSI_SELECTED,
};

export function detectColorDepth(env: NodeJS.ProcessEnv, isTty: boolean): ColorDepth {
  if (!isTty || env['NO_COLOR'] !== undefined) {
    return 'none';
  }
  const colorterm = (env['COLORTERM'] ?? '').toLowerCase();
  if (colorterm.includes('truecolor') || colorterm.includes('24bit')) {
    return 'truecolor';
  }
  return 'ansi256';
}

export function createTheme(depth: ColorDepth): Theme {
  const palette = depth === 'truecolor' ? TRUE_PALETTE : ANSI_PALETTE;
  if (depth === 'none') {
    return plainTheme();
  }
  const paint = (code: string, text: string): string => `\x1b[${code}m${text}\x1b[0m`;
  return {
    heading: (text) => paint('1', text),
    value: (text) => paint(palette.value, text),
    muted: (text) => paint(palette.muted, text),
    accent: (text) => paint(palette.indigo, text),
    selected: (text) => paint(palette.selected, text),
    success: (text) => paint(palette.green, text),
    warning: (text) => paint(palette.amber, text),
    danger: (text) => paint(palette.rose, text),
  };
}

function plainTheme(): Theme {
  const identity = (text: string): string => text;
  return {
    heading: identity,
    value: identity,
    muted: identity,
    accent: identity,
    selected: identity,
    success: identity,
    warning: identity,
    danger: identity,
  };
}
