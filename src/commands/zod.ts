import { jsonToZodSchema } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `zod` subcommand: generates a Zod runtime validator from sample JSON.
 */
export function zodCommand(): Command {
  return new Command('zod')
    .description('Generate a Zod runtime validator from sample JSON.')
    .argument('[file]', 'Sample JSON. Omit or use "-" for stdin.')
    .option('-n, --name <name>', 'Schema variable name.', 'rootSchema')
    .option('--no-export', 'Omit the leading `export ` keyword from the schema.')
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen zod api.json -n ApiResponseSchema -o schema.ts
  $ cat user.json | jsonzen zod
`,
    )
    .action(async (file: string | undefined, opts: ZodOpts) => {
      const input = await readInput(file);
      const result = await jsonToZodSchema(input, {
        schemaName: opts.name,
        withExport: opts.export,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
    });
}

type ZodOpts = {
  name: string;
  export: boolean;
  output?: string;
  json: boolean;
};
