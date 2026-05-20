import { describe, expect, it } from 'vitest';

import { flattenCommand } from '../../src/commands/flatten';
import { runInProcess } from '../_inprocess';

describe('flatten command (in-process)', () => {
  it('flattens nested JSON with default bracket array-mode', async () => {
    const r = await runInProcess(flattenCommand(), ['flatten'], '{"a":{"b":1}}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('"a.b": 1');
  });

  it('flattens with --array-mode index', async () => {
    const r = await runInProcess(
      flattenCommand(),
      ['flatten', '--array-mode', 'index'],
      '{"a":[1,2]}',
    );
    expect(r.exitCode).toBe(0);
  });

  it('unflattens with --unflatten', async () => {
    const r = await runInProcess(flattenCommand(), ['flatten', '--unflatten'], '{"a.b":1}');
    expect(r.exitCode).toBe(0);
    const out = JSON.parse(r.stdout) as { a: { b: number } };
    expect(out.a.b).toBe(1);
  });

  it('rejects an unknown --array-mode with exit 2', async () => {
    const r = await runInProcess(flattenCommand(), ['flatten', '--array-mode', 'bogus'], '{"a":1}');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/array-mode/);
  });

  it('parse error exits 2 with input kind', async () => {
    const r = await runInProcess(flattenCommand(), ['flatten', '--json'], '{bad}');
    expect(r.exitCode).toBe(2);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('input');
  });

  it('emits a convert envelope on conflicting unflatten paths', async () => {
    const r = await runInProcess(
      flattenCommand(),
      ['flatten', '--unflatten', '--json'],
      '{"a":1,"a.b":2}',
    );
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('honours a custom --separator', async () => {
    const r = await runInProcess(
      flattenCommand(),
      ['flatten', '--separator', '/'],
      '{"a":{"b":1}}',
    );
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('"a/b": 1');
  });
});
