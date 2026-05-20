import { jsonToPydantic } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `pydantic` subcommand: generates Pydantic v2 BaseModel classes from sample JSON.
 */
export function pydanticCommand(): Command {
  return new Command('pydantic')
    .description('Generate Pydantic v2 BaseModel classes from sample JSON.')
    .argument('[file]', 'Sample JSON. Omit or use "-" for stdin.')
    .option('-n, --name <name>', 'Top-level class name.', 'Root')
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen pydantic api.json -n ApiResponse -o models.py
  $ cat user.json | jsonzen pydantic
`,
    )
    .action(async (file: string | undefined, opts: PydanticOpts) => {
      const input = await readInput(file);
      const result = jsonToPydantic(input, {
        topLevelName: opts.name,
        optionalSyntax: 'pipe',
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
    });
}

type PydanticOpts = {
  name: string;
  output?: string;
  json: boolean;
};
