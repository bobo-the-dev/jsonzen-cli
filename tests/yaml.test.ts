import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

describe('jsonzen yaml', () => {
  it('--to converts JSON → YAML', async () => {
    const { stdout, exitCode } = await runCli(['yaml', '--to'], '{"a":1,"b":[2,3]}');
    expect(exitCode).toBe(0);
    expect(stdout).toContain('a: 1');
    expect(stdout).toContain('b:');
  });

  it('--from converts YAML → JSON', async () => {
    const { stdout, exitCode } = await runCli(['yaml', '--from'], 'a: 1\nb:\n  - 2\n  - 3\n');
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as { a: number; b: number[] };
    expect(parsed.a).toBe(1);
    expect(parsed.b).toEqual([2, 3]);
  });
});
