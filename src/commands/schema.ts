import { jsonToSchema } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `schema` subcommand: infers a JSON Schema from sample JSON.
 */
export function schemaCommand(): Command {
  return new Command('schema')
    .description('Infer a JSON Schema from sample JSON.')
    .argument('[file]', 'Sample JSON. Omit or use "-" for stdin.')
    .option('-d, --draft <draft>', 'JSON Schema draft: 2020-12 | 07.', '2020-12')
    .option('-n, --name <title>', 'Top-level schema title.', 'Root')
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen schema api.json -o api.schema.json
  $ cat sample.json | jsonzen schema --draft 07
`,
    )
    .action(async (file: string | undefined, opts: SchemaOpts) => {
      const input = await readInput(file);
      const draft = opts.draft;
      if (draft !== '2020-12' && draft !== '07') {
        failInput(`--draft must be "2020-12" or "07", got "${draft}".`, opts.json);
      }
      const result = jsonToSchema(input, {
        draft,
        includeTitles: false,
        markRequired: true,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
    });
}

type SchemaOpts = {
  draft: string;
  name: string;
  output?: string;
  json: boolean;
};
