import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runCli } from '../src/cli';
import { createMemoryReader } from './memory-reader';

interface Manifest {
  version?: string;
}

const rootManifestPath = fileURLToPath(new URL('../../../package.json', import.meta.url));
const cliManifestPath = fileURLToPath(new URL('../package.json', import.meta.url));

function readManifest(path: string): Manifest {
  return JSON.parse(readFileSync(path, 'utf8')) as Manifest;
}

async function printedVersion(): Promise<string> {
  const lines: string[] = [];
  await runCli(['--version'], {
    reader: createMemoryReader({}),
    cwd: '',
    out: (line: string) => lines.push(line),
    err: (line: string) => lines.push(line),
  });
  return lines.join('\n');
}

describe('release version', () => {
  it('repository version matches the CLI package version', async () => {
    const rootPackage = readManifest(rootManifestPath);
    const cliPackage = readManifest(cliManifestPath);

    expect(rootPackage.version).toMatch(/^\d+\.\d+\.\d+(?:\.\d+)?$/);
    expect(cliPackage).not.toHaveProperty('version');
    expect(await printedVersion()).toBe(`lou ${rootPackage.version}`);
  });
});
