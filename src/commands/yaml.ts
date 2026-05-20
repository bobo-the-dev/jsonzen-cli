import { jsonToYaml, yamlToJson } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failConvert, failInput } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

function parseYamlIndent(raw: string): 2 | 4 | undefined {
  const parsed = Number.parseInt(raw, 10);
  if (parsed === 2) {
    return 2;
  }
  if (parsed === 4) {
    return 4;
  }
  return undefined;
}

async function runYaml(file: string | undefined, opts: YamlOpts): Promise<void> {
  if (opts.to === true && opts.from === true) {
    failInput('Cannot use --to and --from together.', opts.json);
  }
  const input = await readInput(file);
  const indent = parseYamlIndent(opts.indent);
  if (indent === undefined) {
    failInput(`--indent must be 2 or 4, got "${opts.indent}".`, opts.json);
  }
  const config = { indent, sortKeys: opts.sort, documentMarker: false };
  const result = opts.from === true ? yamlToJson(input, config) : jsonToYaml(input, config);
  if (!result.ok) {
    failConvert(result.error.message, opts.json);
  }
  await writeOutput(opts.output, result.value);
}

/**
 * Build the `yaml` subcommand: converts between JSON and YAML.
 */
export function yamlCommand(): Command {
  return new Command('yaml')
    .description('Convert between JSON and YAML.')
    .argument('[file]', 'Input file. Omit or use "-" for stdin.')
    .option('--to', 'Convert JSON → YAML (default).')
    .option('--from', 'Convert YAML → JSON.')
    .option('-i, --indent <n>', 'YAML indent.', '2')
    .option('-s, --sort', 'Sort keys alphabetically.', false)
    .option('-o, --output <file>', 'Write to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen yaml --to data.json -o data.yaml
  $ cat config.yaml | jsonzen yaml --from
`,
    )
    .action(runYaml);
}

type YamlOpts = {
  to?: boolean;
  from?: boolean;
  indent: string;
  sort: boolean;
  output?: string;
  json: boolean;
};
