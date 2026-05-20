import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { mockCommand } from '../../src/commands/mock';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-mock-'));

function fix(name: string, content: string): string {
  const p = join(workdir, name);
  writeFileSync(p, content, 'utf8');
  return p;
}

describe('mock command (in-process)', () => {
  it('generates JSON from a simple schema', async () => {
    const schema = fix(
      's.json',
      JSON.stringify({ type: 'object', properties: { name: { type: 'string' } } }),
    );
    const r = await runInProcess(mockCommand(), ['mock', schema]);
    expect(r.exitCode).toBe(0);
    expect(() => {
      JSON.parse(r.stdout);
    }).not.toThrow();
  });

  it('--seed produces deterministic output', async () => {
    const schema = fix(
      's2.json',
      JSON.stringify({ type: 'object', properties: { name: { type: 'string' } } }),
    );
    const a = await runInProcess(mockCommand(), ['mock', schema, '--seed', '42']);
    const b = await runInProcess(mockCommand(), ['mock', schema, '--seed', '42']);
    expect(a.stdout).toBe(b.stdout);
  });

  it('honours --min-items and --max-items for arrays', async () => {
    const schema = fix('s3.json', JSON.stringify({ type: 'array', items: { type: 'integer' } }));
    const r = await runInProcess(mockCommand(), [
      'mock',
      schema,
      '--min-items',
      '5',
      '--max-items',
      '5',
      '--seed',
      '1',
    ]);
    expect(r.exitCode).toBe(0);
    const arr = JSON.parse(r.stdout) as unknown[];
    expect(arr.length).toBe(5);
  });

  it('emits failInput envelope on a broken schema file', async () => {
    const schema = fix('bad.json', '{not-json');
    const r = await runInProcess(mockCommand(), ['mock', schema, '--json']);
    expect(r.exitCode).toBe(2);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('input');
  });

  it('ignores non-finite seed values', async () => {
    const schema = fix(
      's4.json',
      JSON.stringify({ type: 'object', properties: { name: { type: 'string' } } }),
    );
    const r = await runInProcess(mockCommand(), ['mock', schema, '--seed', 'NaN']);
    expect(r.exitCode).toBe(0);
  });
});
