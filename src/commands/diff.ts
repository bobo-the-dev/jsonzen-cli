import { readFile } from 'node:fs/promises';

import { diffJson } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { writeOutput } from '../lib/io';

/**
 * Build the `diff` subcommand: compares two JSON files semantically.
 */
export function diffCommand(): Command {
  return new Command('diff')
    .description('Compare two JSON documents semantically. Exits non-zero if they differ.')
    .argument('<left>', 'Left JSON file.')
    .argument('<right>', 'Right JSON file.')
    .option('-o, --output <file>', 'Write the diff JSON to file instead of stdout.')
    .option('--json', 'Always emit machine-readable output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen diff a.json b.json
  $ jsonzen diff before.json after.json -o changes.json
`,
    )
    .action(async (leftPath: string, rightPath: string, opts: DiffOpts) => {
      const [left, right] = await Promise.all([
        readFile(leftPath, 'utf8'),
        readFile(rightPath, 'utf8'),
      ]);
      const result = diffJson(left, right, {
        arrayMatching: 'position',
        coerceTypes: false,
        ignoreCase: false,
        ignoreWhitespace: false,
        depthLimit: 100,
        inlineHighlight: 'line',
      });
      if (!result.ok) {
        failConvert(result.error.message, opts.json);
      }
      await writeOutput(opts.output, JSON.stringify(result.value, null, 2));
      if (result.value.changes.length > 0) {
        process.exit(3);
      }
    });
}

type DiffOpts = {
  output?: string;
  json: boolean;
};
