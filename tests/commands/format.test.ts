import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { formatCommand } from '../../src/commands/format';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-fmt-'));

describe('format command (in-process)', () => {
  it('pretty-prints stdin with default 2-space indent', async () => {
    const r = await runInProcess(formatCommand(), ['format'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('"a": 1');
  });

  it('honours --indent 4', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--indent', '4'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('    "a": 1');
  });

  it('falls back to 2-space indent for --indent 0', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--indent', '0'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('  "a": 1');
  });

  it('falls back to 2-space indent for --indent 8 (any non-4 positive)', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--indent', '8'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('  "a": 1');
  });

  it('rejects --indent with a non-numeric value (exit 2)', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--indent', 'oops'], '{"a":1}');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/indent/);
  });

  it('rejects --indent with a negative value (exit 2)', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--indent', '-1'], '{"a":1}');
    expect(r.exitCode).toBe(2);
  });

  it('emits a JSON error envelope on parse failure', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('writes to -o path', async () => {
    const out = join(workdir, 'out.json');
    const r = await runInProcess(formatCommand(), ['format', '-o', out], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toEqual({ a: 1 });
  });

  it('sorts keys with --sort', async () => {
    const r = await runInProcess(formatCommand(), ['format', '--sort'], '{"b":1,"a":2}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout.indexOf('"a"')).toBeLessThan(r.stdout.indexOf('"b"'));
  });
});
