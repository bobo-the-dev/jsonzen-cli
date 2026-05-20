import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { validateCommand } from '../../src/commands/validate';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-val-'));

function fix(name: string, content: string): string {
  const p = join(workdir, name);
  writeFileSync(p, content, 'utf8');
  return p;
}

describe('validate command (in-process)', () => {
  it('passes a valid object against a draft-2020-12 schema', async () => {
    const schema = fix(
      's-ok.json',
      JSON.stringify({
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      }),
    );
    const r = await runInProcess(validateCommand(), ['validate', '-', schema], '{"name":"alice"}');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ valid: true });
  });

  it('exits 3 when data is invalid (exit code propagates)', async () => {
    const schema = fix(
      's-bad.json',
      JSON.stringify({
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      }),
    );
    const r = await runInProcess(validateCommand(), ['validate', '-', schema], '{}');
    expect(r.exitCode).toBe(3);
  });

  it('rejects an unknown --mode with exit 2', async () => {
    const schema = fix('s-m.json', JSON.stringify({ type: 'object' }));
    const data = fix('d-m.json', '{}');
    const r = await runInProcess(validateCommand(), ['validate', '--mode', 'bogus', data, schema]);
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/mode/);
  });

  it('writes the result envelope to -o', async () => {
    const schema = fix('s-out.json', JSON.stringify({ type: 'object' }));
    const out = join(workdir, 'val-out.json');
    const r = await runInProcess(validateCommand(), ['validate', '-', schema, '-o', out], '{}');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toMatchObject({ valid: true });
  });

  it('reports a convert error envelope when the schema itself is broken', async () => {
    const schema = fix('s-broken.json', '{not-json');
    const data = fix('d-broken.json', '{}');
    const r = await runInProcess(validateCommand(), ['validate', '--json', data, schema]);
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('honours --strict, --coerce, --use-defaults flags', async () => {
    const schema = fix(
      's-flags.json',
      JSON.stringify({
        type: 'object',
        properties: { age: { type: 'integer', default: 0 } },
      }),
    );
    const data = fix('d-flags.json', '{}');
    const r = await runInProcess(validateCommand(), [
      'validate',
      '--strict',
      '--coerce',
      '--use-defaults',
      data,
      schema,
    ]);
    expect(r.exitCode).toBe(0);
  });
});
