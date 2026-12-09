<div align="center">
<h1 align="center">📝 Glossary 📝</h1>

<h3 align="center">The words this project uses, and exactly what each one means.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/WORDS-0891b2?style=for-the-badge&labelColor=353535" alt="Words" />
    <img src="https://img.shields.io/badge/MEANINGS-db2777?style=for-the-badge&labelColor=353535" alt="Meanings" />
</p>
</div>

<br />

<h2 id="codemap-words">🕸️ Codemap words</h2>

- **Codemap** — the `@sgx4u/codemap` package and its `codemap` command line. Also the map it makes.
- **Config** — the `codemap.config.json` file that says which packages, files and kinds the map covers.
- **Docs check** — the `codemap docs-check` command that validates the docs folder.
- **Drift** — the committed facts differ from what the code now says.
- **Edge** — a line between two nodes: an import, a re-export, a call or a containment.
- **Fact** — something the code says and the tool reads: a name, a kind, a type, a route, a hash. Facts are generated and never edited.
- **Facts hash** and **Body hash** — short fingerprints of a declaration's signature and of its body with comments and whitespace removed. A note is stale when either differs from the one it was written against.
- **Ghost node** — a stand-in at the border of a layer for a node that lives in another layer, so edges that leave the layer stay visible.
- **Group** — the colour a node is drawn in: the top-level folder in file layers, the file in symbol layers, or a named layer from the project note.
- **Layer** — one small web, opened by one node: the project, a package, a folder, a file, or a class or function. Layers nest.
- **Missing**, **Stale**, **Orphan** — the three ways a note can be wrong: absent or empty, written against old code, or pointing at something that no longer exists.
- **Needs attention** — a node whose note is missing or stale; drawn with a hatched border.
- **Node id** — the stable name of a node, such as `src/bookmarks/bookmarks.service.ts#BookmarksService.create`. See the [plan's data contract](packages/codemap/plans/001-codemap-package.md#data-contract).
- **Note** — what an agent writes about a node: summary, inputs, outputs and rules, as short plain sentences. Never code.
- **Reviewed** — the hashes stamped on a note by `ack`, recording which version of the code it was written against.
- **Route** — an HTTP method and path served by a NestJS handler, or the path of a Next.js page or route handler.
- **Source file** — a TypeScript or TSX file that the config includes.
- **Stub** — an empty note entry created by `update` for a node that needs a note.
- **Viewer** — the generated `index.html` that draws the graph.

<br />

<h2 id="docs-words">🧭 Docs and workflow words</h2>

- **Full checks** — `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check`, the set CI runs. A task's acceptance line "full checks pass" means all five. See [`AGENTS.md`](../AGENTS.md#commands).
- **In flight** — a task that has a `task/CM-T-xxx` branch or an open pull request. In progress means the branch exists with no pull request yet; in review means the pull request is open.
- **Next task** — the Ready task with the lowest number, unless the Owner names a different one.
- **Owner** — Subhajit, who makes product decisions, agrees plans, accepts decisions and merges pull requests. Agents never decide for the Owner.
- **Ready task** — a task with status `todo`, whose `depends_on` tasks are all `done` and whose plan is `agreed`.
