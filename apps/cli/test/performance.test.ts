import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { detectTestScript } from '@lou/test-runner';
import { describe, expect, it } from 'vitest';
import { EMPTY_STREAM, feedActivity, feedStream } from '../src/run/agent-stream.ts';
import { AgentLogSink } from '../src/run/agent-log.ts';
import { SecretRedactor } from '../src/run/secret-redactor.ts';
import { translate } from '../src/run/trace-steps.ts';

const WARMUP = 50;
const SPEED_ROUNDS = 7;
const MEASURE_ROUNDS = 5;
const REFERENCE_MICROS = 3;
const CHUNK =
  JSON.stringify({
    type: 'tool_use',
    properties: {
      part: { type: 'tool', tool: 'read', state: { status: 'completed', title: 'src/index.ts' } },
    },
  }) + '\n';

function perOpMicros(iterations: number, work: () => void): number {
  for (let index = 0; index < WARMUP; index += 1) {
    work();
  }
  const started = process.hrtime.bigint();
  for (let index = 0; index < iterations; index += 1) {
    work();
  }
  return Number(process.hrtime.bigint() - started) / 1e3 / iterations;
}

function referenceWork(): number {
  let total = 0;
  for (let index = 0; index < 64; index += 1) {
    total += Math.sqrt(index + 1);
  }
  return total;
}

function machineFactorFor(work: () => void): number {
  const observed = perOpMicros(500, work);
  return Math.max(1, observed / REFERENCE_MICROS);
}

function budgetFor(base: number, factor: number): number {
  return base * factor;
}

interface Measurement {
  readonly observed: number;
  readonly factor: number;
}

function measure(work: () => void): Measurement {
  let observed = Number.POSITIVE_INFINITY;
  let factor = 1;
  for (let round = 0; round < MEASURE_ROUNDS; round += 1) {
    factor = Math.max(
      factor,
      machineFactorFor(() => {
        referenceWork();
      }),
    );
    observed = Math.min(observed, perOpMicros(200, work));
  }
  return { observed: Number(observed.toFixed(1)), factor };
}

function growthRatio(rounds: number, small: () => void, large: () => void): number {
  let fastestSmall = Number.POSITIVE_INFINITY;
  let fastestLarge = Number.POSITIVE_INFINITY;
  for (let round = 0; round < rounds; round += 1) {
    fastestSmall = Math.min(fastestSmall, perOpMicros(200, small));
    fastestLarge = Math.min(fastestLarge, perOpMicros(200, large));
  }
  return fastestLarge / fastestSmall;
}

describe('hot path responsiveness', () => {
  it('redacts a streamed chunk far under a millisecond', () => {
    const redactor = new SecretRedactor();

    const measured = measure(() => {
      redactor.redact(CHUNK);
    });

    expect(measured.observed, 'SecretRedactor.redact us/op').toBeLessThan(
      budgetFor(150, measured.factor),
    );
  });

  it('updates the live stream view well inside a frame', () => {
    let view = EMPTY_STREAM;

    const measured = measure(() => {
      view = feedStream(view, 'thinking about the ticket\n');
    });

    expect(measured.observed, 'feedStream us/op').toBeLessThan(budgetFor(60, measured.factor));
  });

  it('folds one agent activity in well inside a frame', () => {
    let view = EMPTY_STREAM;

    const measured = measure(() => {
      view = feedActivity(view, { kind: 'text', text: 'adding the endpoint' });
    });

    expect(measured.observed, 'feedActivity us/op').toBeLessThan(budgetFor(60, measured.factor));
  });

  it('turns an audit event into trace steps without delaying the stream', () => {
    const context = { busySince: undefined, now: 0, phase: 'code', afterCode: false };
    const payload = {
      timestamp: 'now',
      runId: 'run-1',
      event: 'agent_finished' as const,
      agent: 'developer',
      result: 'success' as const,
    };

    const measured = measure(() => {
      translate(payload, context);
    });

    expect(measured.observed, 'translate us/op').toBeLessThan(budgetFor(30, measured.factor));
  });

  it('reads the manifest fast enough to stay off the critical path', () => {
    const root = mkdtempSync(join(tmpdir(), 'lou-perf-'));

    const measured = measure(() => {
      detectTestScript(root, 'test');
    });

    expect(measured.observed, 'detectTestScript us/op').toBeLessThan(
      budgetFor(600, measured.factor),
    );
  });

  it('does not grow super-linearly when the stream gets much longer', () => {
    const redactor = new SecretRedactor();
    const build = (chunks: number): string => CHUNK.repeat(chunks);

    const ratio = growthRatio(
      SPEED_ROUNDS,
      () => {
        redactor.redact(build(4));
      },
      () => {
        redactor.redact(build(16));
      },
    );

    expect(ratio).toBeLessThan(8);
  });

  it('keeps the per-chunk log cost linear in the number of chunks', () => {
    const root = mkdtempSync(join(tmpdir(), 'lou-perf-'));
    const sink = new AgentLogSink({ directory: join(root, 'small') });
    sink.begin('planner', 'RUN-1');
    const other = new AgentLogSink({ directory: join(root, 'large') });
    other.begin('planner', 'RUN-2');

    const ratio = growthRatio(
      SPEED_ROUNDS,
      () => {
        sink.write(CHUNK);
      },
      () => {
        for (let index = 0; index < 4; index += 1) {
          other.write(CHUNK);
        }
      },
    );

    expect(ratio).toBeLessThan(8);
  });
});

describe('the speed of the machine', () => {
  it('gives a slower machine a bigger budget', () => {
    const quiet = machineFactorFor(() => {
      referenceWork();
    });
    const loaded = machineFactorFor(() => {
      for (let index = 0; index < 200; index += 1) {
        referenceWork();
      }
    });

    expect(loaded).toBeGreaterThan(quiet);
    expect(budgetFor(100, loaded)).toBeGreaterThan(budgetFor(100, quiet));
  });

  it('never gives a machine less than the budget of a quiet one', () => {
    expect(
      machineFactorFor(() => {
        referenceWork();
      }),
    ).toBeGreaterThanOrEqual(1);
  });
});
