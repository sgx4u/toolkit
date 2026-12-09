---
id: CM-P-001
title: The codemap package (@sgx4u/codemap)
type: plan
status: proposed
tasks:
    - CM-T-001
    - CM-T-002
    - CM-T-003
    - CM-T-004
    - CM-T-005
    - CM-T-006
    - CM-T-007
    - CM-T-008
    - CM-T-009
    - CM-T-010
    - CM-T-011
    - CM-T-012
    - CM-T-013
    - CM-T-014
    - CM-T-015
    - CM-T-016
    - CM-T-017
    - CM-T-018
    - CM-T-019
    - CM-T-020
    - CM-T-021
    - CM-T-022
    - CM-T-023
    - CM-T-024
    - CM-T-025
    - CM-T-026
    - CM-T-027
    - CM-T-028
    - CM-T-029
links:
    - packages/codemap/decisions/001-build-our-own-typescript-codemap.md
    - packages/codemap/decisions/002-facts-come-from-ts-morph.md
    - packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md
    - packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - packages/codemap/decisions/006-two-pnpm-scripts-chain-the-subcommands.md
    - decisions/006-one-map-per-repo-with-required-notes.md
    - brain/areas/codemap.md
superseded_by: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕸️ The Codemap Package 🕸️</h1>

<h3 align="center">A TypeScript tool that turns a repository into a drill-down graph, keeps it honest in CI, and checks the docs folder too.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--P--001-0d9488?style=for-the-badge&labelColor=353535" alt="CM-P-001" />
    <img src="https://img.shields.io/badge/TOOLING-db2777?style=for-the-badge&labelColor=353535" alt="Tooling" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

> [!NOTE]
> **For the Owner.** This plan is `proposed`. Say "agree CM-P-001" (and accept CM-D-001 to D-006) and an agent can start with [CM-T-001](../tasks/001-package-skeleton.md). Until then no task may start. The Owner answered all five [open questions](../../../brain/open-questions.md#answered) on 2026-12-10 by accepting each default.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Problem and goal](#problem)
- [Behaviour](#behaviour)
- [Architecture](#architecture)
- [Data contract](#data-contract)
- [Out of scope](#out-of-scope)
- [Done when](#success)
- [Tasks](#tasks)

<br />

<h2 id="problem">🎯 Problem and goal</h2>

An agent that opens a repository has to read files to find out what exists. A person who wants the big picture has to read the same files, or trust a diagram that was drawn once and has been wrong ever since. Both need a map that is cheap to open, that shows meaning (what a function does for the business, what it takes and gives back) and not only structure, and that cannot quietly go out of date.

**Goal.** Ship `@sgx4u/codemap`, a pure TypeScript package in this repository with one command line, `codemap`:

- it **reads the code** and writes facts (names, types, routes, hashes, edges);
- it **gives agents a note to write** for every node that needs one, and fails CI when a note is missing, stale or orphaned;
- it **draws the result** as one HTML file with a nested, drill-down graph;
- it **checks the docs folder** against the permanent docs standard.

Subhajit will have Claude Code build it one task at a time. The package then maps its own repository first (the dogfood tasks) and the other projects follow in later migration plans.

<br />

<h2 id="behaviour">🧩 Behaviour</h2>

Numbered so that tasks can cite them. Every statement is something a person could test.

1. **Config.** A repository describes what to map in one `codemap.config.json`. A wrong value stops every command with a message that names the bad key.
2. **Facts files.** `codemap update` reads the TypeScript and TSX sources and writes one JSON facts file per source file. The files are identical on every run and on every operating system: sorted keys, no timestamps, no absolute paths.
3. **Declaration facts.** For each declaration the facts give kind, line, whether it is exported, parameters or props with types, return type and generics, as short readable type text. Facts never contain source code.
4. **Hashes.** Each declaration has a signature hash and a body hash, and each file a file hash. A change to a comment, blank lines or indentation changes none of them.
5. **Edges.** Facts record imports between in-repo files and static calls between in-repo declarations, each call tagged with its confidence. Calls the tool cannot resolve are counted, never guessed.
6. **NestJS.** Modules, controllers, providers, routes and DTOs are recognised, with each route's HTTP method and full path and each class's injected dependencies.
7. **React and Next.js.** Components, hooks, pages, layouts and route handlers are recognised, with props and, for Next.js, the route derived from the folder path.
8. **Notes.** Agents write notes in YAML, one file per source file plus one per folder and one for the project. `update` creates a stub for every node that needs a note, never overwrites or deletes a note's text, and lists what is missing, stale and orphaned.
9. **Check.** `codemap check` exits `1` when facts differ from the code, or a note is missing, stale (signature changes are errors, body-only changes are warnings) or orphaned, and names each id and reason. It suggests a rename when a missing id and an orphan share a body hash.
10. **Prose.** A note is one sentence per field, at most 140 characters, with no code-looking text. `check` rejects anything else.
11. **Ack.** `codemap ack --all-edited` stamps the reviewed hashes only on notes that changed in the git diff, and never on an empty summary.
12. **Graph file.** `codemap build` writes `graph.json`: one small web per layer (project, packages, folders, files, then functions and components), with ghost nodes at the layer border, aggregated edges, needs-attention flags and stored positions. `check` fails when the committed `graph.json` is older than its inputs.
13. **The page.** `build` also writes one `index.html` that opens from disk, draws the first layer on a dark canvas, and makes no network request.
14. **Drill-down.** A level opens by double-click or a **Go inside** button; the breadcrumb and the browser's Back button go up; the address holds the current level.
15. **Details.** A selected node shows summary, inputs and outputs, props and parameters with types, return type, business rules as one-line sentences and who uses it, in the right sidebar. No raw code is ever shown.
16. **Left sidebar.** Breadcrumb, search over every node, a colour legend with filters, and a switch that shows only nodes that need attention.
17. **Dialogs.** All callers, the full props table and the reason a note is stale open in keyboard-friendly dialogs.
18. **Docs check, structure.** `codemap docs-check` validates the frontmatter, ids, statuses, references and header badges of plans, decisions, tasks and area notes.
19. **Docs check, mirrors.** It also checks that the task board, the plan and decision indexes and the manual's reading list say what the files say.
20. **Docs check, links and map.** It fails on a broken relative link or anchor, and generates the brain's map of edges between docs (`--write`), failing when the committed map is out of date.
21. **Init.** `codemap init` detects the packages of a repository and writes the config and the two scripts `codemap` and `codemap:ci` to add.
22. **Browser.** The page works in a real browser from `file://`, which an end-to-end test proves.
23. **Dogfood.** This repository maps `packages/codemap` and checks its own `docs/` folder in CI, with notes for every exported declaration.
24. **Packaging.** The package can be packed, installed in an empty project and used by following only its README.
25. **Exit codes.** Every command exits `0` on success, `1` when it found problems in the project, and `2` when it was called wrongly or its config is bad.
26. **Two scripts.** Agents and CI use only `pnpm codemap` (local, writes) and `pnpm codemap:ci` (CI, read-only). Each is a chain of the focused subcommands, visible in `package.json` ([CM-D-006](../decisions/006-two-pnpm-scripts-chain-the-subcommands.md)).

<br />

<h2 id="architecture">🏛️ Architecture</h2>

```text
source files ──ts-morph──► facts/*.json  (generated, one per source file) ───┐
                                                                             ├─► check ─► CI
notes/*.yml  (written by agents, one per source file, folder, project) ──────┤
                                                                             └─► build ─► view/graph.json + view/index.html
docs/**/*.md ──► docs-check ─► CI           (and `--write` regenerates brain/map.md)
```

**Commands.** One binary, `codemap`, keeps focused subcommands: `update`, `ack`, `check`, `build`, `docs-check` and `init`. A repository gives agents only two pnpm scripts, and each script chains those subcommands, so reading `package.json` shows what it runs ([CM-D-006](../decisions/006-two-pnpm-scripts-chain-the-subcommands.md)):

```json
"codemap": "codemap update && codemap ack --all-edited && codemap build && codemap check && codemap docs-check",
"codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"
```

| Script            | Runs, in order                                                   | Writes                                              | Use                                                                                |
| ----------------- | ---------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm codemap`    | `update` → `ack --all-edited` → `build` → `check` → `docs-check` | `facts/`, stubs and `reviewed` in `notes/`, `view/` | Local. Ends with the notes still to write or fix                                   |
| `pnpm codemap:ci` | `check --strict` → `docs-check` → `build --check`                | nothing                                             | CI. Fails on drift, missing, stale or orphan notes, a stale view or a docs failure |

- **Agent loop:** run `pnpm codemap`, write or fix the notes it lists, and run it again until it is green. With `&&`, the chain stops at the first step that fails and exits with that step's code.
- **`ack` runs before `check`,** so a note the agent just edited is stamped in the same run and is not reported as stale.
- **The brain map:** neither script regenerates `brain/map.md`. When `docs-check` reports the generated blocks out of date, run the advanced `pnpm exec codemap docs-check --write`, which writes only those blocks, then run `pnpm codemap` again.
- **`build` never blocks the local chain for notes.** `build` writes the view even when notes are missing or stale, so the chain reaches `check` and ends with the list of notes to write or fix. `build` still stops on a bad config ([CM-T-015](../tasks/015-build-graph-json.md)).
- **`build --check`** is the read-only form of `build`: it computes the view in memory and fails when the committed `view/` differs, without writing.
- **Order in CI:** `check` runs before `build --check`, so when facts are out of date the report names the drift first.
- **Advanced use:** the subcommands stay available through `pnpm exec codemap <subcommand>` for debugging, including `codemap ack <id>…` to stamp one specific note. They are not pnpm scripts and do not appear in the agent-facing tables. `codemap init` is run once per repository.
- **Windows:** `&&` works in cmd, PowerShell 7 and bash. If a supported Windows shell cannot chain with `&&`, the wiring task ([CM-T-027](../tasks/027-dogfood-wiring.md)) uses a small Node wrapper that runs the same steps in the same order and stops at the first failure.

**Where the code goes.** `packages/codemap` is a regular, published `@sgx4u` library with runtime `node`, built by tsdown (ESM and CommonJS, plus one browser bundle for the viewer), tested by Vitest and checked by the toolkit's usual `publint`, `attw` and pack review. Its source follows the toolkit's conventions (see [AGENTS.md](../../../../AGENTS.md#project-rules) and [Q-001](../../../brain/open-questions.md#answered)), grouped by area:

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
├── docs/       docs-check
├── init/       init
└── index.ts    the public programmatic API
```

**Who decides what.** The tool owns everything structural. Agents own only meaning: `summary`, `inputs`, `outputs` and `rules`. The tool never calls a language model and never writes prose itself ([CM-D-003](../decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md)). Facts and the view are generated and never edited by hand.

<br />

<h2 id="data-contract">📐 Data contract</h2>

The formats below are the contract every task builds to. They are the same as the example in the docs standard (`docs/graph/` of the [templates repository](https://github.com/sgx4u/templates/tree/develop/docs/graph)); where this plan is more precise, this plan wins until the template is updated.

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
- **Edges:** `imports` (with `typeOnly`), `reexports` and `calls` (with `confidence: static`).
- **Hashes:** the first 12 hex characters of SHA-256. `factsHash` covers the signature (parameters, props, return type, generics, decorators, dependencies). `bodyHash` covers the declaration's tokens without comments and whitespace; only the hash is kept. `fileHash` covers the whole file's tokens, after line endings are normalised.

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

<h2 id="out-of-scope">🚧 Out of scope</h2>

- Python, Graphify as a dependency, or any language other than TypeScript and TSX (no `.vue`, no `.svelte`, no Next.js Pages Router).
- Any call to a language model, or any tool that writes notes for agents.
- A server, a watch mode or an incremental `--changed` mode. Large repositories are measured first; a cache is a new plan if the numbers ask for it.
- Editing notes from the page. The viewer is read-only.
- Call edges through dependency-injection tokens, interfaces or dynamic dispatch. They are counted as unresolved.
- Publishing a GitHub Pages site, and migrating other repositories (notedale-backend, the toolkit's other packages). Each migration is its own plan, using `codemap init`.
- Updating the docs template in the templates repository. Once this ships, that is a separate pull request there.

<br />

<h2 id="success">🏁 Done when</h2>

- Every behaviour above has a test that passes in CI, and the full checks pass on every task's pull request.
- The toolkit runs `pnpm codemap:ci` on its own `packages/codemap` and `docs/` in CI, with a note for every exported declaration.
- The Owner opens `docs/graph/view/index.html` from disk and can go from the project to a function, then read its summary, inputs, outputs and rules.
- The package is ready for the Owner's first publish: the packed tarball installs in an empty project and works by following the README.

<br />

<h2 id="tasks">✅ Tasks</h2>

| Task                                                 | Slice                                                      | Behaviour |
| ---------------------------------------------------- | ---------------------------------------------------------- | --------- |
| [CM-T-001](../tasks/001-package-skeleton.md)         | Package skeleton and the codemap command                   | 25        |
| [CM-T-002](../tasks/002-config-file.md)              | Config file: load, validate and publish the schema         | 1         |
| [CM-T-003](../tasks/003-fixture-and-discovery.md)    | Shelf fixture project and source discovery                 | 2         |
| [CM-T-004](../tasks/004-declaration-facts.md)        | Facts for functions, classes, types and constants          | 3         |
| [CM-T-005](../tasks/005-facts-files-and-update.md)   | Hashes and the facts files: `codemap update`               | 2, 4, 25  |
| [CM-T-006](../tasks/006-edges.md)                    | Import and call edges                                      | 5         |
| [CM-T-007](../tasks/007-nestjs-facts.md)             | NestJS facts                                               | 6         |
| [CM-T-008](../tasks/008-react-and-next-facts.md)     | React and Next.js facts                                    | 7         |
| [CM-T-009](../tasks/009-notes-and-stubs.md)          | Notes files and stubs in `update`                          | 8         |
| [CM-T-010](../tasks/010-check-command.md)            | `check`: drift, missing, stale and orphan                  | 9, 25     |
| [CM-T-011](../tasks/011-prose-rules.md)              | Prose rules for notes                                      | 10        |
| [CM-T-012](../tasks/012-ack-command.md)              | `ack`: stamp reviewed notes                                | 11        |
| [CM-T-013](../tasks/013-graph-model.md)              | Graph model: layers, groups and ghost nodes                | 12        |
| [CM-T-014](../tasks/014-layout-positions.md)         | Layout positions that stay put                             | 12        |
| [CM-T-015](../tasks/015-build-graph-json.md)         | `build`: graph.json and a view that notices when it is old | 12        |
| [CM-T-016](../tasks/016-viewer-page-shell.md)        | The page shell: one file that opens from disk              | 13        |
| [CM-T-017](../tasks/017-drill-down.md)               | Drill-down: go inside, breadcrumb and back                 | 14        |
| [CM-T-018](../tasks/018-node-details.md)             | Node cards and the right sidebar                           | 15        |
| [CM-T-019](../tasks/019-left-sidebar.md)             | Left sidebar: search, legend and "needs attention"         | 16        |
| [CM-T-020](../tasks/020-dialogs.md)                  | Dialogs: callers, props and why a note is stale            | 17        |
| [CM-T-021](../tasks/021-docs-check-frontmatter.md)   | `docs-check`: files, frontmatter and ids                   | 18, 25    |
| [CM-T-022](../tasks/022-docs-check-references.md)    | `docs-check`: references and header badges                 | 18        |
| [CM-T-023](../tasks/023-docs-check-board.md)         | `docs-check`: the task board, indexes and manual chapters  | 19        |
| [CM-T-024](../tasks/024-docs-check-links-and-map.md) | `docs-check`: links and the brain map                      | 20        |
| [CM-T-025](../tasks/025-init-command.md)             | `init`: set a project up in one command                    | 21        |
| [CM-T-026](../tasks/026-viewer-browser-test.md)      | A real browser opens the view                              | 22        |
| [CM-T-027](../tasks/027-dogfood-wiring.md)           | Dogfood: the toolkit maps and checks itself                | 23        |
| [CM-T-028](../tasks/028-dogfood-notes.md)            | Dogfood: notes for every exported declaration              | 23        |
| [CM-T-029](../tasks/029-publish-readiness.md)        | Ready to publish: README, packaging and a clean install    | 24        |
