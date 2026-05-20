<div align="center">

<img src="./docs/og.png" alt="jsonzen — JSON tools in your terminal" width="720" />

<h1>jsonzen</h1>

<p>
  <em>JSON tools in your terminal.</em><br/>
  <em>Format · validate · diff · query · convert — without leaving the shell.</em>
</p>

<p>
  <a href="https://www.npmjs.com/package/jsonzen"><img src="https://img.shields.io/npm/v/jsonzen?color=d4ff3a&labelColor=0a0a0b&style=for-the-badge" alt="npm" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-d4ff3a?labelColor=0a0a0b&style=for-the-badge" alt="MIT" /></a>
  <a href="https://github.com/bobo-the-dev/jsonzen-cli/actions/workflows/ci.yml"><img src="https://github.com/bobo-the-dev/jsonzen-cli/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  <a href="./CONTRIBUTING.md"><img src="./docs/badges/coverage.svg" alt="coverage" /></a>
</p>

</div>

---

## Install

```bash
npm i -g jsonzen
```

<sub>or <code>pnpm add -g jsonzen</code> · <code>yarn global add jsonzen</code> · <code>bun add -g jsonzen</code> · or <code>npx jsonzen &lt;command&gt;</code> for one-off runs</sub>

---

## Why

Every JSON tool you'd otherwise tab over to a web app for — format, diff,
JSONPath query, JWT decode, JSON ↔ YAML/CSV/TypeScript — wrapped in one
binary that reads stdin, writes stdout, exits with Unix codes. Zero
network calls. Zero telemetry. MIT.

Powered by [`@jsonzen/core`](https://npmjs.com/package/@jsonzen/core), the
same engine behind [jsonzen.dev](https://jsonzen.dev).

---

## Commands

<table>
<tr>
<td width="33%" valign="top">

**`format`**

<sub>Pretty-print JSON with line-accurate errors.</sub>

<code>--indent · --sort</code>

</td>
<td width="33%" valign="top">

**`minify`**

<sub>Strip whitespace. Reports bytes saved on stderr.</sub>

<code>--quiet</code>

</td>
<td width="33%" valign="top">

**`validate`**

<sub>Validate JSON against a JSON Schema (Ajv). Exits 3 on failure.</sub>

<code>--mode · --strict</code>

</td>
</tr>
<tr>
<td valign="top">

**`diff`**

<sub>Semantic diff of two documents. Exits non-zero if they differ.</sub>

<code>--array-mode</code>

</td>
<td valign="top">

**`equal`**

<sub>Structural equality. Exits 0/3 with the first divergence path.</sub>

<code>—</code>

</td>
<td valign="top">

**`jq` / `jp`**

<sub>JMESPath (`jq`) or JSONPath (`jp`) queries. Single-match unwrap.</sub>

<code>--raw</code>

</td>
</tr>
<tr>
<td valign="top">

**`jwt`**

<sub>Decode header, payload, and claims. No signature verification.</sub>

<code>--header · --payload</code>

</td>
<td valign="top">

**`flatten`**

<sub>Flat dot-paths ↔ nested JSON.</sub>

<code>--unflatten · --array-mode</code>

</td>
<td valign="top">

**`mock`**

<sub>Generate realistic sample JSON from a JSON Schema.</sub>

<code>--seed · --max-depth</code>

</td>
</tr>
<tr>
<td valign="top">

**`to-yaml` / `from-yaml`**

<sub>JSON ↔ YAML.</sub>

<code>--indent · --sort-keys</code>

</td>
<td valign="top">

**`to-csv` / `from-csv`**

<sub>JSON ↔ CSV. RFC 4180 quoting.</sub>

<code>--delimiter · --newline</code>

</td>
<td valign="top">

**`to-ts` · `to-zod`**

<sub>JSON sample → TypeScript types or Zod schema.</sub>

<code>--top-level-name</code>

</td>
</tr>
<tr>
<td valign="top">

**`to-pydantic`**

<sub>JSON sample → Pydantic v2 model.</sub>

<code>--optional-syntax</code>

</td>
<td valign="top">

**`to-schema`**

<sub>JSON sample → JSON Schema (Draft 2020-12 or 07).</sub>

<code>--draft · --required</code>

</td>
<td valign="top">

**Help**

<sub>Per-command help with examples.</sub>

<code>jsonzen &lt;cmd&gt; --help</code>

</td>
</tr>
</table>

<sub>Every command reads from stdin, a file argument, or <code>-</code>, and writes to stdout or <code>--output &lt;file&gt;</code>. Compose with pipes the way you'd expect.</sub>

---

## Quick start

_Format a JSON document. Exits 0 on success, non-zero on parse failure._

```bash
$ echo '{"port":8080,"host":"localhost"}' | jsonzen format --indent 2
{
  "port": 8080,
  "host": "localhost"
}
```

---

## Examples

<details open>
<summary><strong>Format a file in place</strong></summary>

```bash
$ jsonzen format api.json --sort --output api.json
```

`--sort` sorts object keys alphabetically. `--output` writes back to the
same file (atomic — the original is replaced only after the new content
is fully written).

</details>

<details>
<summary><strong>Pipe stdin → JSONPath query → stdout</strong></summary>

```bash
$ curl -s https://api.example.com/users \
    | jsonzen jp '$.users[*].email'
[
  "alice@example.com",
  "bob@example.com"
]
```

Use `jq` instead of `jp` for JMESPath syntax. A single-match result is
unwrapped automatically; multi-match results stay as an array.

</details>

<details>
<summary><strong>Validate a config against a JSON Schema</strong></summary>

```bash
$ jsonzen validate config.json schema.json --mode all-errors
$ echo $?
0
$ jsonzen validate bad.json schema.json
/port: must be integer
/host: must be string
$ echo $?
3
```

Exit code `3` means "valid JSON, but schema rejected it". Exit code `2`
means input was unparseable. `0` means valid.

</details>

<details>
<summary><strong>Convert CSV ↔ JSON</strong></summary>

```bash
$ cat users.csv
name,age
alice,30
bob,27

$ jsonzen from-csv users.csv
[
  { "name": "alice", "age": 30 },
  { "name": "bob", "age": 27 }
]

$ jsonzen from-csv users.csv | jsonzen to-csv --delimiter ';'
name;age
alice;30
bob;27
```

</details>

<details>
<summary><strong>Generate TypeScript types from a JSON sample</strong></summary>

```bash
$ echo '{"name":"alice","roles":["admin","editor"]}' \
    | jsonzen to-ts --top-level-name User
export interface User {
  name: string;
  roles: string[];
}
```

Use `to-zod` for a Zod schema, `to-pydantic` for a Pydantic v2 model, or
`to-schema` to infer a JSON Schema (Draft 2020-12 or 07).

</details>

---

## Design rules

**Pure stdin / stdout.** Every command reads from stdin, a file
argument, or `-`, and writes to stdout or a file. Composes with `|`,
`<`, `>` the way Unix tools should.

**Unix exit codes.** `0` for success, `2` for input errors (bad JSON,
missing file), `3` for predicate failures (validate / equal / diff
non-zero result). Anything else is a bug.

**Zero network calls.** The binary never phones home. No auto-update
checks, no analytics, no remote schema fetches. Your data never leaves
your machine.

<sub>Enforced by an ESLint rule set with <code>complexity ≤ 8</code>, no <code>any</code>, no <code>console.log</code>, 95 % line and branch coverage on every file, and JSDoc on every public export. See <a href="./CONTRIBUTING.md">CONTRIBUTING.md</a>.</sub>

---

### Versioning

Semver. The current major is `1`. Breaking changes to flag names or
exit-code meanings only land on a major bump.

### Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). `pnpm validate` must be green
before any PR (format + lint + typecheck + 95% coverage + build +
binary version smoke).

### License

[MIT](./LICENSE) © JSONZen.
