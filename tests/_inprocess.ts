/**
 * Helpers for in-process Commander invocations. Lets vitest's v8 coverage
 * instrument the imported source modules — spawning the binary through execa
 * (see _helpers.ts) reports 0 % since v8 doesn't trace into the subprocess.
 */
import { Readable } from 'node:stream';

import { Command } from 'commander';
import { vi, type MockInstance } from 'vitest';

export type CapturedRun = {
  stdout: string;
  stderr: string;
  exitCode: number;
};

class ExitSignal extends Error {
  readonly code: number;
  constructor(code: number) {
    super(`__exit__:${code}`);
    this.code = code;
  }
}

/**
 * Build a fresh Commander program with a single subcommand attached. The
 * program is configured with `exitOverride` so help/version don't tear down
 * vitest.
 */
export function makeProgram(sub: Command): Command {
  const program = new Command().exitOverride();
  program.exitOverride();
  program.addCommand(sub);
  return program;
}

/**
 * Run an action via Commander and capture its stdout, stderr, and exit code.
 * Any call to `process.exit` throws an internal sentinel which we translate
 * into the captured `exitCode`. Stdout/stderr writes are intercepted and
 * concatenated into the returned strings.
 */
export async function runInProcess(
  sub: Command,
  argv: readonly string[],
  stdinContent?: string,
): Promise<CapturedRun> {
  const program = makeProgram(sub);

  const out: string[] = [];
  const err: string[] = [];
  let exitCode = 0;

  const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk: unknown) => {
    out.push(typeof chunk === 'string' ? chunk : (chunk as Buffer).toString('utf8'));
    return true;
  });
  const stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation((chunk: unknown) => {
    err.push(typeof chunk === 'string' ? chunk : (chunk as Buffer).toString('utf8'));
    return true;
  });
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new ExitSignal(code ?? 0);
  }) as never);

  const stdinRestore = stubStdin(stdinContent);

  try {
    await program.parseAsync(['node', 'jsonzen', ...argv], { from: 'node' });
  } catch (e: unknown) {
    if (e instanceof ExitSignal) {
      exitCode = e.code;
    } else if (e instanceof Error && 'exitCode' in e) {
      // commander's CommanderError carries exitCode
      exitCode = (e as { exitCode?: number }).exitCode ?? 1;
    } else {
      throw e;
    }
  } finally {
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
    exitSpy.mockRestore();
    stdinRestore();
  }

  return { stdout: out.join(''), stderr: err.join(''), exitCode };
}

function stubStdin(content: string | undefined): () => void {
  if (content === undefined) {
    return () => {
      /* no-op */
    };
  }
  const isTtyDescriptor = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY');
  Object.defineProperty(process.stdin, 'isTTY', {
    configurable: true,
    get: () => false,
  });

  const originalStdin = process.stdin;
  const fake = Readable.from([Buffer.from(content, 'utf8')]) as unknown as NodeJS.ReadStream;
  Object.defineProperty(process, 'stdin', {
    configurable: true,
    get: () => fake,
  });

  return () => {
    Object.defineProperty(process, 'stdin', {
      configurable: true,
      value: originalStdin,
      writable: false,
    });
    if (isTtyDescriptor !== undefined) {
      Object.defineProperty(process.stdin, 'isTTY', isTtyDescriptor);
    } else {
      // best-effort cleanup
      Object.defineProperty(process.stdin, 'isTTY', {
        configurable: true,
        value: true,
      });
    }
  };
}

export type SpyHandle = MockInstance;
