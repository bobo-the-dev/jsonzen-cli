import { describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

const SAMPLE = '{"id":42,"name":"Ada","tags":["x","y"]}';

describe('jsonzen ts', () => {
  it('emits a TypeScript declaration', async () => {
    const { stdout, exitCode } = await runCli(['ts', '-n', 'Sample'], SAMPLE);
    expect(exitCode).toBe(0);
    expect(stdout).toMatch(/Sample/);
    expect(stdout).toMatch(/id|name|tags/);
  });
});

describe('jsonzen zod', () => {
  it('emits a Zod schema declaration', async () => {
    const { stdout, exitCode } = await runCli(['zod', '-n', 'sampleSchema'], SAMPLE);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('z.');
  });
});

describe('jsonzen pydantic', () => {
  it('emits a Pydantic class', async () => {
    const { stdout, exitCode } = await runCli(['pydantic', '-n', 'Sample'], SAMPLE);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('BaseModel');
  });
});

describe('jsonzen schema', () => {
  it('emits a JSON Schema document', async () => {
    const { stdout, exitCode } = await runCli(['schema'], SAMPLE);
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as { $schema: string; type: string };
    expect(parsed.$schema).toContain('json-schema.org');
    expect(parsed.type).toBe('object');
  });
});
