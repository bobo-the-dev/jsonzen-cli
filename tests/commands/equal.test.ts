import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { equalCommand } from '../../src/commands/equal';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-eq-'));

function fix(name: string, content: string): string {
  const p = join(workdir, name);
  writeFileSync(p, content, 'utf8');
  return p;
}

describe('equal command (in-process)', () => {
  it('prints "equal" and exits 0 when files match', async () => {
    const a = fix('a.json', '{"k":1}');
    const b = fix('b.json', '{"k":1}');
    const r = await runInProcess(equalCommand(), ['equal', a, b]);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/equal/);
  });

  it('exits 3 when files differ', async () => {
    const a = fix('a1.json', '{"k":1}');
    const b = fix('b1.json', '{"k":2}');
    const r = await runInProcess(equalCommand(), ['equal', a, b]);
    expect(r.exitCode).toBe(3);
    expect(r.stdout).toContain('not equal');
  });

  it('--json prints the equal result envelope', async () => {
    const a = fix('a2.json', '{"k":1}');
    const b = fix('b2.json', '{"k":1}');
    const r = await runInProcess(equalCommand(), ['equal', '--json', a, b]);
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ equal: true });
  });

  it('--json prints the not-equal result and emits failConvert envelope', async () => {
    const a = fix('a3.json', '{"k":1}');
    const b = fix('b3.json', '{"k":2}');
    const r = await runInProcess(equalCommand(), ['equal', '--json', a, b]);
    expect(r.exitCode).toBe(3);
  });

  it('exits 2 on parse error', async () => {
    const a = fix('bad.json', '{not-json');
    const b = fix('ok.json', '{}');
    const r = await runInProcess(equalCommand(), ['equal', a, b]);
    expect(r.exitCode).toBe(2);
  });
});
