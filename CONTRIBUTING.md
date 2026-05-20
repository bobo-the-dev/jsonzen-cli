# Contributing to jsonzen (CLI)

Thanks for considering a contribution.

## Dev setup

```bash
pnpm install
pnpm test
pnpm build
node dist/cli.mjs --help
```

## House rules

- **Pure stdin/stdout.** Commands read from stdin or a file, write to
  stdout or a file. No network, no telemetry, no auto-updates.
- **Unix exit codes.** `0` on success, non-zero on failure. Use the
  helpers in [`src/lib/exit.ts`](./src/lib/exit.ts).
- **95% line + branch coverage** on every file in `src/`.
  `pnpm test:coverage` must stay green.
- **Cyclomatic complexity ≤ 8** on every function. The ESLint
  `complexity` rule fails CI above that — break large functions into
  composable helpers instead of disabling the rule.
- **JSDoc on every public export.** Summary + `@param` + `@returns`
  (and `@throws` if applicable). The ESLint `jsdoc/require-jsdoc`
  rule fails CI on missing docs.
- **No `any`, no non-null `!`, no `console.log`.** Write to stdout via
  the helpers in `src/lib/io.ts` so the redirect-to-file path works
  uniformly.
- **One concern per commit.** Conventional-commit prefix preferred
  (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- **Commit the regenerated coverage badge.** `pnpm test:coverage`
  rewrites `docs/badges/coverage.svg` from the latest report. If your
  change moved coverage, include the updated SVG in the same commit.

## Before opening a PR

```bash
pnpm validate
```

This runs `format:check`, `lint`, `typecheck`, `test:coverage`, and
`build` in sequence. All five must be green.

## Releases

Maintainers cut releases by pushing a `v*` tag, or via the manual
**Run workflow** button on the Release workflow's Actions page. CI
builds, tests, runs the binary smoke check, and publishes to npm with
provenance.
