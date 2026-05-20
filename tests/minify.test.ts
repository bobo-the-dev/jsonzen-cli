import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

describe('jsonzen minify', () => {
  it('strips whitespace from stdin', async () => {
    const { stdout, exitCode } = await runCli(['minify', '--quiet'], '{\n  "a": 1\n}');
    expect(exitCode).toBe(0);
    expect(stdout.trim()).toBe('{"a":1}');
  });

  it('reports bytes saved on stderr unless --quiet', async () => {
    const { stderr } = await runCli(['minify'], '{\n  "a": 1\n}');
    expect(stderr).toContain('saved');
  });
});
