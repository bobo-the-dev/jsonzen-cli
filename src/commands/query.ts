import { runQuery } from '@jsonzen/core/query';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

function buildQueryCommand(name: string, language: 'jsonpath' | 'jmespath'): Command {
  return new Command(name)
    .description(`Run a ${language === 'jsonpath' ? 'JSONPath' : 'JMESPath'} query against JSON.`)
    .argument('<query>', `${language} expression.`)
    .argument('[file]', 'JSON file. Omit or use "-" for stdin.')
    .option('-o, --output <file>', 'Write matches to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ cat data.json | jsonzen ${name} '${
    language === 'jsonpath' ? '$.users[*].name' : 'users[*].name'
  }'
  $ jsonzen ${name} '${language === 'jsonpath' ? '$..price' : 'store.book[*].price'}' bookstore.json
`,
    )
    .action(async (query: string, file: string | undefined, opts: QueryOpts) => {
      const input = await readInput(file);
      const result = runQuery(input, query, language);
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      // JSONPath naturally produces a list of matches — the runQuery shape
      // mirrors that. JMESPath produces a single value per query; the core
      // wraps it in a one-element array so the web UI can render a uniform
      // matches list, but CLI users expect the raw JMESPath result. Unwrap
      // for jp so `data[*].email` prints `["a","b"]` not `[["a","b"]]`.
      const output =
        language === 'jmespath' && result.value.matches.length === 1
          ? result.value.matches[0]
          : result.value.matches;
      await writeOutput(opts.output, JSON.stringify(output, null, 2));
    });
}

/**
 * Build the `jq` subcommand: runs a JSONPath query against JSON.
 */
export function jqCommand(): Command {
  return buildQueryCommand('jq', 'jsonpath');
}

/**
 * Build the `jp` subcommand: runs a JMESPath query against JSON.
 */
export function jpCommand(): Command {
  return buildQueryCommand('jp', 'jmespath');
}

type QueryOpts = {
  output?: string;
  json: boolean;
};
