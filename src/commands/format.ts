import { formatJson } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

function normaliseIndent(indent: number): 2 | 4 {
  if (indent === 4) {
    return 4;
  }
  return 2;
}

/**
 * Build the `format` subcommand: pretty-prints JSON with line-accurate errors.
 */
export function formatCommand(): Command {
  return new Command('format')
    .description('Pretty-print JSON with line-accurate errors.')
    .argument('[file]', 'JSON file to format. Omit or use "-" for stdin.')
    .option('-i, --indent <n>', 'Indent width in spaces.', '2')
    .option('-s, --sort', 'Sort object keys alphabetically.', false)
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen format api.json --sort
  $ cat ugly.json | jsonzen format --indent 4
`,
    )
    .action(async (file: string | undefined, opts: FormatOpts) => {
      const input = await readInput(file);
      const indent = Number.parseInt(opts.indent, 10);
      if (Number.isNaN(indent) || indent < 0) {
        failInput(`--indent must be a non-negative integer, got "${opts.indent}".`, opts.json);
      }
      const indentValue = normaliseIndent(indent);
      const result = formatJson(input, {
        indent: indentValue,
        sortKeys: opts.sort,
        trailingNewline: true,
        escapeNonAscii: false,
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, result.value);
    });
}

type FormatOpts = {
  indent: string;
  sort: boolean;
  output?: string;
  json: boolean;
};
