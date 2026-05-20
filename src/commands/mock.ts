import { readFile } from 'node:fs/promises';

import { jsonFromSchema } from '@jsonzen/core/convert';
import { Command } from 'commander';

import { failInput } from '../lib/exit';

function parseFiniteNumber(value: string | undefined): number | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildMockConfig(opts: MockOpts): {
  seed?: number;
  arrayMinItems?: number;
  arrayMaxItems?: number;
} {
  const config: { seed?: number; arrayMinItems?: number; arrayMaxItems?: number } = {};
  const seed = parseFiniteNumber(opts.seed);
  if (seed !== undefined) {
    config.seed = seed;
  }
  const arrayMinItems = parseFiniteNumber(opts.minItems);
  if (arrayMinItems !== undefined) {
    config.arrayMinItems = arrayMinItems;
  }
  const arrayMaxItems = parseFiniteNumber(opts.maxItems);
  if (arrayMaxItems !== undefined) {
    config.arrayMaxItems = arrayMaxItems;
  }
  return config;
}

async function runMock(schemaPath: string, opts: MockOpts): Promise<void> {
  const text = await readFile(schemaPath, 'utf8');
  const result = jsonFromSchema(text, buildMockConfig(opts));
  if (!result.ok) {
    failInput(result.error.message, opts.json);
  }
  process.stdout.write(`${result.value}\n`);
}

/**
 * Build the `mock` subcommand: generates sample JSON from a JSON Schema.
 */
export function mockCommand(): Command {
  return new Command('mock')
    .description('Generate sample JSON data from a JSON Schema. Inverse of `jsonzen schema`.')
    .argument('<schema>', 'Path to a JSON Schema file.')
    .option('--seed <n>', 'PRNG seed for deterministic output.')
    .option('--min-items <n>', 'Default array minItems when the schema does not constrain it.')
    .option('--max-items <n>', 'Default array maxItems when the schema does not constrain it.')
    .option('--json', 'Always emit machine-readable error envelopes.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen mock api.schema.json --seed 42
  $ jsonzen mock user.schema.json --min-items 5 --max-items 20
`,
    )
    .action(runMock);
}

type MockOpts = {
  seed?: string;
  minItems?: string;
  maxItems?: string;
  json: boolean;
};
