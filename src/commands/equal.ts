import { readFile } from 'node:fs/promises';

import { jsonDeepEqual } from '@jsonzen/core/json';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';

/**
 * Build the `equal` subcommand: tests two JSON files for structural equality.
 */
export function equalCommand(): Command {
  return new Command('equal')
    .description(
      'Structural equality between two JSON files. Exits 0 if equal, 3 if not, 2 on input error.',
    )
    .argument('<left>', 'Left JSON file.')
    .argument('<right>', 'Right JSON file.')
    .option('--json', 'Always emit machine-readable output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen equal prod.json fixture.json && echo "match" || echo "differ"
  $ jsonzen equal a.json b.json --json
`,
    )
    .action(async (leftPath: string, rightPath: string, opts: EqualOpts) => {
      const [left, right] = await Promise.all([
        readFile(leftPath, 'utf8'),
        readFile(rightPath, 'utf8'),
      ]);
      const result = jsonDeepEqual(left, right);
      if (!result.ok) {
        failInput(
          `Parse error on ${result.error.side} side: ${result.error.parse.message}`,
          opts.json,
        );
      }
      if (opts.json) {
        process.stdout.write(`${JSON.stringify(result.value)}\n`);
      } else if (result.value.equal) {
        process.stdout.write('equal\n');
      } else {
        process.stdout.write(`not equal: ${result.value.reason}\n`);
        process.stdout.write(`  at: ${result.value.firstDifferencePath}\n`);
      }
      if (!result.value.equal) {
        failConvert(result.value.reason, opts.json);
      }
    });
}

type EqualOpts = {
  json: boolean;
};
