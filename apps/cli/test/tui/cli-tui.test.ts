import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from '../../src/cli';

const roots: string[] = [];

afterEach(() => {
  roots.splice(0).forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), 'lou-tui-cli-'));
  roots.push(root);
  mkdirSync(join(root, '.lou', 'runs'), { recursive: true });
  return root;
}

function withRun(root: string): void {
  writeFileSync(
    join(root, '.lou', 'runs', 'run-12.summary.json'),
    JSON.stringify({
      status: 'pr-created',
      startedAt: '2026-09-29T09:00:00.000Z',
      finishedAt: '2026-09-29T09:00:42.800Z',
      title: 'build authentication',
    }),
  );
}

describe('the TUI commands', () => {
  it('opens the overview when lou is called without a command', async () => {
    const out: string[] = [];
    const code = await runCli([], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: workspace(),
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('RECENT RUNS');
  });

  it('opens the inspector of one run', async () => {
    const root = workspace();
    withRun(root);
    const out: string[] = [];
    const code = await runCli(['inspect', '12'], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: root,
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('run-12');
    expect(out.join('\n')).toContain('build authentication');
  });

  it('fails when the run does not exist', async () => {
    const out: string[] = [];
    const code = await runCli(['inspect', '99'], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: workspace(),
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(1);
    expect(out.join('\n')).toContain('No run found');
  });

  it('asks for an issue number', async () => {
    const out: string[] = [];
    const code = await runCli(['inspect'], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: workspace(),
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(1);
    expect(out.join('\n')).toContain('Usage: lou inspect');
  });

  it('lists the agent roles', async () => {
    const out: string[] = [];
    const code = await runCli(['agents'], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: workspace(),
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('developer');
    expect(out.join('\n')).toContain('reviewer');
  });

  it('shows the configuration', async () => {
    const out: string[] = [];
    const code = await runCli(['config'], {
      reader: { read: () => Promise.resolve('') } as never,
      cwd: workspace(),
      interactive: false,
      out: (line: string) => out.push(line),
      err: (line: string) => out.push(line),
    });

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('CONFIGURATION');
    expect(out.join('\n')).toContain('fail-closed');
  });
});
