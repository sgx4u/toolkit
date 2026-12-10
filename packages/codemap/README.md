<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/codemap 🌟</h1>

<h3 align="center">Turns a TypeScript repository into a drill-down code map, checks its agent-written notes and its docs in CI, and draws it as one HTML file.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

> [!WARNING]
> **Under construction.** This package is being built one task at a time and is not published yet. Today the `codemap` command prints its help and version, `codemap update` writes the facts files, and `loadConfig` reads the config file; the subcommands `ack`, `tasks`, `build`, `check`, `docs-check` and `init` arrive in later tasks. The plan lives in [`docs/brain/modules/codemap/`](../../docs/brain/modules/codemap/README.md).

`@sgx4u/codemap` reads a repository's TypeScript sources into facts, asks agents to write a short note for every node that needs one, fails CI when a note is missing, stale or orphaned, draws the result as one HTML file that opens from disk, and checks the `docs/` folder against the docs standard. The tool itself never calls a language model and never writes prose.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/codemap       # pnpm
npm install @sgx4u/codemap    # npm
yarn add @sgx4u/codemap       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

The package ships a `codemap` command:

```sh
pnpm exec codemap --help      # usage and the registered commands
pnpm exec codemap --version   # the package version
pnpm exec codemap --config path/to/codemap.config.json <command>
```

Every command exits `0` on success, `1` when it found problems in the project, and `2` when it was called wrongly or its config is bad. Commands read [the config](#config) from `docs/graph/codemap.config.json`, or from the file `--config` names.

The same command line is available as a function, for tests and for tools that embed it:

```ts
import { runCli } from "@sgx4u/codemap";

process.exitCode = await runCli({
    argv: process.argv.slice(2),
    stdout: process.stdout,
    stderr: process.stderr,
    cwd: process.cwd(),
});
```

<br />

<h3 id="update">🔄 codemap update</h3>

```sh
pnpm exec codemap update
# codemap update: 12 facts files, 2 written, 10 kept, 1 removed.
# codemap update: 15 notes files, 1 written, 14 kept.
# missing (1):
#     src/cart.ts#total (empty summary)
# stale (1):
#     src/price.ts#withTax (body changed)
# orphan (0):
```

Reads every source file the config includes and writes one facts file per source file to `out.facts`, mirroring its path: `src/a.ts` becomes `facts/src/a.ts.json`. A facts file lists the file's declarations with their kind, line, exported flag, parameters, return type and generics, never code. It also holds three hashes, the first 12 hex characters of SHA-256:

- **`fileHash`**: every token of the file.
- **`factsHash`**: a declaration's signature, which is its facts and its code outside the body.
- **`bodyHash`**: a declaration's body.

Comments, blank lines, indentation, a formatter's trailing comma and CRLF or LF line endings change none of them. Renaming a local variable changes only `bodyHash`; changing a parameter type changes only `factsHash`.

It also lists the file's edges: each import and re-export of another mapped file (`typeOnly` when only types cross), and each call to a mapped declaration, resolved by the type checker. A call it cannot resolve, such as one on an `any` value or through an interface, is counted in `unresolvedCalls` rather than guessed. Calls into packages are left out.

NestJS code is recognised by decorators imported from `@nestjs/common`. Modules, controllers, providers, routes and DTOs get their own kinds (`nest-module`, `nest-controller`, `nest-provider`, `nest-route`, `nest-dto`). A route lists its HTTP method and full path, such as `GET /bookmarks/:id`. A Nest class lists the classes its constructor injects, and a module lists its imports, controllers, providers and exports by id. Anything that cannot be read, such as a provider written as an object, is kept as text and flagged, never guessed.

React and Next.js code gets its own kinds too. A PascalCase function in a `.tsx` file that returns JSX, including one wrapped in `memo` or `forwardRef`, is a `react-component` that lists its props. A function named `use` plus a capital letter is a `hook`. Under a package's `app/` or `src/app/` folder, the default export of a `page` or `layout` file is a `next-page` or `next-layout` with its route, such as `/bookmarks/[id]` (route groups like `(marketing)` leave no segment). Each HTTP method a `route` file exports is a `next-route-handler` with its method and path. A file that begins with `"use client"` or `"use server"` is marked `client` or `server`.

A file whose bytes would not change is left alone, so a second run writes nothing. A facts file whose source file is gone is removed; facts are generated, so this is safe.

Then it brings the notes in `out.notes` up to date. Notes are YAML that agents write, never the tool: `src/a.ts` has `notes/src/a.ts.yml`, with a `file:` note and a `nodes:` map keyed by node id, a folder has `notes/_folders/<folder>.yml`, and the project has `notes/_project.yml`. `update` adds an empty stub for every node whose kind `require.summary` lists (`exported` covers every exported declaration and `internal-function` every function that is not exported), for every folder when it lists `folder`, and for the project. A stub goes in at its place in id order. No line an agent wrote is changed, moved or removed, the result is already as Prettier would write it, and a second run writes nothing. It then prints three lists, each id with its reason:

- **missing**: a note the config requires is absent (`no note`) or its summary is empty (`empty summary`).
- **stale**: a hash under the note's `reviewed` differs from the facts (`facts changed`, `body changed`, or `file changed` for a file note). A note without `reviewed` is never stale.
- **orphan**: the note's source file is gone (`source file deleted`), or its declaration or folder is (`node removed`). `update` keeps the note; deleting it is up to the agent.

The lists do not change the exit code. The command takes no arguments besides `--config` and exits `2` when the config, a package's tsconfig or a notes file is bad.

<br />

<h3 id="check">🚦 codemap check</h3>

```sh
pnpm exec codemap check
# codemap check: 2 errors, 1 warning.
#     error    drift    src/cart.ts (facts file differs)
#     error    rename   src/price.ts#addTax (likely renamed from src/price.ts#withTax)
#     warning  stale    src/search.ts#rankBy (body changed)
```

Checks the committed map against the code and writes nothing. It extracts the facts in memory, reads the notes, and reports each finding with a severity, a kind, an id and a reason:

- **drift** (error): a facts file is missing, holds other bytes than `update` would write, or has no source file. Run `codemap update`.
- **missing** and **orphan** (errors): as `update` lists them.
- **stale**: a signature change (`facts changed`) follows `staleness.facts`, an error by default. A body change, or for a file note a file change, follows `staleness.body`, a warning by default.
- **rename** (error): a missing note and an orphan whose `reviewed` hash matches the missing node's current hash, reported as one likely rename instead of two findings. Move the note to the new id. A hash shared by several nodes, such as an empty body, gives no hint.

It exits `1` when an error remains and `0` otherwise, so warnings alone pass. `--strict` turns warnings into errors. `--format markdown` prints the findings as a table and, when the `GITHUB_STEP_SUMMARY` environment variable names a file, appends the table to it, so a GitHub Actions job shows it on its summary page:

```yaml
- name: Check the code map
  run: pnpm exec codemap check --strict --format markdown
```

It exits `2` for an unknown argument, a bad config or tsconfig, or a notes file that is not a notes file.

<br />

<h2 id="config">⚙️ Config</h2>

A repository describes what to map in one `codemap.config.json`, by default in `docs/graph/`. Point `$schema` at the published JSON Schema and editors check the file as you type:

```json
{
    "$schema": "https://unpkg.com/@sgx4u/codemap/schema/config.json",
    "schema": 1,
    "root": "../..",
    "tsconfig": "tsconfig.json",
    "packages": [{ "id": "pkg:shelf", "name": "shelf", "path": "." }],
    "include": ["src/**/*.ts", "src/**/*.tsx"],
    "exclude": [
        "**/*.test.ts",
        "**/*.spec.ts",
        "**/*.stories.tsx",
        "**/generated/**"
    ],
    "out": { "facts": "facts", "notes": "notes", "view": "view" }
}
```

| Key         | Required | Meaning                                                                                                                                                                                                            |
| ----------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `$schema`   | no       | Where editors find the JSON Schema.                                                                                                                                                                                |
| `schema`    | yes      | The config format version. Always `1`.                                                                                                                                                                             |
| `root`      | yes      | The repository root, relative to this file.                                                                                                                                                                        |
| `tsconfig`  | yes      | Each package's tsconfig, relative to the package folder.                                                                                                                                                           |
| `packages`  | yes      | At least one `{ id, name, path }`. `id` starts with `pkg:`; `path` is the package folder relative to `root` and must stay inside it (`.` for a single-package repository).                                         |
| `include`   | yes      | At least one source glob, relative to each package folder.                                                                                                                                                         |
| `exclude`   | yes      | Globs to leave out, relative to each package folder. May be empty.                                                                                                                                                 |
| `out`       | yes      | `facts`, `notes` and `view` output folders, relative to this file.                                                                                                                                                 |
| `require`   | no       | `summary`: node kinds that must have a note. Default `["exported", "nest-route", "react-component", "next-page", "file", "folder"]`. `optional`: kinds that may. Default `["internal-function", "const", "type"]`. |
| `staleness` | no       | `facts` and `body`: `"error"` or `"warning"` for a note whose facts hash or body hash changed. Default `"error"` and `"warning"`.                                                                                  |
| `prose`     | no       | `maxSentenceLength` (default `140`) and `forbid`, text a note may not contain (default a backtick, `=>`, `;`, `{`, `}` and `if (`).                                                                                |
| `layout`    | no       | `maxNodesPerLayer` for the drawn map. Default `300`.                                                                                                                                                               |

A section with a default may be left out whole or in part. Unknown keys are rejected at every level, and a `\` in a path is read as `/`. A bad value stops the command with exit `2` and a message that names its key path, such as `packages[0].id: must start with "pkg:"`.

<br />

<h2 id="functions">📘 Functions</h2>

- [`runCli`](./src/cli/run-cli/run-cli.md) runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.
- [`loadConfig`](./src/config/load-config/load-config.md) reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder. It throws `CodemapConfigError` for a missing, unreadable or invalid file.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `node`. Universal code uses web standards and runs in browsers, workers, and Node. Edge code may use web standards and the Workers `nodejs_compat` modules that have an implementation. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
