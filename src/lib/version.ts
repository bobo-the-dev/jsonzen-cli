import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * Reads the package.json `version` at runtime. Walks up at most three levels
 * to handle both source (`src/lib`) and built (`dist`) layouts without a
 * separate codegen step.
 */
export function readVersion(): string {
  for (const candidate of [
    join(here, '..', 'package.json'),
    join(here, '..', '..', 'package.json'),
    join(here, '..', '..', '..', 'package.json'),
  ]) {
    try {
      const raw = readFileSync(candidate, 'utf8');
      const parsed = JSON.parse(raw) as { version?: string };
      if (typeof parsed.version === 'string') {
        return parsed.version;
      }
    } catch {
      // try next candidate
    }
  }
  return '0.0.0';
}
