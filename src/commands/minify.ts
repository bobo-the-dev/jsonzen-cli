import { minifyJson } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `minify` subcommand: strips whitespace from JSON.
 */
export function minifyCommand(): Command {
  return new Command('minify')
    .description('Strip whitespace from JSON. Reports bytes saved on stderr unless --quiet.')
    .argument('[file]', 'JSON file to minify. Omit or use "-" for stdin.')
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('-q, --quiet', 'Suppress the bytes-saved report.', false)
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen minify big.json -o big.min.json
  $ cat data.json | jsonzen minify
`,
    )
    .action(async (file: string | undefined, opts: MinifyOpts) => {
      const input = await readInput(file);
      const result = minifyJson(input, {
        sortKeys: false,
        trailingNewline: false,
        escapeNonAscii: false,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
      if (!opts.quiet) {
        const before = input.length;
        const after = result.value.length;
        const saved = before - after;
        process.stderr.write(`saved ${saved} bytes (${before} → ${after})\n`);
      }
    });
}

type MinifyOpts = {
  output?: string;
  quiet: boolean;
  json: boolean;
};
