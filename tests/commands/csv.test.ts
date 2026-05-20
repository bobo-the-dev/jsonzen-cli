import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { csvCommand } from '../../src/commands/csv';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-csv-'));

describe('csv command (in-process)', () => {
  it('converts JSON array to CSV by default', async () => {
    const r = await runInProcess(csvCommand(), ['csv'], '[{"a":1,"b":2}]');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('a,b');
  });

  it('converts CSV to JSON with --from', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--from'], 'a,b\n1,2\n');
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual([{ a: 1, b: 2 }]);
  });

  it('--quote-all wraps every field', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--quote-all'], '[{"a":1,"b":2}]');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/"a","b"/);
  });

  it('--delimiter chooses the column separator', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--delimiter', ';'], '[{"a":1,"b":2}]');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('a;b');
  });

  it('rejects an unknown --delimiter with exit 2', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--delimiter', '!'], '[{"a":1}]');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/delimiter/);
  });

  it('rejects an unknown --newline with exit 2', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--newline', 'crlfx'], '[{"a":1}]');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/newline/);
  });

  it('--to and --from together exits 2', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--to', '--from'], '[{"a":1}]');
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toMatch(/--to.*--from/);
  });

  it('accepts --newline crlf', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--newline', 'crlf'], '[{"a":1,"b":2}]');
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toMatch(/\r\n/);
  });

  it('writes to -o', async () => {
    const out = join(workdir, 'out.csv');
    const r = await runInProcess(csvCommand(), ['csv', '-o', out], '[{"a":1,"b":2}]');
    expect(r.exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toContain('a,b');
  });

  it('emits a convert envelope when --from receives empty CSV', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--from', '--json'], '   ');
    expect(r.exitCode).toBe(3);
  });

  it('--no-header treats first row as data', async () => {
    const r = await runInProcess(csvCommand(), ['csv', '--from', '--no-header'], '1,2\n3,4\n');
    expect(r.exitCode).toBe(0);
  });
});
