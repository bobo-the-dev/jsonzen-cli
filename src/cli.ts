import { Command } from 'commander';

import { csvCommand } from './commands/csv';
import { diffCommand } from './commands/diff';
import { equalCommand } from './commands/equal';
import { flattenCommand } from './commands/flatten';
import { formatCommand } from './commands/format';
import { jwtCommand } from './commands/jwt';
import { minifyCommand } from './commands/minify';
import { mockCommand } from './commands/mock';
import { pydanticCommand } from './commands/pydantic';
import { jpCommand, jqCommand } from './commands/query';
import { schemaCommand } from './commands/schema';
import { tsCommand } from './commands/ts';
import { validateCommand } from './commands/validate';
import { yamlCommand } from './commands/yaml';
import { zodCommand } from './commands/zod';
import { fail, EXIT } from './lib/exit';
import { readVersion } from './lib/version';

const program = new Command()
  .name('jsonzen')
  .description('JSONZen — privacy-first JSON tools in your terminal.')
  .version(readVersion(), '-v, --version', 'Print the CLI version.')
  .helpOption('-h, --help', 'Show help for a command.')
  .showHelpAfterError('(use --help for usage)');

program.addCommand(formatCommand());
program.addCommand(minifyCommand());
program.addCommand(validateCommand());
program.addCommand(diffCommand());
program.addCommand(equalCommand());
program.addCommand(flattenCommand());
program.addCommand(jqCommand());
program.addCommand(jpCommand());
program.addCommand(jwtCommand());
program.addCommand(yamlCommand());
program.addCommand(csvCommand());
program.addCommand(tsCommand());
program.addCommand(zodCommand());
program.addCommand(pydanticCommand());
program.addCommand(schemaCommand());
program.addCommand(mockCommand());

program.parseAsync(process.argv).catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  // Map common I/O failures to the input-error exit code (2) so shell
  // pipelines can tell "you gave me a bad path" from "the code blew up".
  // Node uses `err.code` for filesystem errors (ENOENT, EACCES, EISDIR).
  const code =
    typeof (err as { code?: unknown }).code === 'string' &&
    ['ENOENT', 'EACCES', 'EISDIR', 'ENOTDIR', 'EPERM'].includes((err as { code: string }).code)
      ? EXIT.INPUT
      : EXIT.RUNTIME;
  const kind = code === EXIT.INPUT ? 'input' : 'runtime';
  fail({ kind, message }, { code });
});
