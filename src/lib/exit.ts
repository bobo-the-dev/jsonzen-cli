import { stderr } from 'node:process';

import kleur from 'kleur';

/**
 * Process-level exit codes used by every command. Stable contract documented
 * in `packages/cli/README.md`.
 */
export const EXIT = {
  OK: 0,
  USAGE: 1,
  INPUT: 2,
  CONVERT: 3,
  RUNTIME: 4,
} as const;

type ErrorEnvelope = {
  kind?: string;
  message: string;
  detail?: unknown;
};

/**
 * Options for `fail`. `code` is the process exit code; `json` toggles the
 * machine-readable error envelope.
 */
export type FailOptions = {
  code: number;
  json?: boolean;
};

/**
 * Print an error and exit with the given code. With `--json`, emit a single
 * JSON object on stderr; otherwise a coloured human message.
 */
export function fail(error: ErrorEnvelope, options: FailOptions): never {
  if (options.json === true) {
    stderr.write(`${JSON.stringify({ error })}\n`);
  } else {
    const prefix = kleur.red(error.kind !== undefined ? `${error.kind}:` : 'error:');
    stderr.write(`${prefix} ${error.message}\n`);
  }
  process.exit(options.code);
}

/** Convenience for `fail` with the input-error code. */
export function failInput(message: string, json: boolean): never {
  return fail({ kind: 'input', message }, { code: EXIT.INPUT, json });
}

/** Convenience for `fail` with the convert-error code. */
export function failConvert(message: string, json: boolean): never {
  return fail({ kind: 'convert', message }, { code: EXIT.CONVERT, json });
}
