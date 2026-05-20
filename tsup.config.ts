import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { cli: 'src/cli.ts' },
  format: ['esm'],
  outExtension: () => ({ js: '.mjs' }),
  banner: { js: '#!/usr/bin/env node' },
  target: 'node20',
  clean: true,
  // Source maps deliberately disabled for the published tarball: tsup emits
  // maps with `sourcesContent` populated, which embeds the full TypeScript
  // source and ships it via dist/. For a proprietary CLI whose `files`
  // whitelist excludes `src/`, that defeats the point. Stack traces still
  // work; they reference the bundled cli.mjs lines instead of original .ts
  // lines, which is acceptable for a single-file CLI.
  sourcemap: false,
  minify: false,
  splitting: false,
  treeshake: true,
});
