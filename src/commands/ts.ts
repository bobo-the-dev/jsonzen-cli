import { jsonToTypeScript } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `ts` subcommand: generates TypeScript declarations from sample JSON.
 */
export function tsCommand(): Command {
  return new Command('ts')
    .description('Generate TypeScript type declarations from sample JSON (powered by quicktype).')
    .argument('[file]', 'Sample JSON. Omit or use "-" for stdin.')
    .option('-n, --name <name>', 'Top-level type name.', 'Root')
    .option('--interface', 'Emit `interface` declarations instead of `type` aliases.', false)
    .option(
      '--strict-optional',
      'Use `: T | undefined` instead of `?: T` for optional fields.',
      false,
    )
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen ts api.json -n ApiResponse
  $ cat sample.json | jsonzen ts --interface
`,
    )
    .action(async (file: string | undefined, opts: TsOpts) => {
      const input = await readInput(file);
      const result = await jsonToTypeScript(input, {
        topLevelName: opts.name,
        preferInterface: opts.interface,
        questionMarkOptional: !opts.strictOptional,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
    });
}

type TsOpts = {
  name: string;
  interface: boolean;
  strictOptional: boolean;
  output?: string;
  json: boolean;
};
