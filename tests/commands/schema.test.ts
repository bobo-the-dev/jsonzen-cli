import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { schemaCommand } from '../../src/commands/schema';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-schema-'));

describe('schema command (in-process)', () => {
  it('infers a JSON Schema with default draft 2020-12', async () => {
    const r = await runInProcess(schemaCommand(), ['schema'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('"type"');
  });

  it('--draft 07 produces a draft-07 schema', async () => {
    const r = await runInProcess(schemaCommand(), ['schema', '--draft', '07'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('draft-07');
  });

  it('rejects an unknown --draft with exit 2', async () => {
    const r = await runInProcess(schemaCommand(), ['schema', '--draft', 'bogus'], '{"a":1}');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/draft/);
  });

  it('writes to -o', async () => {
    const out = join(workdir, 'schema.json');
    const r = await runInProcess(schemaCommand(), ['schema', '-o', out], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toMatchObject({ type: 'object' });
  });

  it('emits a convert envelope on bad JSON', async () => {
    const r = await runInProcess(schemaCommand(), ['schema', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
