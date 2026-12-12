---
id: codemap
type: module
code: [packages/codemap/]
graph: [dir:packages/codemap]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕸️ Codemap 🕸️</h1>

<h3 align="center">A TypeScript tool that turns a repository into a drill-down graph, keeps it honest in CI, and checks the docs folder too.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Planned code.** `packages/codemap/` does not exist yet. The paths in **Code** are the intended layout; each task replaces a line with the real path when it lands.

<br />

<h2 id="goal">🎯 Goal</h2>

An agent that opens a repository has to read files to find out what exists. A person who wants the big picture has to read the same files, or trust a diagram that was drawn once and has been wrong ever since. Both need a map that is cheap to open, that shows meaning (what a function does for the business, what it takes and gives back) and not only structure, and that cannot quietly go out of date.

Ship `@sgx4u/codemap`, a pure TypeScript package in this repository with one command line, `codemap`:

- it **reads the code** and writes facts (names, types, routes, hashes, edges);
- it **gives agents a note to write** for every node that needs one, and fails CI when a note is missing, stale or orphaned;
- it **draws the result** as one HTML file with a nested, drill-down graph;
- it **checks the docs folder** against the permanent docs standard and keeps its generated blocks true.

Subhajit has Claude Code build it one task at a time. The package maps its own repository first (the dogfood tasks), and the other projects follow as later migrations. The behaviours of the tool are numbered in the Goals of the sub-modules; this module owns the two behaviours that tie them together.

1. **Dogfood.** This repository maps `packages/codemap` and checks its own `docs/` folder in CI, with a note for every exported declaration.
2. **Packaging.** The package can be packed, installed in an empty project and used by following only its README.

**Out of scope:**

- Python, Graphify as a dependency, or any language other than TypeScript and TSX.
- Any call to a language model, or any tool that writes notes for agents.
- A server, a watch mode or an incremental `--changed` mode. Large repositories are measured first; a cache is a new task if the numbers ask for it.
- Publishing a GitHub Pages site, and migrating other repositories (notedale-backend, the toolkit's other packages). Each migration is its own module, using `codemap init`.
- Updating the docs template in the templates repository. Once this ships, that is a separate pull request there.

**Done when:**

- Every behaviour in the Goals of this module and its sub-modules has a test that passes in CI, and the full checks pass on every task's pull request.
- The toolkit runs `pnpm codemap:ci` on its own `packages/codemap` and `docs/` in CI, with a note for every exported declaration.
- The Owner opens `docs/graph/view/index.html` from disk and can go from the project to a function, then read its summary, inputs, outputs and rules.
- The package is ready for the Owner's first publish: the packed tarball installs in an empty project and works by following the README.

<br />

<h2 id="sub-modules">📦 Sub-modules</h2>

In the order the next-task rule searches them, after this module's own tasks:

- [`codemap/cli`](./cli/README.md) — the command line, config, init and the two pnpm scripts.
- [`codemap/extract`](./extract/README.md) — facts from the TypeScript sources: declarations, hashes, edges, NestJS, React and Next.js.
- [`codemap/notes`](./notes/README.md) — agent-written notes, the `check` command, prose rules and `ack`.
- [`codemap/graph`](./graph/README.md) — layers, ghost nodes, layout positions and `graph.json`.
- [`codemap/viewer`](./viewer/README.md) — the single-file page: drill-down, details, sidebar, dialogs.
- [`codemap/docs`](./docs/README.md) — `docs-check` and the generated task blocks.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/package.json   the package, its `codemap` bin and exports                    cli/T-001
packages/codemap/src/index.ts   the public programmatic API                                    cli/T-001, codemap/T-003
packages/codemap/src/…          one folder per area, see each sub-module's Code
packages/codemap/test/fixtures/ shelf, shelf-notes, config, workspace, docs-ok, docs-bad
docs/graph/                     config, facts, notes and view of this repository               codemap/T-001
```

<br />

<h2 id="rules">📏 Rules</h2>

- Pure TypeScript; no Python anywhere (I-1). Runtime `node`, ESM and CommonJS, built with tsdown, tested with Vitest at the package's coverage thresholds.
- Output is deterministic and identical on Windows and Linux: sorted keys, no timestamps, no absolute paths, `/` in ids and paths, line endings normalised before hashing (I-4). The Owner runs the tasks on Windows, so scripts and tests must not rely on a Unix shell.
- The tool owns everything structural. Agents own only meaning: `summary`, `inputs`, `outputs` and `rules`. The tool never calls a language model and never writes prose itself ([notes/D-001](./notes/README.md#d-001)).
- The package follows the toolkit's rules (I-12). Do not publish, tag, add a changeset or edit `release.yml`: changesets start with the first public release, and the Owner publishes `1.0.0` from a laptop.
- Do not touch other packages. A change outside `packages/codemap`, `docs/` and the files a task lists belongs in its own task.
- Invariants that apply here: I-1, I-4, I-12 → [product](../../product.md#invariants).

<br />

<h2 id="architecture">🏛️ Architecture</h2>

```text
source files ──ts-morph──► facts/*.json  (generated, one per source file) ───┐
                                                                             ├─► check ─► CI
notes/*.yml  (written by agents, one per source file, folder, project) ──────┤
                                                                             └─► build ─► view/graph.json + view/index.html
docs/**/*.md ──► docs-check ─► CI           (and `tasks` regenerates the generated blocks)
```

**Where the code goes.** `packages/codemap` is a regular, published `@sgx4u` library with runtime `node`, built by tsdown (ESM and CommonJS, plus one browser bundle for the viewer), tested by Vitest and checked by the toolkit's usual `publint`, `attw` and pack review. Its source follows the toolkit's conventions (see [AGENTS.md](../../../../AGENTS.md#project-rules) and [Q-001](#open-questions)), grouped by area:

```text
packages/codemap/src/
├── cli/        run-cli, the command registry and one file per command
├── config/     load and validate codemap.config.json
├── extract/    ts-morph project, declarations, hashes, edges, nest/, react/, next/
├── facts/      read and write the facts files
├── notes/      read and write notes, stubs, classify, ack
├── check/      drift, missing, stale, orphan, prose, view
├── graph/      layers, ghost nodes, layout positions, graph.json
├── viewer/     the browser code (bundled), the page template
├── docs/       docs-check and the generated task blocks
├── init/       init
└── index.ts    the public programmatic API
```

**Who decides what.** The tool owns everything structural. Agents own only meaning. Facts and the view are generated and never edited by hand.

<br />

<h2 id="data-contract">📐 Data contract</h2>

The formats below are the contract every task builds to. They are the same as the example in the docs standard (`docs/graph/` of the [templates repository](https://github.com/sgx4u/templates/tree/develop/docs/graph)); where this module is more precise, this module wins until the template is updated.

**Folder layout.** Under `docs/graph/` of the repository being mapped:

```text
docs/graph/
├── codemap.config.json
├── facts/<source path>.json            generated
├── notes/<source path>.yml             agent-written
├── notes/_folders/<dir path>.yml       agent-written
├── notes/_project.yml                  agent-written
└── view/graph.json, view/index.html    generated, committed
```

**Node ids.** All paths are relative to the repository root and use `/`.

| Node        | Id                      | Example                                                            |
| ----------- | ----------------------- | ------------------------------------------------------------------ |
| Project     | `project:root`          | `project:root`                                                     |
| Package     | `pkg:<name>`            | `pkg:shelf`                                                        |
| Folder      | `dir:<path>`            | `dir:src/bookmarks`                                                |
| File        | `<path>`                | `src/bookmarks/bookmarks.controller.ts`                            |
| Declaration | `<path>#<Decl.path>`    | `src/bookmarks/bookmarks.controller.ts#BookmarksController.create` |
| Default     | `<path>#default`        | `src/app/bookmarks/[id]/page.tsx#default`                          |
| Route       | `route:<METHOD> <path>` | `route:POST /bookmarks`                                            |

**Config** (`codemap.config.json`, checked by Zod, schema published at `schema/config.json`):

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
    "out": { "facts": "facts", "notes": "notes", "view": "view" },
    "require": {
        "summary": [
            "exported",
            "nest-route",
            "react-component",
            "next-page",
            "file",
            "folder"
        ],
        "optional": ["internal-function", "const", "type"]
    },
    "staleness": { "facts": "error", "body": "warning" },
    "prose": {
        "maxSentenceLength": 140,
        "forbid": ["`", "=>", ";", "{", "}", "if ("]
    },
    "layout": { "maxNodesPerLayer": 300 }
}
```

**Facts** (one file per source file, sorted keys, tab indented, never code):

```json
{
    "schema": 1,
    "file": "src/bookmarks/bookmarks.controller.ts",
    "fileHash": "3f9a0c21d7b4",
    "generatedBy": "@sgx4u/codemap",
    "nodes": [
        {
            "id": "src/bookmarks/bookmarks.controller.ts#BookmarksController.create",
            "kind": "nest-route",
            "line": 14,
            "exported": true,
            "http": { "method": "POST", "path": "/bookmarks" },
            "params": [
                {
                    "name": "body",
                    "source": "@Body()",
                    "type": "CreateBookmarkBody"
                }
            ],
            "returns": "Promise<Bookmark>",
            "factsHash": "4c8b2f61a0d9",
            "bodyHash": "5a0e7c3d19f2"
        }
    ],
    "edges": [
        {
            "from": "src/bookmarks/bookmarks.controller.ts#BookmarksController.create",
            "to": "src/bookmarks/bookmarks.service.ts#BookmarksService.create",
            "rel": "calls",
            "confidence": "static"
        }
    ]
}
```

- **Kinds:** `file`, `function`, `class`, `method`, `type` (type aliases, interfaces and enums), `const`, `react-component`, `hook`, `nest-module`, `nest-controller`, `nest-provider`, `nest-route`, `nest-dto`, `next-page`, `next-layout`, `next-route-handler`.
- **Optional declaration fields** (written only when they apply): `generics` (`name`, `constraint`, `default`), `overloads` (count), `returnsUnresolved` and `typeUnresolved` (and `unresolved` on a parameter) for a type that resolved to `any` without being written so, `optional` and `rest` on a parameter, `type` on a `const` (literal types widened), and on class members `accessor` (`get`, `set`, `get-set`, one node per accessor pair), `static` and `visibility` (`private`, `protected`). Class properties have no node. A `file` node lists `reexports`: the ids, at their definition site, of what it re-exports from other files. Classes and methods list their `decorators` as text, and a parameter its decorators as `source`, with any function in the arguments written as `(…) => …`. NestJS adds `http` (`method`, `path`, and `pathUnresolved` when a path part is not a string constant) on a `nest-route`, `dependencies` (`name`, `type`, and `from`, the id of the injected class when it is on the map) on a Nest class with constructor parameters, and `module` (`imports`, `controllers`, `providers`, `exports`, each entry `{ id }`, also through `forwardRef(() => SomeModule)`, or `{ text, unresolved: true }`) on a `nest-module`. React and Next.js add `props` (`name`, `type`, `optional`, `constraint` from the component's generic parameter, `unresolved`) in place of `params` on a `react-component`, `next-page` or `next-layout`; `route` on a `next-page` or `next-layout`; and `http` on a `next-route-handler`. A `file` node has `client` or `server` when it begins with that directive.
- **Edges:** `imports` (with `typeOnly`), `reexports` and `calls` (with `confidence: static`). An import or re-export edge goes from file id to file id; a call edge goes from the calling declaration (the file id for a top-level call) to the called one. Each file owns the edges that start in it, sorted by `from`, `rel` and `to`, without duplicates. `unresolvedCalls` counts the calls the type checker could not tie to a mapped declaration, and is written only when above zero.
- **Hashes:** the first 12 hex characters of SHA-256. `factsHash` covers the signature (parameters, props, return type, generics, decorators, dependencies): the node's facts without `id` and `line`, and its tokens outside the body. `bodyHash` covers the body's tokens without comments and whitespace; only the hash is kept. `fileHash` covers the whole file's tokens, after line endings are normalised. A trailing comma before a closing bracket is not a token, so a formatter's reflow changes no hash.
- **Facts file:** keys sorted at every depth, tab indented, one final newline, `edges` empty until extract/T-004, and rewritten only when its bytes change.

**Notes** (agent-written, one sentence per field, at most 140 characters, no code):

```yaml
schema: 1
file:
    summary: The HTTP door for Bookmarks; hands every request to the bookmarks service.
    reviewed: { file: 3f9a0c21d7b4 }
nodes:
    "src/bookmarks/bookmarks.controller.ts#BookmarksController.create":
        summary: Saves a new Bookmark for the calling Account.
        inputs:
            body: The URL to save, with an optional Note and Tags.
        outputs: The stored Bookmark with its id and Canonical URL.
        rules:
            - If the Account already saved the same Canonical URL, the answer is a conflict.
        reviewed: { body: 5a0e7c3d19f2, facts: 4c8b2f61a0d9 }
```

A note is **missing** when its entry is absent or its `summary` is empty, **stale** when a `reviewed` hash differs from the facts, and **orphan** when its id no longer exists. Folder and project notes have `summary` and `rules` (the project note also names `packages` and the `layers` that give the colour groups their names) and are never stale, only missing. A file note is stale by `fileHash`, treated with the `staleness.body` setting.

**`graph.json`** (generated):

```json
{
    "schema": 1,
    "inputsHash": "a41f90c6e7d2",
    "generatedBy": "@sgx4u/codemap",
    "project": { "name": "shelf", "root": "project:root" },
    "layers": {
        "project:root": {
            "nodes": [
                {
                    "id": "dir:src",
                    "kind": "folder",
                    "label": "src",
                    "group": "src",
                    "x": 120,
                    "y": -40
                }
            ],
            "edges": [
                {
                    "from": "dir:src",
                    "to": "dir:src/bookmarks",
                    "rel": "contains",
                    "count": 1
                }
            ]
        }
    }
}
```

Each layer is keyed by the id of the node that opens it. Nodes carry label, group, summary, rules, inputs, outputs, params or props, returns, `attention` and `x`, `y`; ghost nodes carry `ghost: true` and the id of the layer they stand for. `inputsHash` covers the config, the facts files and the notes files, in a fixed order, and never the positions.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">🧱 D-001 · Build our own TypeScript codemap instead of using or forking Graphify</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-10, accepted by the Owner

**Context.** The Owner wants a spider-web map of a repository that opens one level at a time (project, packages, folders, files, then functions and components). Each node should show its inputs and outputs, props and types, return type, a summary and its business rules as one-line sentences, never raw code. Agents must keep it in sync, and CI must notice when they do not.

R&D compared the field on 10 December 2026. [Graphify](https://github.com/Graphify-Labs/graphify) (v0.9.129, Python 3.11 to 3.14, tree-sitter) is a good generic tool, but its page is one flat view that loads its script from a CDN, it has no folder nodes, no parameter, return or props types and no summary field, and it rewrites `graph.json` wholesale, so agent-written prose cannot live in it. No other tool covered typed fields, agent-editable prose with staleness detection and real drill-down together. The Owner approved building our own in chat on 2026-12-10, in TypeScript and inside this repository; this record waits for formal acceptance.

**Decision.** Build `@sgx4u/codemap` at `packages/codemap` in this repository, in TypeScript only. Graphify stays a visual reference (dark canvas, coloured groups, search, a detail panel), not a dependency. No Python appears in the toolchain, in CI or in any output. If a better existing package turns up, a new decision supersedes this one.

**Options.**

- **A pure TypeScript package in the toolkit** — chosen. One language, the same release path as every other `@sgx4u` package, and the data format is ours.
- **Fork Graphify** — rejected. It is Python, its viewer would have to be replaced anyway, a fork carries a permanent merge burden, and its name and logo are trademarks of Graphify Labs.
- **Post-process Graphify's `graph.json`** — rejected as the main route. It keeps the extraction but still puts Python in CI, and we would maintain our own viewer either way.
- **Understand-Anything** — rejected. Its summaries are written by an LLM through a plugin, it has no types on nodes, no static page and no CI gate for stale prose.

**Consequences.**

- We own the extractor, the viewer and the checks. R&D's rough guess is 8 to 12 working days with agents (an estimate, not a measurement), which this module splits into 30 small tasks across its sub-modules.
- The toolkit gets its first package with a command line (`bin`), so [codemap/cli/T-001](cli/T-001-package-skeleton.md) settles how that fits the toolkit's conventions.
- An agent may still run Graphify on its own as a side tool; nothing in this repository depends on it.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — How should `packages/codemap/src` be laid out?** Answered by the Owner on 2026-12-10: yes; use the default layout. The Owner agreed to the default on toolkit PR #216. Raised during planning on 2026-12-10. The toolkit's convention is one folder per function (`src/<name>/<name>.ts`, `.type.ts`, `.test.ts`, `.md`) with every function exported from `src/index.ts`, but a command line package has many internal functions that are not public API. Default applied: area folders (`cli`, `config`, `extract`, `facts`, `notes`, `check`, `graph`, `viewer`, `docs`, `init`), and inside each one a folder per function in the toolkit's layout. Only functions exported from `src/index.ts` get a `.md` guide. No `internal/` folder. Affects [cli/T-001](./cli/T-001-package-skeleton.md) and every later task.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                            | Task                                                    | Depends on                                                  | Status  |
| --------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------- | ------- |
| [codemap/T-001](./T-001-dogfood-wiring.md)    | Dogfood: the toolkit maps and checks itself             | codemap/viewer/T-005, codemap/docs/T-005, codemap/cli/T-003 | ⬜ todo |
| [codemap/T-002](./T-002-dogfood-notes.md)     | Dogfood: notes for every exported declaration           | codemap/T-001                                               | ⬜ todo |
| [codemap/T-003](./T-003-publish-readiness.md) | Ready to publish: README, packaging and a clean install | codemap/T-002                                               | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: [`project/codemap/`](../../../project/codemap/README.md), which stays empty until [codemap/T-003](./T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](./T-001-dogfood-wiring.md) creates `docs/graph/`
