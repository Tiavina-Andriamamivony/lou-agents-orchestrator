import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runCli } from '../src/cli';
import { createMemoryReader } from './memory-reader';

interface Manifest {
  readonly version?: string;
}

const cliManifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as Manifest;
const rootManifest = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
) as Record<string, unknown>;
const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
const onboarding = readFileSync(new URL('../../../onboarding.md', import.meta.url), 'utf8');

describe('version', () => {
  it('keeps a single source of truth for the Lou version', async () => {
    expect(rootManifest).not.toHaveProperty('version');

    const out: string[] = [];
    const code = await runCli(['--version'], {
      reader: createMemoryReader({}),
      cwd: '',
      out: (line: string) => out.push(line),
      err: () => undefined,
    });

    expect(code).toBe(0);
    expect(cliManifest.version).toBeTypeOf('string');
    expect(out.join('\n')).toBe(`lou ${cliManifest.version}`);
    expect(readme).toContain(String(cliManifest.version));
    expect(onboarding).toContain(String(cliManifest.version));
  });
});
