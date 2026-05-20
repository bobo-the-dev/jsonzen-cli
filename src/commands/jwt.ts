import { decodeJwt } from '@jsonzen/core/jwt';
import { Command } from 'commander';

import { failConvert } from '../lib/exit';
import { readInput, writeOutput } from '../lib/io';

async function resolveJwtToken(token: string | undefined): Promise<string> {
  // Unlike file-shaped commands, jwt's positional arg is the token value
  // itself. Only fall back to stdin when explicitly passed `-` or omitted.
  if (token === undefined || token === '-') {
    return (await readInput(token)).trim();
  }
  return token.trim();
}

async function runJwtDecode(token: string | undefined, opts: JwtOpts): Promise<void> {
  const raw = await resolveJwtToken(token);
  const result = decodeJwt(raw, { stripBearer: opts.stripBearer });
  if (!result.ok) {
    failConvert(result.error.message, opts.json);
  }
  const out = {
    header: result.value.header,
    payload: result.value.payload,
    signature: result.value.signature,
    expiresAt: result.value.expiresAt?.toISOString() ?? null,
    issuedAt: result.value.issuedAt?.toISOString() ?? null,
    notBefore: result.value.notBefore?.toISOString() ?? null,
    isExpired: result.value.isExpired,
  };
  await writeOutput(opts.output, JSON.stringify(out, null, 2));
}

/**
 * Build the `jwt` subcommand: decodes JWTs without verifying the signature.
 */
export function jwtCommand(): Command {
  const cmd = new Command('jwt').description('Decode JWTs without verifying the signature.');

  cmd
    .command('decode')
    .description('Decode a JWT and print the header + payload as JSON.')
    .argument('[token]', 'JWT string. Omit or use "-" to read from stdin.')
    .option('--no-strip-bearer', 'Do not strip "Bearer " prefix from the input.')
    .option('-o, --output <file>', 'Write JSON to file instead of stdout.')
    .option('--json', 'Machine-readable error output.', false)
    .addHelpText(
      'after',
      `
Examples:
  $ jsonzen jwt decode eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ4In0.x
  $ echo "$JWT" | jsonzen jwt decode
`,
    )
    .action(runJwtDecode);

  return cmd;
}

type JwtOpts = {
  stripBearer: boolean;
  output?: string;
  json: boolean;
};
