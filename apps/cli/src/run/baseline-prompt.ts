import type { TestBaseline } from './run-preflight.ts';

type BaselineRole = 'planner' | 'test-writer' | 'developer';

const INSTRUCTIONS: Record<BaselineRole, string> = {
  planner:
    'The setup of the test harness belongs in the plan: the plan says how the project will be tested before the feature is implemented.',
  'test-writer':
    'Set the test harness up, or repair it, before writing the tests. Report every harness file you create under CHANGED.',
  developer:
    'The suite must be green when you are done: repair what the test command reported and keep the harness the test writer set up.',
};

export function baselineSection(
  baseline: TestBaseline | undefined,
  role: BaselineRole,
): readonly string[] {
  if (baseline === undefined) {
    return [];
  }
  return [
    'The project has no working test command yet:',
    `- command: ${baseline.command}`,
    `- result: ${baseline.reason}`,
    ...(baseline.output === '' ? [] : ['- output:', baseline.output]),
    '',
    INSTRUCTIONS[role],
    '',
  ];
}
