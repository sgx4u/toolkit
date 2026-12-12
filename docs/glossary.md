<div align="center">
<h1 align="center">📝 Glossary 📝</h1>

<h3 align="center">The words this project uses, and exactly what each one means.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/WORDS-0891b2?style=for-the-badge&labelColor=353535" alt="Words" />
    <img src="https://img.shields.io/badge/MEANINGS-db2777?style=for-the-badge&labelColor=353535" alt="Meanings" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** list every word that has a precise meaning in your project, alphabetically, in one or two sentences each. Use the words exactly as written here in code, docs, tasks and pull requests. When a task introduces a new word, it adds the word here in the same pull request.

<br />

<h2 id="codemap-words">🕸️ Codemap words</h2>

- **Codemap** — the `@sgx4u/codemap` package and its `codemap` command line. Also the map it makes.
- **Config** — the `codemap.config.json` file that says which packages, files and kinds the map covers. It lives in `docs/graph/` by default, and the paths in it are relative to its own folder (`root`, `out`), to the root (each package's `path`) or to each package folder (`tsconfig`, `include`, `exclude`).
- **Dependency** — a constructor parameter of a NestJS module, controller or provider: what the class gets injected, with the id of that class when it is on the map.
- **Docs check** — the `codemap docs-check` command that validates the docs folder.
- **Drift** — the committed facts differ from what the code now says: a facts file is missing, holds other bytes, or has no source file left. `check` reports it as an error; `update` fixes it.
- **DTO** — a class a NestJS route takes through `@Body()`, `@Query()` or `@Param()`, given the kind `nest-dto`. An interface used the same way is not one.
- **Confidence** — how sure the tool is of a call edge. Today every call edge is `static`: the type checker resolved it. A call it cannot resolve is never drawn; it is counted as an **Unresolved call** in the file's facts.
- **Edge** — a line between two nodes: an import, a re-export, a call or a containment.
- **Fact** — something the code says and the tool reads: a name, a kind, a type, a route, a hash. Facts are generated and never edited.
- **Facts hash** and **Body hash** — short fingerprints of a declaration's signature and of its body with comments and whitespace removed. A note is stale when either differs from the one it was written against. A file's **File hash** covers all of its tokens the same way.
- **Ghost node** — a stand-in at the border of a layer for a node that lives in another layer, so edges that leave the layer stay visible.
- **Group** — the colour a node is drawn in: the top-level folder in file layers, the file in symbol layers, or a named layer from the project note.
- **Layer** — one small web, opened by one node: the project, a package, a folder, a file, or a class or function. Layers nest.
- **Missing**, **Stale**, **Orphan** — the three ways a note can be wrong: absent or empty, written against old code, or pointing at something that no longer exists.
- **Needs attention** — a node whose note is missing or stale; drawn with a hatched border.
- **Node id** — the stable name of a node, such as `src/bookmarks/bookmarks.service.ts#BookmarksService.create`. See the [data contract](./brain/modules/codemap/README.md#data-contract).
- **Note** — what an agent writes about a node: summary, inputs, outputs and rules, as short plain sentences. Never code.
- **Rename hint** — a missing note and an orphan that `check` reports as one likely rename, because the orphan was reviewed against the same body (or, for a file, the same file hash) that the missing node has now.
- **Reviewed** — the hashes stamped on a note by `ack`, recording which version of the code it was written against.
- **Route** — an HTTP method and path served by a NestJS handler, or the path of a Next.js page or route handler.
- **Source file** — a TypeScript or TSX file that the map covers: it matches an `include` glob of its package and no `exclude` glob, is not a `.d.ts` file, and lies inside the repository root. Its node id is its repository-relative path with `/`.
- **Stub** — an empty note entry created by `update` for a node that needs a note.
- **Viewer** — the generated `index.html` that draws the graph.

<br />

<h2 id="verification-words">✅ Verification words</h2>

- **Baseline** — the file `scripts/verify-baseline.json`, created by [verification/T-002](./brain/modules/verification/T-002-static-rules-check.md): the rule findings that existed when the check was added, per package. `scripts/check-package-rules.mjs` fails on a finding that is not in it and on an entry that is already fixed, and a verify task empties its own package's entries.
- **Calibration run** — running `pnpm verify:package` once on each of the six already verified packages, to prove the harness agrees with the hand review. A failure opens a new task; it never reopens a verified one.
- **Checklist** — the numbered checks V-1 to V-14 in [verification](./brain/modules/verification/README.md#checklist), the same for every package.
- **Final gate** — the last step of verifying a package, after its pull request has merged: CI on the merge commit, a fresh-checkout re-run, the merged lines reread and a browser run.
- **Stop rule** — [verification D-003](./brain/modules/verification/README.md#d-003): a package is done when it is stable and good enough, after two or three review passes, not when nothing could change.
- **Verified** — a package whose `<pkg>/T-001` task is `done`. A verified package is not reviewed again from the start.
- **Verify task** — the task `<pkg>/T-001`, "Verify @sgx4u/<pkg>", in each package's module.

<br />

<h2 id="docs-words">🧭 Docs and workflow words</h2>

- **Owner** — the person who makes product decisions and merges pull requests. Agents never decide for the Owner.
- **Module** — one area of the product, as a folder under `brain/modules/` with a README and its task files. In a single-package repo, modules are the app's own areas; in a monorepo, each package is a top-level module. See [Which layout?](./GUIDE.md#which-layout).
- **Sub-module** — a module nested inside another module's folder, listed in the parent's README. It has the same shape as a module.
- **Module path** — a module's id: its folder names under `brain/modules/` joined with `/`, such as `bookmarks/tags`.
- **Task** — one small piece of work, sized for one session of a medium agent, as a `T-nnn-<slug>.md` file in its module's folder. Its id is `<module path>/T-nnn`. A module's task list is its plan.
- **Ready task** — a task with status `todo` whose `depends_on` tasks are all `done`.
- **Next task** — the Ready task with the lowest number in the first module, in the order the guide lists them, that has one, unless the Owner names a different one. See [the next-task rule](./brain/README.md#next-task-rule).
- **In flight** — a task that has a `task/<module>-T-nnn` branch or an open pull request. In progress means the branch exists with no pull request yet; in review means the pull request is open. See [`AGENTS.md`](../AGENTS.md).
- **Generated block** — the **Next up** list or a module's task table, written by `pnpm codemap` between `BEGIN GENERATED` and `END GENERATED` markers. Never edited by hand. See [Generated blocks](./GUIDE.md#generated-blocks).
- **Invariant** — a rule no change may break, listed in [`product.md`](./brain/product.md#invariants) with the decision or module that owns it.
- **Public-safe** — safe to publish: free of secrets and of anything sensitive. Every doc must be, because docs are committed in public repos too. See [Public-safe docs](./GUIDE.md#public-safe-docs).
- **Graph node** — one project, package, folder, file, function or component in the code graph (`docs/graph/`), named by a stable id such as `src/bookmarks/bookmarks.service.ts#BookmarksService.create`.
- **Full checks** — `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check`, the set CI runs, plus `pnpm codemap` from [codemap/T-001](./brain/modules/codemap/T-001-dogfood-wiring.md) on. A task's acceptance line "full checks pass" means all of them. See [`AGENTS.md`](../AGENTS.md#commands).
