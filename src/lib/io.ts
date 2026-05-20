import { readFile, writeFile } from 'node:fs/promises';

/**
 * Read input from a file path, `-` (stdin), or `undefined` (also stdin). The
 * default-stdin convention matches `cat` and friends so commands compose with
 * pipes naturally.
 */
export async function readInput(arg: string | undefined): Promise<string> {
  if (arg === undefined || arg === '-') {
    return readStdin();
  }
  return readFile(arg, 'utf8');
}

async function readStdin(): Promise<string> {
  // Look up process.stdin at call time so tests can swap it via
  // Object.defineProperty without juggling module-level bindings.
  const input = process.stdin;
  if (input.isTTY) {
    throw new Error(
      'No input. Pipe data in, pass a file path, or use `-` to explicitly read from stdin.',
    );
  }
  let buf = '';
  for await (const chunk of input) {
    buf += typeof chunk === 'string' ? chunk : (chunk as Buffer).toString('utf8');
  }
  return buf;
}

/** Write output to a file path, or stdout when path is undefined. */
export async function writeOutput(path: string | undefined, content: string): Promise<void> {
  if (path === undefined || path === '-') {
    process.stdout.write(content.endsWith('\n') ? content : `${content}\n`);
    return;
  }
  await writeFile(path, content, 'utf8');
}
