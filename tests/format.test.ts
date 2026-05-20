import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

describe('jsonzen format', () => {
  it('pretty-prints stdin with default 2-space indent', async () => {
    const { stdout, exitCode } = await runCli(['format'], '{"a":1,"b":2}');
    expect(exitCode).toBe(0);
    expect(stdout).toContain('"a": 1');
    expect(stdout).toContain('"b": 2');
  });

  it('sorts object keys with --sort', async () => {
    const { stdout } = await runCli(['format', '--sort'], '{"b":1,"a":2}');
    const aPos = stdout.indexOf('"a"');
    const bPos = stdout.indexOf('"b"');
    expect(aPos).toBeGreaterThan(-1);
    expect(bPos).toBeGreaterThan(aPos);
  });

  it('exits non-zero on invalid JSON', async () => {
    const { exitCode, stderr } = await runCli(['format'], '{bad}');
    expect(exitCode).not.toBe(0);
    expect(stderr.length).toBeGreaterThan(0);
  });
});
