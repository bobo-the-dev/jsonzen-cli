import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'jsonzen-cli-'));
});

afterEach(() => {
  // tmp dirs are cleaned up by the OS; intentionally not removing here.
});

function writeFixture(name: string, body: string): string {
  const path = join(dir, name);
  writeFileSync(path, body);
  return path;
}

describe('jsonzen diff', () => {
  it('exits 0 when documents match', async () => {
    const a = writeFixture('a.json', '{"a":1}');
    const b = writeFixture('b.json', '{"a":1}');
    const { exitCode } = await runCli(['diff', a, b]);
    expect(exitCode).toBe(0);
  });

  it('exits 3 when documents differ', async () => {
    const a = writeFixture('a.json', '{"a":1}');
    const b = writeFixture('b.json', '{"a":2}');
    const { exitCode, stdout } = await runCli(['diff', a, b]);
    expect(exitCode).toBe(3);
    const parsed = JSON.parse(stdout) as { changes: unknown[] };
    expect(parsed.changes.length).toBeGreaterThan(0);
  });
});

describe('jsonzen validate', () => {
  it('exits 0 on valid data', async () => {
    const data = writeFixture('data.json', '{"a":1}');
    const schema = writeFixture(
      'schema.json',
      JSON.stringify({ type: 'object', properties: { a: { type: 'number' } }, required: ['a'] }),
    );
    const { exitCode } = await runCli(['validate', data, schema]);
    expect(exitCode).toBe(0);
  });

  it('exits 3 on invalid data', async () => {
    const data = writeFixture('data.json', '{"a":"not-a-number"}');
    const schema = writeFixture(
      'schema.json',
      JSON.stringify({ type: 'object', properties: { a: { type: 'number' } }, required: ['a'] }),
    );
    const { exitCode, stdout } = await runCli(['validate', data, schema]);
    expect(exitCode).toBe(3);
    const parsed = JSON.parse(stdout) as { valid: boolean };
    expect(parsed.valid).toBe(false);
  });
});
