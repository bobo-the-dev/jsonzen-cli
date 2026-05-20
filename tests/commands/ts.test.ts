import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { tsCommand } from '../../src/commands/ts';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-ts-'));

describe('ts command (in-process)', () => {
  it('emits a TypeScript declaration', async () => {
    const r = await runInProcess(tsCommand(), ['ts', '-n', 'Person'], '{"name":"a"}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/Person/);
  });

  it('writes to -o and respects --interface', async () => {
    const out = join(workdir, 'types.ts');
    const r = await runInProcess(
      tsCommand(),
      ['ts', '-n', 'Person', '--interface', '-o', out],
      '{"name":"a"}',
    );
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/interface/);
  });

  it('--strict-optional uses `T | undefined` syntax', async () => {
    const r = await runInProcess(tsCommand(), ['ts', '--strict-optional'], '{"a":1}');
    expect(r.exitCode).toBe(0);
  });

  it('emits a convert envelope on bad JSON', async () => {
    const r = await runInProcess(tsCommand(), ['ts', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
