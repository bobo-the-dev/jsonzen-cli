import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { readInput, writeOutput } from '../../src/lib/io';

const workdir = mkdtempSync(join(tmpdir(), 'jsonzen-io-'));

function stubStdin(content: string): () => void {
  const isTtyDescriptor = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY');
  Object.defineProperty(process.stdin, 'isTTY', { configurable: true, get: () => false });
  const originalStdin = process.stdin;
  const fake = Readable.from([Buffer.from(content, 'utf8')]) as unknown as NodeJS.ReadStream;
  Object.defineProperty(process, 'stdin', { configurable: true, get: () => fake });
  return () => {
    Object.defineProperty(process, 'stdin', {
      configurable: true,
      value: originalStdin,
      writable: false,
    });
    if (isTtyDescriptor !== undefined) {
      Object.defineProperty(process.stdin, 'isTTY', isTtyDescriptor);
    }
  };
}

describe('lib/io readInput', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads from a file path', async () => {
    const path = join(workdir, 'input.json');
    writeFileSync(path, '{"k":1}', 'utf8');
    expect(await readInput(path)).toBe('{"k":1}');
  });

  it('reads from stdin when arg is undefined', async () => {
    const restore = stubStdin('from-stdin');
    try {
      expect(await readInput(undefined)).toBe('from-stdin');
    } finally {
      restore();
    }
  });

  it('reads from stdin when arg is "-"', async () => {
    const restore = stubStdin('dash');
    try {
      expect(await readInput('-')).toBe('dash');
    } finally {
      restore();
    }
  });

  it('handles string chunks from stdin (not just Buffers)', async () => {
    // setEncoding('utf8') on stdin produces string chunks; ensure the
    // "string already" branch in readStdin is exercised.
    const isTtyDescriptor = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY');
    Object.defineProperty(process.stdin, 'isTTY', { configurable: true, get: () => false });
    const originalStdin = process.stdin;
    const fake = Readable.from(['hi-string']) as unknown as NodeJS.ReadStream;
    Object.defineProperty(process, 'stdin', { configurable: true, get: () => fake });
    try {
      expect(await readInput(undefined)).toBe('hi-string');
    } finally {
      Object.defineProperty(process, 'stdin', {
        configurable: true,
        value: originalStdin,
        writable: false,
      });
      if (isTtyDescriptor !== undefined) {
        Object.defineProperty(process.stdin, 'isTTY', isTtyDescriptor);
      }
    }
  });

  it('throws when stdin is a TTY and no path is given', async () => {
    const isTtyDescriptor = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY');
    Object.defineProperty(process.stdin, 'isTTY', { configurable: true, get: () => true });
    try {
      await expect(readInput(undefined)).rejects.toThrow(/No input/);
    } finally {
      if (isTtyDescriptor !== undefined) {
        Object.defineProperty(process.stdin, 'isTTY', isTtyDescriptor);
      }
    }
  });
});

describe('lib/io writeOutput', () => {
  it('writes to stdout when path is undefined and appends a newline', async () => {
    const spy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      await writeOutput(undefined, 'hello');
      expect(spy).toHaveBeenCalledWith('hello\n');
    } finally {
      spy.mockRestore();
    }
  });

  it('writes to stdout when path is "-" and preserves an existing newline', async () => {
    const spy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      await writeOutput('-', 'hello\n');
      expect(spy).toHaveBeenCalledWith('hello\n');
    } finally {
      spy.mockRestore();
    }
  });

  it('writes to disk when given a real path', async () => {
    const path = join(workdir, 'out.txt');
    await writeOutput(path, 'persisted');
    expect(readFileSync(path, 'utf8')).toBe('persisted');
  });
});
