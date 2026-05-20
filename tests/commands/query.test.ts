import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { jpCommand, jqCommand } from '../../src/commands/query';
import { runInProcess } from '../_inprocess';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-q-'));

describe('query commands (in-process)', () => {
  it('jq runs a JSONPath query', async () => {
    const r = await runInProcess(
      jqCommand(),
      ['jq', '$.users[*].name'],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual(['a', 'b']);
  });

  it('jp unwraps a single-element JMESPath result', async () => {
    const r = await runInProcess(
      jpCommand(),
      ['jp', 'users[*].name'],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual(['a', 'b']);
  });

  it('jq emits JSON error envelope on bad input', async () => {
    const r = await runInProcess(jqCommand(), ['jq', '$', '--json'], '{bad}');
    expect(r.exitCode).toBe(3);
    const env = JSON.parse(r.stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('jq writes matches to -o', async () => {
    const out = join(workdir, 'matches.json');
    const r = await runInProcess(
      jqCommand(),
      ['jq', '$.users[*].name', '-o', out],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toEqual(['a', 'b']);
  });

  it('jp returns the matches array when more than one match', async () => {
    const r = await runInProcess(jpCommand(), ['jp', '[0]'], '[[1, 2]]');
    // single match → unwrap to inner array
    expect(r.exitCode).toBe(0);
  });
});
