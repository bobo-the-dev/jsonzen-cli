import { flattenJson, unflattenJson, type FlattenArrayMode } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput } from '../lib/io';

const ARRAY_MODES: readonly FlattenArrayMode[] = ['bracket', 'index'];

function isArrayMode(value: string): value is FlattenArrayMode {
  return (ARRAY_MODES as readonly string[]).includes(value);
}

/**
 * Build the `flatten` subcommand: flattens nested JSON to a dot-path map (or reverses with --unflatten).
 */
export function flattenCommand(): Command {
  return new Command('flatten')
    .description('Flatten nested JSON to a flat dot-path map (or reverse with --unflatten).')
    .argument('[file]', 'JSON file. Defaults to stdin.', '-')
    .option('--separator <char>', 'Path separator between keys.', '.')
    .option('--array-mode <mode>', 'How to render array indices: bracket or index.', 'bracket')
    .option('--unflatten', 'Reverse direction — flat map → nested JSON.', false)
    .option('--json', 'Always emit machine-readable error envelopes.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ echo '{"a":{"b":1}}' | jsonzen flatten
  $ jsonzen flatten api.json --array-mode index
  $ echo '{"a.b":1}' | jsonzen flatten --unflatten
`,
    )
    .action(async (file: string, opts: FlattenOpts) => {
      const text = await readInput(file);
      const arrayModeInput = opts.arrayMode;
      if (!isArrayMode(arrayModeInput)) {
        failInput(`Invalid --array-mode: ${arrayModeInput}. Use 'bracket' or 'index'.`, opts.json);
      }
      const cfg = { separator: opts.separator, arrayMode: arrayModeInput };
      const result = opts.unflatten ? unflattenJson(text, cfg) : flattenJson(text, cfg);
      if (!result.ok) {
        if ('kind' in result.error && result.error.kind === 'conflicting-paths') {
          failConvert(result.error.message, opts.json);
        }
        failInput(`Parse error: ${(result.error as { message: string }).message}`, opts.json);
      }
      process.stdout.write(`${result.value}\n`);
    });
}

type FlattenOpts = {
  separator: string;
  arrayMode: string;
  unflatten: boolean;
  json: boolean;
};
