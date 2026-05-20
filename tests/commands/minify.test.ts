import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { minifyCommand } from '../../src/commands/minify';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-min-'));

describe('minify command (in-process)', () => {
  it('strips whitespace and writes to stdout', async () => {
    const r = await runInProcess(minifyCommand(), ['minify'], '{\n  "x": 1\n}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout.trim()).toBe('{"x":1}');
    // bytes-saved report on stderr
    expect(r.stderr).toMatch(/saved/);
  });

  it('suppresses the bytes-saved report with --quiet', async () => {
    const r = await runInProcess(minifyCommand(), ['minify', '--quiet'], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(r.stderr).toBe('');
  });

  it('writes to -o path', async () => {
    const out = join(workdir, 'min-out.json');
    const r = await runInProcess(minifyCommand(), ['minify', '-o', out], '{"a":1}');
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toContain('{"a":1}');
  });

  it('emits a JSON error envelope on parse failure', async () => {
    const r = await runInProcess(minifyCommand(), ['minify', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});
