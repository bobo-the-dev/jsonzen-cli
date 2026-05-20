# Changelog

All notable changes to `jsonzen` (CLI) are documented here. This project
follows [Semantic Versioning](https://semver.org/).

## 1.0.0 — unreleased

First release of `jsonzen` as a standalone MIT package, extracted from
the JSONZen monorepo.

### Highlights

- 15 subcommands covering format, minify, validate, diff, equal,
  query (JSONPath + JMESPath), JWT decode, flatten, mock-from-schema,
  and conversions between JSON ↔ YAML / CSV / TypeScript / Zod /
  Pydantic / JSON Schema.
- Powered by [`@jsonzen/core`](https://npmjs.com/package/@jsonzen/core).
- Pure stdin/stdout, Unix exit codes, zero network calls.

### Changed

- License is now MIT (was proprietary).
- Coverage instrumented by Vitest's v8 provider (was `c8`).
