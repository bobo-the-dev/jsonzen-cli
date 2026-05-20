import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { zodCommand } from '../../src/commands/zod';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-zod-'));

describe('zod command (in-process)', () => {
  it('emits a Zod schema declaration', async () => {
    const r = await runInProcess(zodCommand(), ['zod'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/z\.object/);
  });

  it('writes to -o', async () => {
    const out = join(workdir, 'schema.zod.ts');
    const r = await runInProcess(zodCommand(), ['zod', '-o', out], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/z\.object/);
  });

  it('--no-export omits the export keyword', async () => {
    const r = await runInProcess(zodCommand(), ['zod', '--no-export'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).not.toMatch(/^export /m);
  });

  it('emits a convert envelope on bad JSON', async () => {
    const r = await runInProcess(zodCommand(), ['zod', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
