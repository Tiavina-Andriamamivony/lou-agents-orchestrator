export interface IconSet {
  readonly check: string;
  readonly cross: string;
  readonly pending: string;
  readonly running: string;
  readonly arrow: string;
  readonly branch: string;
  readonly trunk: string;
  readonly bullet: string;
  readonly dot: string;
  readonly blocks: string;
  readonly empty: string;
}

const UNICODE: IconSet = {
  check: '✓',
  cross: '✖',
  pending: '●',
  running: '◐',
  arrow: '›',
  branch: '└',
  trunk: '│',
  bullet: '•',
  dot: '·',
  blocks: '█',
  empty: '░',
};

const ASCII: IconSet = {
  check: '+',
  cross: 'x',
  pending: 'o',
  running: '~',
  arrow: '>',
  branch: '`',
  trunk: '|',
  bullet: '*',
  dot: '-',
  blocks: '#',
  empty: '.',
};

export function createIcons(unicode: boolean): IconSet {
  return unicode ? UNICODE : ASCII;
}

export function supportsUnicode(env: NodeJS.ProcessEnv): boolean {
  const locale = `${env['LC_ALL'] ?? ''}${env['LC_CTYPE'] ?? ''}${env['LANG'] ?? ''}`.toLowerCase();
  if (locale.includes('utf')) {
    return true;
  }
  return (env['TERM'] ?? '').includes('256color');
}
