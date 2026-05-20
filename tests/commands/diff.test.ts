import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { diffCommand } from '../../src/commands/diff';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-diff-'));

function fix(name: string, content: string): string {
  const p = join(workdir, name);
  writeFileSync(p, content, 'utf8');
  return p;
}

describe('diff command (in-process)', () => {
  it('exits 0 when files are identical', async () => {
    const a = fix('a.json', '{"k":1}');
    const b = fix('b.json', '{"k":1}');
    const r = await runInProcess(diffCommand(), ['diff', a, b]);
    expect(r.exitCode).toBe(0);
  });

  it('exits 3 with structured JSON when files differ', async () => {
    const a = fix('a1.json', '{"k":1}');
    const b = fix('b1.json', '{"k":2}');
    const r = await runInProcess(diffCommand(), ['diff', a, b]);
    expect(r.exitCode).toBe(3);
    expect(JSON.parse(r.stdout)).toMatchObject({ identical: false });
  });

  it('writes the diff to -o', async () => {
    const a = fix('a2.json', '{"k":1}');
    const b = fix('b2.json', '{"k":2}');
    const out = join(workdir, 'diff-out.json');
    const r = await runInProcess(diffCommand(), ['diff', a, b, '-o', out]);
    expect(r.exitCode).toBe(3);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toMatchObject({ identical: false });
  });

  it('emits a JSON envelope on parse failure', async () => {
    const a = fix('bad.json', '{nope');
    const b = fix('ok.json', '{}');
    const r = await runInProcess(diffCommand(), ['diff', '--json', a, b]);
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
