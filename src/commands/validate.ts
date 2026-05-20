import { readFile } from 'node:fs/promises';

import { validateJson } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

/**
 * Build the `validate` subcommand: checks JSON against a JSON Schema via Ajv.
 */
export function validateCommand(): Command {
  return new Command('validate')
    .description('Validate JSON against a JSON Schema (Ajv). Exits 3 on validation failure.')
    .argument('<data>', 'JSON file to validate, or "-" for stdin.')
    .argument('<schema>', 'JSON Schema file.')
    .option('-m, --mode <mode>', 'Error reporting mode: all-errors | fail-fast.', 'all-errors')
    .option('--strict', 'Enable Ajv strict mode (rejects unknown keywords).', false)
    .option('--coerce', 'Coerce values to schema types.', false)
    .option('--use-defaults', 'Apply schema defaults to the data.', false)
    .option('-o, --output <file>', 'Write the validation result JSON to file instead of stdout.')
    .option('--json', 'Always emit machine-readable output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen validate user.json user.schema.json
  $ cat user.json | jsonzen validate - user.schema.json --mode fail-fast
`,
    )
    .action(async (dataPath: string, schemaPath: string, opts: ValidateOpts) => {
      const data = await readInput(dataPath);
      const schema = await readFile(schemaPath, 'utf8');
      const mode = opts.mode;
      if (mode !== 'all-errors' && mode !== 'fail-fast') {
        failInput(`--mode must be "all-errors" or "fail-fast", got "${mode}".`, opts.json);
      }
      const result = validateJson(data, schema, {
        mode,
        strict: opts.strict,
        coerceTypes: opts.coerce,
        useDefaults: opts.useDefaults,
        verbose: false,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, JSON.stringify(result.value, null, 2));
      if (!result.value.valid) {
        process.exit(3);
      }
    });
}

type ValidateOpts = {
  mode: string;
  strict: boolean;
  coerce: boolean;
  useDefaults: boolean;
  output?: string;
  json: boolean;
};
