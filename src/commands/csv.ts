import { csvToJson, jsonToCsv } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

type CsvNewline = 'lf' | 'crlf';
type CsvDelimiter = ',' | ';' | '\t' | '|';

const VALID_NEWLINES: readonly CsvNewline[] = ['lf', 'crlf'];
const VALID_DELIMITERS: readonly CsvDelimiter[] = [',', ';', '\t', '|'];

function isNewline(value: string): value is CsvNewline {
  return (VALID_NEWLINES as readonly string[]).includes(value);
}

function isDelimiter(value: string): value is CsvDelimiter {
  return (VALID_DELIMITERS as readonly string[]).includes(value);
}

async function runCsv(file: string | undefined, opts: CsvOpts): Promise<void> {
  if (opts.to === true && opts.from === true) {
    failInput('Cannot use --to and --from together.', opts.json);
  }
  const input = await readInput(file);
  const newline = opts.newline;
  if (!isNewline(newline)) {
    failInput(`--newline must be "lf" or "crlf", got "${newline}".`, opts.json);
  }
  const delimiter = opts.delimiter;
  if (!isDelimiter(delimiter)) {
    failInput(`--delimiter must be one of "," ";" tab "|", got "${delimiter}".`, opts.json);
  }
  const config = {
    delimiter,
    newline,
    hasHeader: opts.header,
    quoteAll: opts.quoteAll,
  };
  const result = opts.from === true ? csvToJson(input, config) : jsonToCsv(input, config);
  if (!result.ok) {
    failConvert(result.error.message, opts.json);
  }
  await writeOutput(opts.output, result.value);
}

/**
 * Build the `csv` subcommand: converts between JSON arrays and CSV.
 */
export function csvCommand(): Command {
  return new Command('csv')
    .description('Convert between JSON arrays and CSV.')
    .argument('[file]', 'Input file. Omit or use "-" for stdin.')
    .option('--to', 'Convert JSON → CSV (default).')
    .option('--from', 'Convert CSV → JSON.')
    .option('-d, --delimiter <char>', 'Field delimiter.', ',')
    .option('--no-header', 'Treat first CSV row as data, not headers (with --from).')
    .option('--quote-all', 'Quote every CSV field, not just the ones that need it.', false)
    .option('--newline <kind>', 'Line ending for output: lf | crlf.', 'lf')
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen csv --to users.json -o users.csv
  $ cat data.csv | jsonzen csv --from --delimiter ';'
`,
    )
    .action(runCsv);
}

type CsvOpts = {
  to?: boolean;
  from?: boolean;
  delimiter: string;
  header: boolean;
  quoteAll: boolean;
  newline: string;
  output?: string;
  json: boolean;
};
