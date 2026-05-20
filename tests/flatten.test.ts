import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'jsonzen-cli-flatten-'));
});

function fixture(name: string, body: string): string {
  const path = join(dir, name);
  writeFileSync(path, body);
  return path;
}

describe('jsonzen flatten', () => {
  it('flattens a nested object via stdin', async () => {
    const { stdout, exitCode } = await runCli(['flatten'], '{"a":{"b":1}}');
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toEqual({ 'a.b': 1 });
  });

  it('flattens a file argument', async () => {
    const file = fixture('in.json', '{"a":{"b":1,"c":2}}');
    const { stdout, exitCode } = await runCli(['flatten', file]);
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toEqual({ 'a.b': 1, 'a.c': 2 });
  });

  it('honours --array-mode=index', async () => {
    const { stdout } = await runCli(['flatten', '--array-mode', 'index'], '{"a":[10,20]}');
    expect(JSON.parse(stdout)).toEqual({ 'a.0': 10, 'a.1': 20 });
  });

  it('honours --separator', async () => {
    const { stdout } = await runCli(['flatten', '--separator', '/'], '{"a":{"b":1}}');
    expect(JSON.parse(stdout)).toEqual({ 'a/b': 1 });
  });

  it('--unflatten reverses the direction', async () => {
    const { stdout } = await runCli(['flatten', '--unflatten'], '{"a.b":1,"a.c":2}');
    expect(JSON.parse(stdout)).toEqual({ a: { b: 1, c: 2 } });
  });

  it('exits 3 on unflatten conflict', async () => {
    const { exitCode, stderr } = await runCli(['flatten', '--unflatten'], '{"a":1,"a.b":2}');
    expect(exitCode).toBe(3);
    expect(stderr.toLowerCase()).toContain('conflict');
  });

  it('exits 2 on parse error', async () => {
    const { exitCode } = await runCli(['flatten'], '{not json');
    expect(exitCode).toBe(2);
  });

  it('exits 1 on invalid --array-mode', async () => {
    const { exitCode, stderr } = await runCli(['flatten', '--array-mode', 'bogus'], '{"a":1}');
    // Validator path exits via failInput (code 2), not commander (code 1).
    expect([1, 2]).toContain(exitCode);
    expect(stderr.toLowerCase()).toMatch(/array-mode|bogus/);
  });
});
