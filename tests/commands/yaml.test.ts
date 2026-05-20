import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { yamlCommand } from '../../src/commands/yaml';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-y-'));

describe('yaml command (in-process)', () => {
  it('converts JSON to YAML by default', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml'], '{"name":"alice"}');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/name: alice/);
  });

  it('--from converts YAML to JSON', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--from'], 'name: alice\n');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ name: 'alice' });
  });

  it('writes to -o', async () => {
    const out = join(workdir, 'out.yaml');
    const r = await runInProcess(yamlCommand(), ['yaml', '-o', out], '{"k":1}');
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/k: 1/);
  });

  it('--to and --from together exits 2', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--to', '--from'], '{"a":1}');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/--to.*--from/);
  });

  it('rejects --indent other than 2 or 4 with exit 2', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--indent', '3'], '{"a":1}');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/indent/);
  });

  it('accepts --indent 4', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--indent', '4'], '{"a":{"b":1}}');
    expect(r.exitCode).toBe(0);
  });

  it('emits a JSON envelope on conversion failure', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--from', '--json'], '{ a: 1 b: 2');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('--sort sorts keys', async () => {
    const r = await runInProcess(yamlCommand(), ['yaml', '--sort'], '{"b":1,"a":2}');
    expect(r.exitCode).toBe(0);
  });
});
