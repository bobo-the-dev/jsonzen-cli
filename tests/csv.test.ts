import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

describe('jsonzen csv', () => {
  it('--to converts JSON → CSV with header', async () => {
    const { stdout, exitCode } = await runCli(['csv', '--to'], '[{"a":1,"b":2},{"a":3,"b":4}]');
    expect(exitCode).toBe(0);
    expect(stdout).toContain('a,b');
    expect(stdout).toContain('1,2');
    expect(stdout).toContain('3,4');
  });

  it('--from converts CSV → JSON', async () => {
    const { stdout, exitCode } = await runCli(['csv', '--from'], 'a,b\n1,2\n3,4\n');
    expect(exitCode).toBe(0);
    // papaparse coerces numeric-looking CSV values to numbers by default.
    const parsed = JSON.parse(stdout) as Record<string, number | string>[];
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.a).toBe(1);
  });
});
