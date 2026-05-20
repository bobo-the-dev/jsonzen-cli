import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

// {"alg":"none","typ":"JWT"}.{"sub":"user1","iat":1700000000}.""
const SAMPLE_JWT =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJ1c2VyMSIsImlhdCI6MTcwMDAwMDAwMH0.';

describe('jsonzen jwt decode', () => {
  it('decodes a token from argv', async () => {
    const { stdout, exitCode } = await runCli(['jwt', 'decode', SAMPLE_JWT]);
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as { header: { alg: string }; payload: { sub: string } };
    expect(parsed.header.alg).toBe('none');
    expect(parsed.payload.sub).toBe('user1');
  });

  it('decodes a token from stdin', async () => {
    const { stdout, exitCode } = await runCli(['jwt', 'decode'], SAMPLE_JWT);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('"sub": "user1"');
  });
});
