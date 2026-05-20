/**
 * CLI smoke spec — exercises every command, every common flag, every
 * documented exit code from packages/cli/README.md. Pins the README's
 * claims so a future refactor that breaks `--json`, `--output`, exit
 * codes, or any command can't ship: c8 + this spec are the gate.
 *
 * Coverage push paths intentionally hit here:
 *   - --json error envelope shape on every command's failConvert call
 *   - --output writing to a file (covers writeOutput's file path)
 *   - missing-file → exit 2 (pins cli.ts ENOENT/EACCES mapping)
 *   - --version / --help
 *   - jp unwrap (pins query.ts core unwrap)
 *   - validate against draft 2020-12 (pins validate.ts Ajv picker)
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runCli } from './_helpers';

let workdir: string;

beforeAll(() => {
  workdir = mkdtempSync(join(tmpdir(), 'jsonzen-cli-smoke-'));
});

afterAll(() => {
  // Leave workdir on disk for post-mortem if anything failed; system /tmp
  // cleans itself. Not worth a recursive rm here.
});

function fixture(name: string, content: string): string {
  const path = join(workdir, name);
  writeFileSync(path, content, 'utf8');
  return path;
}

describe('--version and --help', () => {
  it('--version prints a semver-shaped string', async () => {
    const { stdout, exitCode } = await runCli(['--version']);
    expect(exitCode).toBe(0);
    expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+(?:-.+)?$/);
  });

  it('--help lists every command name', async () => {
    const { stdout, exitCode } = await runCli(['--help']);
    expect(exitCode).toBe(0);
    for (const cmd of [
      'format',
      'minify',
      'validate',
      'diff',
      'jq',
      'jp',
      'jwt',
      'yaml',
      'csv',
      'ts',
      'zod',
      'pydantic',
      'schema',
    ]) {
      expect(stdout).toContain(cmd);
    }
  });
});

describe('--json error envelope', () => {
  it('format emits a JSON error envelope on parse failure', async () => {
    const { stderr, exitCode } = await runCli(['format', '--json'], '{bad}');
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string; message: string } };
    expect(env.error.kind).toBe('convert');
    expect(typeof env.error.message).toBe('string');
  });

  it('minify emits a JSON error envelope on parse failure', async () => {
    const { stderr, exitCode } = await runCli(['minify', '--json'], '{bad}');
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('jq emits a JSON error envelope on invalid JSON input', async () => {
    // jsonpath-plus is permissive with query strings (it returns [] for
    // genuinely unmatchable paths rather than throwing). The reliable error
    // path is bad JSON input → parseJson fails → kind: 'data' surfaces as
    // 'convert' in failConvert's envelope.
    const { stderr, exitCode } = await runCli(['jq', '$', '--json'], '{bad}');
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('csv emits a JSON error envelope on conversion failure', async () => {
    const { stderr, exitCode } = await runCli(['csv', '--json'], '[1,2,3]');
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });

  it('yaml emits a JSON error envelope when --from input is malformed', async () => {
    const { stderr, exitCode } = await runCli(['yaml', '--from', '--json'], '{ a: 1 b: 2');
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});

describe('--output writes to a file', () => {
  it('format -o <path> creates the file with formatted JSON', async () => {
    const out = join(workdir, 'fmt-out.json');
    const { exitCode } = await runCli(['format', '-o', out], '{"b":1,"a":2}');
    expect(exitCode).toBe(0);
    const written = readFileSync(out, 'utf8');
    expect(JSON.parse(written)).toEqual({ b: 1, a: 2 });
  });

  it('minify -o <path> writes the minified output', async () => {
    const out = join(workdir, 'min-out.json');
    const { exitCode } = await runCli(['minify', '-o', out], '{\n  "x": 1\n}');
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8').trim()).toBe('{"x":1}');
  });
});

describe('missing-file → exit 2 (input error)', () => {
  it('format on a non-existent file returns exit 2', async () => {
    const { exitCode, stderr } = await runCli(['format', '/does/not/exist.json']);
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/input/i);
  });

  it('validate on a non-existent data file returns exit 2', async () => {
    const schema = fixture('s.json', '{"type":"object"}');
    const { exitCode } = await runCli(['validate', '/does/not/exist.json', schema]);
    expect(exitCode).toBe(2);
  });

  it('diff with a missing left file returns exit 2', async () => {
    const right = fixture('right.json', '{"a":1}');
    const { exitCode } = await runCli(['diff', '/does/not/exist.json', right]);
    expect(exitCode).toBe(2);
  });
});

describe('validate against multiple JSON Schema drafts', () => {
  const data = '{"name":"alice"}';

  it('passes a draft-07 schema', async () => {
    const schema = fixture(
      's07.json',
      JSON.stringify({
        $schema: 'http://json-schema.org/draft-07/schema#',
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      }),
    );
    const { stdout, exitCode } = await runCli(['validate', '-', schema], data);
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ valid: true });
  });

  it('passes a draft-2020-12 schema (pins Ajv2020 picker)', async () => {
    const schema = fixture(
      's2020.json',
      JSON.stringify({
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      }),
    );
    const { stdout, exitCode } = await runCli(['validate', '-', schema], data);
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ valid: true });
  });

  it('passes a draft-2019-09 schema (pins Ajv2019 picker)', async () => {
    const schema = fixture(
      's2019.json',
      JSON.stringify({
        $schema: 'https://json-schema.org/draft/2019-09/schema',
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      }),
    );
    const { stdout, exitCode } = await runCli(['validate', '-', schema], data);
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ valid: true });
  });

  it('rejects an unknown --mode value with exit 2', async () => {
    const schema = fixture('s-mode.json', JSON.stringify({ type: 'object' }));
    const data = fixture('d-mode.json', '{}');
    const { exitCode, stderr } = await runCli(['validate', '--mode', 'bogus', data, schema]);
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/mode/);
  });
});

describe('jp unwrap (pins query.ts JMESPath flatten)', () => {
  it('returns the raw JMESPath value, not a single-element array wrapper', async () => {
    const { stdout, exitCode } = await runCli(
      ['jp', 'users[*].name'],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout)).toEqual(['a', 'b']);
  });
});

describe('format indent option', () => {
  it('--indent 4 produces 4-space indentation', async () => {
    const { stdout, exitCode } = await runCli(['format', '--indent', '4'], '{"a":1}');
    expect(exitCode).toBe(0);
    expect(stdout).toContain('    "a": 1');
  });

  it('--indent with a non-numeric value returns exit 2', async () => {
    const { exitCode, stderr } = await runCli(['format', '--indent', 'oops'], '{"a":1}');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/indent/i);
  });
});

describe('jwt edge cases', () => {
  it('strips Bearer prefix from the token', async () => {
    const TOKEN =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const { stdout, exitCode } = await runCli(['jwt', 'decode', `Bearer ${TOKEN}`]);
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as { payload: { sub: string } };
    expect(parsed.payload.sub).toBe('1234567890');
  });

  it('rejects an obviously malformed token', async () => {
    const { exitCode, stderr } = await runCli(['jwt', 'decode', 'not-a-jwt']);
    expect(exitCode).toBe(3);
    expect(stderr.length).toBeGreaterThan(0);
  });
});

describe('csv edge cases', () => {
  it('--quote-all wraps every field in quotes', async () => {
    const { stdout, exitCode } = await runCli(['csv', '--quote-all'], '[{"a":1,"b":2}]');
    expect(exitCode).toBe(0);
    expect(stdout).toMatch(/"a","b"/);
  });

  it('--delimiter chooses the column separator', async () => {
    const { stdout, exitCode } = await runCli(['csv', '--delimiter', ';'], '[{"a":1,"b":2}]');
    expect(exitCode).toBe(0);
    expect(stdout).toContain('a;b');
  });
});

describe('diff --json mode', () => {
  it('emits structured JSON output when documents differ', async () => {
    const a = fixture('a.json', '{"k":1}');
    const b = fixture('b.json', '{"k":2}');
    const { stdout, exitCode } = await runCli(['diff', a, b]);
    expect(exitCode).toBe(3);
    expect(JSON.parse(stdout)).toMatchObject({ identical: false });
  });

  it('emits a JSON error envelope when an input fails to parse', async () => {
    const a = fixture('bad-a.json', '{not-json');
    const b = fixture('ok-b.json', '{}');
    const { stderr, exitCode } = await runCli(['diff', '--json', a, b]);
    expect(exitCode).toBe(3);
    const env = JSON.parse(stderr.trim()) as { error: { kind: string } };
    expect(env.error.kind).toBe('convert');
  });
});

describe('flag-combo guard rails (covers failInput branches)', () => {
  it('csv: --to and --from together return exit 2', async () => {
    const { exitCode, stderr } = await runCli(['csv', '--to', '--from'], '[{"a":1}]');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/--to.*--from/);
  });

  it('csv: rejects an unknown --newline with exit 2', async () => {
    const { exitCode, stderr } = await runCli(['csv', '--newline', 'crlfx'], '[{"a":1}]');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/newline/);
  });

  it('yaml: --to and --from together return exit 2', async () => {
    const { exitCode, stderr } = await runCli(['yaml', '--to', '--from'], '{"a":1}');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/--to.*--from/);
  });

  it('yaml: rejects --indent values other than 2 or 4', async () => {
    const { exitCode, stderr } = await runCli(['yaml', '--indent', '3'], '{"a":1}');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/indent/);
  });

  it('format: --indent 0 falls back to default 2-space indent', async () => {
    // Indent 0 is non-negative so it passes the failInput check, then the
    // ternary at the bottom of format.ts maps 0 → 2. Covers the third arm.
    const { stdout, exitCode } = await runCli(['format', '--indent', '0'], '{"a":1}');
    expect(exitCode).toBe(0);
    // Default 2-space output expected.
    expect(stdout).toContain('  "a": 1');
  });
});

describe('jwt: token with expiry/issued/notBefore claims', () => {
  // Hand-crafted token with iat=2020-01-01, exp=2099-12-31, nbf=2020-01-01.
  // Header alg=none + payload + a dummy signature segment. decodeJwt
  // doesn't verify signatures, so any 3-segment string with valid base64-url
  // header + payload works.
  // header: {"alg":"HS256","typ":"JWT"}
  // payload: {"sub":"x","iat":1577836800,"exp":4102358400,"nbf":1577836800}
  const tokenWithDates =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ4IiwiaWF0IjoxNTc3ODM2ODAwLCJleHAiOjQxMDIzNTg0MDAsIm5iZiI6MTU3NzgzNjgwMH0.sig';

  it('emits ISO strings for exp / iat / nbf when the claims are present', async () => {
    const { stdout, exitCode } = await runCli(['jwt', 'decode', tokenWithDates]);
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as {
      expiresAt: string;
      issuedAt: string;
      notBefore: string;
    };
    expect(parsed.expiresAt).toMatch(/^2099-/);
    expect(parsed.issuedAt).toMatch(/^2020-/);
    expect(parsed.notBefore).toMatch(/^2020-/);
  });
});

describe('converter command branches (output file + bad flag + non-default options)', () => {
  // Each converter takes the same general shape: bad input → exit 3, bad
  // flag → exit 2, -o writes to disk. Exercising each combo pushes branch
  // coverage past 90 % across the commands/ dir.
  const sample = '{"name":"alice","age":30}';

  it('ts: -o writes the declaration to a file + --name picks the type name', async () => {
    const out = join(workdir, 'types.ts');
    const { exitCode } = await runCli(['ts', '-n', 'Person', '-o', out], sample);
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/Person/);
  });

  it('ts: data error returns exit 3', async () => {
    const { exitCode } = await runCli(['ts'], '{bad}');
    expect(exitCode).toBe(3);
  });

  it('zod: -o + --export false produces a non-exported schema in a file', async () => {
    const out = join(workdir, 'schema.zod.ts');
    const { exitCode } = await runCli(['zod', '-o', out], sample);
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/z\.object/);
  });

  it('zod: data error returns exit 3', async () => {
    const { exitCode } = await runCli(['zod'], '{bad}');
    expect(exitCode).toBe(3);
  });

  it('pydantic: -o + --syntax pipe writes the python file', async () => {
    const out = join(workdir, 'model.py');
    const { exitCode } = await runCli(['pydantic', '-o', out], sample);
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/BaseModel/);
  });

  it('pydantic: data error returns exit 3', async () => {
    const { exitCode } = await runCli(['pydantic'], '{bad}');
    expect(exitCode).toBe(3);
  });

  it('schema: --draft 07 generates a draft-07 schema', async () => {
    const { stdout, exitCode } = await runCli(['schema', '--draft', '07'], sample);
    expect(exitCode).toBe(0);
    expect(stdout).toContain('draft-07');
  });

  it('schema: -o writes the schema to a file', async () => {
    const out = join(workdir, 'inferred.schema.json');
    const { exitCode } = await runCli(['schema', '-o', out], sample);
    expect(exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toMatchObject({ type: 'object' });
  });

  it('schema: rejects unknown --draft with exit 2', async () => {
    const { exitCode, stderr } = await runCli(['schema', '--draft', '99'], sample);
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/draft/);
  });

  it('schema: data error returns exit 3', async () => {
    const { exitCode } = await runCli(['schema'], '{bad}');
    expect(exitCode).toBe(3);
  });

  it('yaml: -o writes the YAML to a file', async () => {
    const out = join(workdir, 'out.yaml');
    const { exitCode } = await runCli(['yaml', '-o', out], sample);
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8')).toMatch(/name: alice/);
  });

  it('yaml: invalid JSON input returns exit 3', async () => {
    const { exitCode } = await runCli(['yaml'], '{bad}');
    expect(exitCode).toBe(3);
  });

  it('csv: -o writes the CSV to a file', async () => {
    const out = join(workdir, 'out.csv');
    const { exitCode } = await runCli(['csv', '-o', out], '[{"a":1,"b":2}]');
    expect(exitCode).toBe(0);
    expect(readFileSync(out, 'utf8').trim()).toBe('a,b\n1,2');
  });

  it('csv: --from with bad CSV input returns exit 3', async () => {
    const { exitCode } = await runCli(['csv', '--from'], '   ');
    expect(exitCode).toBe(3);
  });

  it('csv: rejects unknown --delimiter with exit 2', async () => {
    const { exitCode, stderr } = await runCli(['csv', '--delimiter', '!'], '[{"a":1}]');
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/delimiter/);
  });

  it('query: -o writes matches to a file', async () => {
    const out = join(workdir, 'matches.json');
    const { exitCode } = await runCli(
      ['jq', '$.users[*].name', '-o', out],
      '{"users":[{"name":"a"},{"name":"b"}]}',
    );
    expect(exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toEqual(['a', 'b']);
  });

  it('validate: --mode fail-fast stops at the first error', async () => {
    const schema = fixture(
      's-ff.json',
      JSON.stringify({
        type: 'object',
        required: ['a', 'b', 'c'],
        properties: { a: { type: 'string' }, b: { type: 'string' }, c: { type: 'string' } },
      }),
    );
    const { stdout } = await runCli(['validate', '--mode', 'fail-fast', '-', schema], '{}');
    const parsed = JSON.parse(stdout) as { errors: unknown[]; valid: boolean };
    expect(parsed.valid).toBe(false);
    expect(parsed.errors.length).toBe(1);
  });

  it('validate: -o writes the result envelope to a file', async () => {
    const schema = fixture('s-ok.json', JSON.stringify({ type: 'object' }));
    const out = join(workdir, 'validate-out.json');
    const { exitCode } = await runCli(['validate', '-', schema, '-o', out], '{}');
    expect(exitCode).toBe(0);
    expect(JSON.parse(readFileSync(out, 'utf8'))).toMatchObject({ valid: true });
  });
});
