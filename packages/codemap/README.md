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
> **Under construction.** This package is being built one task at a time and is not published yet. Today the `codemap` command only prints its help and version; the subcommands `update`, `ack`, `tasks`, `build`, `check`, `docs-check` and `init` arrive in later tasks. The plan lives in [`docs/brain/modules/codemap/`](../../docs/brain/modules/codemap/README.md).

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
```

Every command exits `0` on success, `1` when it found problems in the project, and `2` when it was called wrongly or its config is bad.

The same command line is available as a function, for tests and for tools that embed it:

```ts
import { runCli } from "@sgx4u/codemap";

process.exitCode = await runCli({
    argv: process.argv.slice(2),
    stdout: process.stdout,
    stderr: process.stderr,
});
```

<br />

<h2 id="functions">📘 Functions</h2>

- [`runCli`](./src/cli/run-cli/run-cli.md) runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code. The parameter list is in [FUNCTIONS.md](./FUNCTIONS.md).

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
