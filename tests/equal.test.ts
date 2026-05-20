import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'jsonzen-cli-'));
});

function writeFixture(name: string, body: string): string {
  const path = join(dir, name);
  writeFileSync(path, body);
  return path;
}

describe('jsonzen equal', () => {
  it('exits 0 when documents are structurally equal', async () => {
    const a = writeFixture('a.json', '{"a":1,"b":2}');
    const b = writeFixture('b.json', '{"b":2,"a":1}');
    const { exitCode, stdout } = await runCli(['equal', a, b]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('equal');
  });

  it('exits 3 when documents differ', async () => {
    const a = writeFixture('a.json', '{"a":1}');
    const b = writeFixture('b.json', '{"a":2}');
    const { exitCode, stdout } = await runCli(['equal', a, b]);
    expect(exitCode).toBe(3);
    expect(stdout).toContain('not equal');
  });

  it('--json emits a machine-readable EqualityResult on stdout', async () => {
    const a = writeFixture('a.json', '{"x":1}');
    const b = writeFixture('b.json', '{"x":1}');
    const { stdout } = await runCli(['equal', a, b, '--json']);
    const parsed = JSON.parse(stdout) as { equal: boolean };
    expect(parsed.equal).toBe(true);
  });

  it('--json on a diff emits firstDifferencePath', async () => {
    const a = writeFixture('a.json', '{"x":{"y":1}}');
    const b = writeFixture('b.json', '{"x":{"y":2}}');
    const { stdout, exitCode } = await runCli(['equal', a, b, '--json']);
    expect(exitCode).toBe(3);
    // stdout is the first line; the error envelope goes to stderr.
    const firstLine = stdout.split('\n')[0] ?? '';
    const parsed = JSON.parse(firstLine) as {
      equal: false;
      firstDifferencePath: string;
    };
    expect(parsed.firstDifferencePath).toBe('/x/y');
  });

  it('exits 2 on parse error in the left side', async () => {
    const a = writeFixture('a.json', '{not json');
    const b = writeFixture('b.json', '{}');
    const { exitCode, stderr } = await runCli(['equal', a, b]);
    expect(exitCode).toBe(2);
    expect(stderr.toLowerCase()).toContain('left');
  });

  it('exits 2 on parse error in the right side', async () => {
    const a = writeFixture('a.json', '{}');
    const b = writeFixture('b.json', '{not json');
    const { exitCode, stderr } = await runCli(['equal', a, b]);
    expect(exitCode).toBe(2);
    expect(stderr.toLowerCase()).toContain('right');
  });
});
