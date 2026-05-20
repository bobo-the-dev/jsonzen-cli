import { resolve } from 'node:path';

import { execa, execaNode } from 'execa';

const DIST_PATH = resolve(__dirname, '..', 'dist', 'cli.mjs');
const SRC_PATH = resolve(__dirname, '..', 'src', 'cli.ts');
const TSX_BIN = resolve(__dirname, '..', 'node_modules', '.bin', 'tsx');

// When coverage is being measured (c8 wraps the run via NODE_V8_COVERAGE)
// we run the CLI through tsx so v8 sees the original src/*.ts files —
// otherwise the bundled dist/cli.mjs would be the only thing recorded and
// every src file would read 0 %. Outside coverage runs we drive the built
// artifact (faster, exercises the real shipped binary).
const COVERAGE_MODE = typeof process.env.NODE_V8_COVERAGE === 'string';

export async function runCli(
  args: readonly string[],
  stdin?: string,
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const options = stdin !== undefined ? { input: stdin, reject: false } : { reject: false };
  const result = COVERAGE_MODE
    ? await execa(TSX_BIN, [SRC_PATH, ...args], options)
    : await execaNode(DIST_PATH, [...args], options);
  return {
    stdout: typeof result.stdout === 'string' ? result.stdout : '',
    stderr: typeof result.stderr === 'string' ? result.stderr : '',
    exitCode: result.exitCode ?? 0,
  };
}
