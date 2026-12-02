import type { IconSet } from '../icons.ts';
import type { Theme } from '../theme.ts';

export interface ViewContext {
  readonly theme: Theme;
  readonly icons: IconSet;
  readonly width: number;
  readonly height: number;
}

interface HeaderInput extends ViewContext {
  readonly version: string;
  readonly projectRoot: string;
  readonly engine: string;
  readonly provider: string;
}

export function renderHeader(input: HeaderInput): readonly string[] {
  const { theme } = input;
  return [
    `${theme.accent('▍')} ${theme.heading('LOU')} ${theme.muted(`/ AGENT ORCHESTRATOR  v${input.version}`)}`,
    `  ${theme.muted('Developer tooling · Terminal-native experience')}`,
    '',
    `  ${theme.muted('PROJECT')}   ${theme.value(input.projectRoot)}`,
    `  ${theme.muted('ENGINE')}    ${theme.value(input.engine)}`,
    `  ${theme.muted('PROVIDER')}  ${theme.value(input.provider)}`,
    '',
  ];
}
