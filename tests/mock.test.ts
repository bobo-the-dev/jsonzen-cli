import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'jsonzen-cli-mock-'));
});

function fixture(name: string, body: string): string {
  const path = join(dir, name);
  writeFileSync(path, body);
  return path;
}

describe('jsonzen mock', () => {
  it('generates data matching a primitive schema', async () => {
    const schema = fixture('s.json', '{"type":"string","const":"hello"}');
    const { stdout, exitCode } = await runCli(['mock', schema]);
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toBe('hello');
  });

  it('honours --seed (deterministic)', async () => {
    const schema = fixture('s.json', '{"type":"integer","minimum":0,"maximum":1000000}');
    const { stdout: a } = await runCli(['mock', schema, '--seed', '42']);
    const { stdout: b } = await runCli(['mock', schema, '--seed', '42']);
    expect(a).toBe(b);
  });

  it('respects --min-items', async () => {
    const schema = fixture('s.json', '{"type":"array","items":{"type":"string"}}');
    const { stdout } = await runCli(['mock', schema, '--min-items', '5', '--seed', '1']);
    const arr = JSON.parse(stdout) as unknown[];
    expect(arr.length).toBeGreaterThanOrEqual(5);
  });

  it('emits required object props', async () => {
    const schema = fixture(
      's.json',
      JSON.stringify({
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' } },
        required: ['id', 'name'],
      }),
    );
    const { stdout, exitCode } = await runCli(['mock', schema, '--seed', '1']);
    expect(exitCode).toBe(0);
    const obj = JSON.parse(stdout) as Record<string, unknown>;
    expect(obj).toHaveProperty('id');
    expect(obj).toHaveProperty('name');
  });

  it('exits 2 on invalid schema JSON', async () => {
    const schema = fixture('s.json', '{not json');
    const { exitCode } = await runCli(['mock', schema]);
    expect(exitCode).toBe(2);
  });

  it('exits 2 when top-level schema is an array', async () => {
    const schema = fixture('s.json', '[1,2,3]');
    const { exitCode, stderr } = await runCli(['mock', schema]);
    expect(exitCode).toBe(2);
    expect(stderr.toLowerCase()).toContain('object');
  });
});
