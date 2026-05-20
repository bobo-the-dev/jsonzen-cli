import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { pydanticCommand } from '../../src/commands/pydantic';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-py-'));

describe('pydantic command (in-process)', () => {
  it('emits a Pydantic BaseModel', async () => {
    const r = await runInProcess(pydanticCommand(), ['pydantic'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/BaseModel/);
  });

  it('writes to -o', async () => {
    const out = join(workdir, 'model.py');
    const r = await runInProcess(pydanticCommand(), ['pydantic', '-o', out], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/BaseModel/);
  });

  it('--name picks the top-level class name', async () => {
    const r = await runInProcess(pydanticCommand(), ['pydantic', '-n', 'ApiResponse'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/class\s+ApiResponse/);
  });

  it('emits a convert envelope on bad JSON', async () => {
    const r = await runInProcess(pydanticCommand(), ['pydantic', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
