import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

describe('jsonzen jq / jp', () => {
  it('jq extracts values via JSONPath', async () => {
    const { stdout, exitCode } = await runCli(
      ['jq', '$.users[*].name'],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as string[];
    expect(parsed).toEqual(['a', 'b']);
  });

  it('jp extracts values via JMESPath', async () => {
    const { stdout, exitCode } = await runCli(
      ['jp', 'users[*].name'],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(exitCode).toBe(0);
    // JMESPath returns one value per query; the CLI unwraps the core's
    // single-element matches[] so users get the raw JMESPath result.
    const parsed = JSON.parse(stdout) as string[];
    expect(parsed).toEqual(['a', 'b']);
  });
});
