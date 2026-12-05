import { detectTestScript } from '@lou/test-runner';
import type { TestScriptPresence } from '@lou/test-runner';
import type { DoctorCheck, DoctorProbes } from '../doctor/doctor-command.ts';
import type { AgentRuntimeName } from './agent-runtime-factory.ts';
import { SecretRedactor } from './secret-redactor.ts';

const PREFLIGHT_SCRIPT = 'test';
const DEFAULT_TEST_COMMAND = 'pnpm test';
const BASELINE_LINES = 40;
const BASELINE_CHARS = 4000;

export type PreflightSeverity = 'blocking' | 'advisory';

export interface PreflightFinding {
  readonly label: string;
  readonly detail: string;
  readonly remedy: string;
  readonly severity: PreflightSeverity;
}

export interface TestBaseline {
  readonly command: string;
  readonly exitCode: number;
  readonly reason: string;
  readonly output: string;
}

export interface PreflightOutcome {
  readonly ok: boolean;
  readonly findings: readonly PreflightFinding[];
  readonly baseline: TestBaseline | null;
}

interface Subject {
  readonly check: DoctorCheck;
  readonly remedy: string;
  readonly severity: PreflightSeverity;
}

const GH_REMEDY = 'Run `gh auth login`, then retry.';
const GIT_REMEDY = 'Run `git init` in this folder, or cd into an existing repository.';
const HARNESS_REMEDY =
  'Nothing to fix by hand: the Lou test agent picks the runner, adds the script and the config, then writes the first tests.';
const VERIFY_REMEDY =
  'Nothing to fix by hand: Lou hands this failure to the test agent, which sets the harness up and brings the suite to green.';

function testScriptCheck(presence: TestScriptPresence): DoctorCheck {
  return {
    label: 'Test script',
    ok: presence === 'declared',
    detail:
      presence === 'declared'
        ? `"${PREFLIGHT_SCRIPT}" is declared`
        : `no "${PREFLIGHT_SCRIPT}" script in package.json`,
  };
}

function harnessSubject(presence: TestScriptPresence): Subject | null {
  if (presence === 'declared') {
    return null;
  }
  return {
    check: {
      label: 'Test harness',
      ok: false,
      detail: `${testScriptCheck(presence).detail} — there is no harness yet`,
    },
    remedy: HARNESS_REMEDY,
    severity: 'advisory',
  };
}

function runtimeRemedy(runtime: AgentRuntimeName): string {
  return `Install \`${runtime}\` (see https://opencode.ai/docs) or pick another runtime with --runtime.`;
}

export const PREFLIGHT_TIMEOUT_MS = 10 * 60 * 1000;

export interface VerificationOutcome {
  readonly passed: boolean;
  readonly reason?: string;
  readonly command?: string;
  readonly exitCode?: number;
  readonly stdout?: string;
  readonly stderr?: string;
}

export interface VerificationRunner {
  run(options: { cwd: string; timeoutMs?: number }): Promise<VerificationOutcome>;
}

interface Verification {
  readonly subject: Subject;
  readonly baseline: TestBaseline | null;
}

async function verifyTestsProveSomething(
  cwd: string,
  verifier: VerificationRunner,
): Promise<Verification> {
  try {
    const result = await verifier.run({ cwd, timeoutMs: PREFLIGHT_TIMEOUT_MS });
    return {
      subject: {
        check: {
          label: 'Test verification',
          ok: result.passed,
          detail: result.passed
            ? 'the test script proves something'
            : (result.reason ?? 'no proof'),
        },
        remedy: VERIFY_REMEDY,
        severity: 'advisory',
      },
      baseline: result.passed ? null : baselineOf(result),
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'the test command failed';
    return {
      subject: {
        check: { label: 'Test verification', ok: false, detail },
        remedy: VERIFY_REMEDY,
        severity: 'advisory',
      },
      baseline: {
        command: DEFAULT_TEST_COMMAND,
        exitCode: 1,
        reason: detail,
        output: '',
      },
    };
  }
}

function baselineOf(result: VerificationOutcome): TestBaseline {
  return {
    command: result.command ?? DEFAULT_TEST_COMMAND,
    exitCode: result.exitCode ?? 1,
    reason: result.reason ?? 'the test command did not pass',
    output: baselineOutput(`${result.stdout ?? ''}\n${result.stderr ?? ''}`),
  };
}

function baselineOutput(text: string): string {
  const redacted = new SecretRedactor().redact(text);
  const lines = redacted.split('\n').filter((line) => line.trim().length > 0);
  const tail = lines.slice(-BASELINE_LINES).join('\n');
  return tail.length <= BASELINE_CHARS ? tail : tail.slice(tail.length - BASELINE_CHARS);
}

function missingHarnessBaseline(): TestBaseline {
  return {
    command: DEFAULT_TEST_COMMAND,
    exitCode: 1,
    reason: `no "${PREFLIGHT_SCRIPT}" script in package.json — there is no test harness yet`,
    output: '',
  };
}

interface Inspection {
  readonly subjects: readonly Subject[];
  readonly baseline: TestBaseline | null;
}

async function collect(
  probes: DoctorProbes,
  cwd: string,
  runtime: AgentRuntimeName,
  verifier: VerificationRunner,
): Promise<Inspection> {
  const presence = detectTestScript(cwd, PREFLIGHT_SCRIPT);
  const [gh, agent, git] = await Promise.all([
    probes.gitHubCli(),
    probes.agentRuntime(runtime),
    probes.gitRepository(),
  ]);
  const harness = harnessSubject(presence);
  const verification =
    presence === 'declared' ? await verifyTestsProveSomething(cwd, verifier) : null;
  const subjects: Subject[] = [
    { check: gh, remedy: GH_REMEDY, severity: 'blocking' },
    { check: agent, remedy: runtimeRemedy(runtime), severity: 'blocking' },
    { check: git, remedy: GIT_REMEDY, severity: 'blocking' },
  ];
  if (harness !== null) {
    subjects.push(harness);
  }
  if (verification !== null) {
    subjects.push(verification.subject);
  }
  const baseline =
    verification?.baseline ?? (presence === 'declared' ? null : missingHarnessBaseline());
  return { subjects, baseline };
}

export async function runPreflight(
  probes: DoctorProbes,
  cwd: string,
  runtime: AgentRuntimeName,
  verifier: VerificationRunner,
): Promise<PreflightOutcome> {
  const inspection = await collect(probes, cwd, runtime, verifier);
  const findings = inspection.subjects
    .filter((subject) => !subject.check.ok)
    .map((subject) => ({
      label: subject.check.label,
      detail: subject.check.detail,
      remedy: subject.remedy,
      severity: subject.severity,
    }));
  return {
    ok: !findings.some((finding) => finding.severity === 'blocking'),
    findings,
    baseline: inspection.baseline,
  };
}
