import type { ApprovalDecision, ApprovalRequest, HumanKeeper } from '@lou/orchestrator';
import type { Styler } from '../ux/style.ts';
import { createStyler } from '../ux/style.ts';
import { gateLines } from './trace-render.ts';
import type { TestBaseline } from './run-preflight.ts';

interface TerminalKeeperOptions {
  readonly ask: (question: string) => Promise<string>;
  readonly out: (line: string) => void;
  readonly style?: Styler;
  readonly baseline?: TestBaseline;
}

export function createTerminalKeeper(options: TerminalKeeperOptions): HumanKeeper {
  const style = options.style ?? createStyler(false);
  return {
    async askClarifications(questions: readonly string[]): Promise<readonly string[]> {
      const answers: string[] = [];
      for (const question of questions) {
        answers.push(await options.ask(`${question} `));
      }
      return answers;
    },
    async decide(request: ApprovalRequest): Promise<ApprovalDecision> {
      for (const line of gateLines({
        kind: request.kind,
        subject: request.subject,
        details: detailsWithBaseline(request.details, options.baseline),
        style,
      })) {
        options.out(line);
      }
      const answer = await options.ask(`Approve ${request.kind}? [y/N] `);
      return { approved: isApproval(answer) };
    },
  };
}

function detailsWithBaseline(details: string, baseline: TestBaseline | undefined): string {
  if (baseline === undefined) {
    return details;
  }
  return [
    details,
    '',
    `The project tests are not green yet: ${baseline.command} — ${baseline.reason}`,
    'Lou sets the harness up and brings the suite to green as part of this run.',
  ].join('\n');
}

function isApproval(answer: string): boolean {
  return /^y(?:es)?$/i.test(answer.trim());
}
