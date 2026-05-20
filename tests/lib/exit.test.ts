import { describe, expect, it, vi } from 'vitest';

import { EXIT, fail, failConvert, failInput } from '../../src/lib/exit';

function spyAll(): {
  stderr: string[];
  exitCode: number | undefined;
  restore: () => void;
} {
  const stderr: string[] = [];
  const handle: { exitCode: number | undefined } = { exitCode: undefined };
  const stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation((chunk: unknown) => {
    stderr.push(typeof chunk === 'string' ? chunk : (chunk as Buffer).toString('utf8'));
    return true;
  });
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    handle.exitCode = code ?? 0;
    throw new Error(`__exit__:${code ?? 0}`);
  }) as never);
  return {
    stderr,
    get exitCode(): number | undefined {
      return handle.exitCode;
    },
    restore() {
      stderrSpy.mockRestore();
      exitSpy.mockRestore();
    },
  };
}

describe('lib/exit', () => {
  it('EXIT exposes the documented exit codes', () => {
    expect(EXIT).toMatchObject({
      OK: 0,
      USAGE: 1,
      INPUT: 2,
      CONVERT: 3,
      RUNTIME: 4,
    });
  });

  it('fail() prints a coloured human message and exits with the given code', () => {
    const harness = spyAll();
    try {
      try {
        fail({ kind: 'oops', message: 'boom' }, { code: 7 });
      } catch {
        // ignore
      }
      expect(harness.exitCode).toBe(7);
      const joined = harness.stderr.join('');
      expect(joined).toContain('oops:');
      expect(joined).toContain('boom');
    } finally {
      harness.restore();
    }
  });

  it('fail() with json=true emits a JSON envelope on stderr', () => {
    const harness = spyAll();
    try {
      try {
        fail({ message: 'plain' }, { code: 9, json: true });
      } catch {
        // ignore
      }
      const out = harness.stderr.join('').trim();
      expect(harness.exitCode).toBe(9);
      const parsed = JSON.parse(out) as { error: { message: string } };
      expect(parsed.error.message).toBe('plain');
    } finally {
      harness.restore();
    }
  });

  it('failInput() uses the input-error code and "input" kind', () => {
    const harness = spyAll();
    try {
      try {
        failInput('bad input', true);
      } catch {
        // ignore
      }
      expect(harness.exitCode).toBe(EXIT.INPUT);
      const parsed = JSON.parse(harness.stderr.join('').trim()) as {
        error: { kind: string; message: string };
      };
      expect(parsed.error.kind).toBe('input');
      expect(parsed.error.message).toBe('bad input');
    } finally {
      harness.restore();
    }
  });

  it('failConvert() uses the convert-error code and "convert" kind', () => {
    const harness = spyAll();
    try {
      try {
        failConvert('bad data', false);
      } catch {
        // ignore
      }
      expect(harness.exitCode).toBe(EXIT.CONVERT);
      expect(harness.stderr.join('')).toContain('convert:');
    } finally {
      harness.restore();
    }
  });

  it('fail() without a kind uses the generic "error:" prefix', () => {
    const harness = spyAll();
    try {
      try {
        fail({ message: 'nope' }, { code: 4 });
      } catch {
        // ignore
      }
      expect(harness.stderr.join('')).toContain('error:');
    } finally {
      harness.restore();
    }
  });
});
