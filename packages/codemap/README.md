<div align="center">
<h1 align="center">⚙️ @sgx4u/codemap ⚙️</h1>

<h3 align="center">Turns a TypeScript repository into a drill-down code map, checks its agent-written notes and its docs in CI, and draws it as one HTML file.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/codemap/v1/packages/codemap/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/codemap` reads a repository's TypeScript sources into facts, asks agents to write a short note for every node that needs one, fails CI when a note is missing, stale or orphaned, draws the result as one HTML file that opens from disk, prints what is inside a folder or a file, answers what a node uses and what a change can break, and checks the `docs/` folder against the docs standard. The tool itself never calls a language model and never writes prose.

![The map page: a file's functions and the files around it in the middle, and the summary, inputs, return type and rules of the selected function on the right](https://raw.githubusercontent.com/sgx4u/toolkit/release/codemap/v1/packages/codemap/assets/viewer.png)

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add -D @sgx4u/codemap              # pnpm
npm install --save-dev @sgx4u/codemap   # npm
yarn add --dev @sgx4u/codemap           # yarn
```

In a pnpm workspace, install it in the root with `pnpm add -D -w @sgx4u/codemap`. Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="getting-started">🚀 Getting started</h2>

Run these in the root of your repository:

```sh
pnpm exec codemap init --write-scripts   # writes docs/graph/codemap.config.json and two scripts
pnpm exec codemap update                 # writes the facts, and an empty note per node that needs one
pnpm exec codemap build                  # writes docs/graph/view/graph.json and index.html
```

Then open `docs/graph/view/index.html` in a browser, straight from disk. The map is complete at once; what it lacks is the meaning. Every node with a hatched frame waits for a [note](#notes).

`init` finds your packages in `pnpm-workspace.yaml`, else in the `workspaces` of `package.json`, else it takes the root as the only package. A package needs a `package.json` and a `tsconfig.json`; `init` names the ones it skips:

```sh
# codemap init: docs/graph/codemap.config.json written, 2 packages.
#     pkg:api (packages/api)
#     pkg:web (packages/web)
#     skipped packages/styles: no tsconfig.json
# Scripts codemap and codemap:ci written to package.json.
```

Read the [config](#config) it wrote and change what does not fit.

<br />

<h3 id="scripts">🔁 The two scripts</h3>

Day to day you need two scripts, not the single commands. `init --write-scripts` puts them in your `package.json`; without that option `init` prints them for you to paste:

| Script            | For                 | Steps, in order                                                       |
| ----------------- | ------------------- | --------------------------------------------------------------------- |
| `pnpm codemap`    | You and your agents | `update`, `ack --all-edited`, `tasks`, `build`, `check`, `docs-check` |
| `pnpm codemap:ci` | CI, writes nothing  | `check --strict`, `docs-check`, `build --check`                       |

Those are the scripts for a docs folder that has a `brain/` folder, which `tasks` and `docs-check` work on. `init` looks for `docs/brain/` (or `<folder>/brain/` with `--docs`). Without it, it writes the shorter chains `update`, `ack --all-edited`, `build`, `check` and `check --strict`, `build --check`, and says so in its output. If you add `brain/` later, run `init --write-scripts --force`: it replaces the two scripts and keeps your config.

- **`pnpm codemap`** updates the facts, the map and the generated blocks in the docs, and ends with the notes that are still missing or stale.
- **`pnpm codemap:ci`** fails when anything is out of date.

Each script stops at the first step that fails. They need a git repository, because `ack --all-edited` finds the notes you edited by comparing them with git.

<br />

<h3 id="ci">🚦 In CI</h3>

Run `codemap:ci` on every pull request. It reads the code, the notes and the docs, writes nothing, and fails when someone changed the code and forgot the map:

```yaml
name: codemap
on: pull_request
permissions:
    contents: read
jobs:
    codemap:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v7
            - uses: pnpm/action-setup@v6
            - uses: actions/setup-node@v7
              with:
                  node-version: 24
                  cache: pnpm
            - run: pnpm install --frozen-lockfile
            - run: pnpm codemap:ci
```

Commit all of `docs/graph/`, the page included: CI compares it byte for byte with what the code gives. Keep your formatter away from `docs/graph/facts` and `docs/graph/view`, because they are generated.

<br />

<h3 id="agents">🤖 The agent loop</h3>

The notes stay true because whoever changes the code fixes them in the same pull request. Paste this into the instructions your coding agent reads:

```md
## Code map

`docs/graph/` holds a map of this code. Read the notes of a file in
`docs/graph/notes/` before you open the file.
`pnpm exec codemap outline <folder>` lists what is inside a folder.

After every code change:

1. Run `pnpm codemap`. It ends with the notes that are missing or stale.
2. Write or fix those notes, and only those. Each field is one sentence of
   at most 140 characters in plain words, without code. Say what the code
   means and which rules it keeps, not how it is written.
3. If a stale note is still true, run `pnpm exec codemap ack "<id>"`.
4. Run `pnpm codemap` again until it passes, then commit all of
   `docs/graph/` with the code.

Never edit `docs/graph/facts/` or `docs/graph/view/`, and never write a note
for code you have not read.
```

<br />

<h2 id="notes">📝 Notes</h2>

Agents, or people, write the notes; the tool never does. `update` adds the empty entries, so you only fill them in. A source file `src/price.ts` has its notes in `docs/graph/notes/src/price.ts.yml`:

```yaml
schema: 1
file:
    summary: Works out what a customer pays.
    reviewed:
        file: 3f9a0c21d7b4
        text: 9e27b4c1a05f
nodes:
    "src/price.ts#withTax":
        summary: Adds the sales tax to a net price.
        inputs:
            price: The net price, in the currency of the order.
        outputs: The price the customer pays.
        rules:
            - A price of zero stays zero.
        reviewed:
            body: 5a0e7c3d19f2
            facts: 4c8b2f61a0d9
            text: d1f4a8e90b36
```

| Field      | Meaning                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| `summary`  | What it is for. The only field that has to be filled.                                                   |
| `inputs`   | One line for each parameter or prop that needs an explanation, by name.                                 |
| `outputs`  | What comes back.                                                                                        |
| `rules`    | The business rules it keeps, one sentence each.                                                         |
| `reviewed` | The hashes of the code and of the note's words when it was reviewed. [`codemap ack`](#ack) writes them. |

The `file` entry has only `summary`, `rules` and `reviewed`. A folder has `notes/_folders/<folder>.yml` with a `summary` and `rules`. The project has `notes/_project.yml`, which can also describe `packages` and name the colour groups of the map:

```yaml
schema: 1
summary: A small shop.
rules: []
packages:
    - id: pkg:shop
      summary: Prices, the cart and the checkout.
layers:
    - id: money
      name: Money
      nodes: ["dir:src/prices", "src/cart.ts"]
```

The writing rules, which `codemap check` enforces, are [under that command](#prose).

<br />

<h2 id="usage">💡 Usage</h2>

The package ships a `codemap` command:

```sh
pnpm exec codemap --help      # usage and the registered commands
pnpm exec codemap --version   # the package version
pnpm exec codemap --config path/to/codemap.config.json <command>
```

| Command                             | What it does                                 | Options                                         |
| ----------------------------------- | -------------------------------------------- | ----------------------------------------------- |
| [`codemap init`](#init)             | Writes the config and prints the two scripts | `--write-scripts`, `--docs <folder>`, `--force` |
| [`codemap update`](#update)         | Writes the facts and the empty notes         |                                                 |
| [`codemap ack`](#ack)               | Marks notes as reviewed                      | `--all-edited`, or `<id> …`                     |
| [`codemap build`](#build)           | Writes the map and its page                  | `--check`                                       |
| [`codemap check`](#check)           | Checks the facts, the notes and the map      | `--strict`, `--format markdown`                 |
| [`codemap outline`](#outline)       | Prints what is inside folders and files      | `<folder or file> …`, `--depth <n>`, `--json`   |
| [`codemap show`](#show)             | Prints one file or declaration               | `--json`                                        |
| [`codemap impact`](#impact)         | Lists what depends on files or declarations  | `--json`                                        |
| [`codemap tasks`](#tasks)           | Writes the task lists in the docs            | `--docs <folder>`                               |
| [`codemap docs-check`](#docs-check) | Checks the docs folder                       | `--docs <folder>`                               |

`--help` or `-h` after a command name prints the same usage and runs nothing.

Every command exits `0` on success, `1` when it found problems in the project, and `2` when it was called wrongly, its config is bad, or a file could not be read or written; an unexpected error prints `codemap: <message>` and exits `2`, never a stack. Commands read [the config](#config) from `docs/graph/codemap.config.json`, or from the file `--config` names.

The same command line is available as a function, for tests and for tools that embed it:

```ts
import { runCli } from "@sgx4u/codemap";

process.exitCode = await runCli({
    argv: process.argv.slice(2),
    stdout: process.stdout,
    stderr: process.stderr,
    cwd: process.cwd(),
    env: process.env, // optional; only `check --format markdown` reads it
});
```

<br />

<h3 id="init">🌱 codemap init</h3>

```sh
pnpm exec codemap init --write-scripts
```

Finds the packages, writes `codemap.config.json`, and prints [the two scripts](#scripts). The config includes the `.ts` and `.tsx` files of each package's `src/` and `app/` folders, and of a `lib/` or `components/` folder at a package's root when one of them holds TypeScript.

- **`--write-scripts`** also puts the scripts in the root `package.json`. A config that exists already is kept as it is, so you can add the scripts later. Every other key and script keeps its place. `init` reads and checks `package.json` before it writes anything, so a missing file, invalid JSON, or a `scripts` that is not an object exits `2` and changes nothing. A `codemap` or `codemap:ci` script with other text is not replaced: `init` names it, exits `2` and changes nothing, unless you give `--force`.
- **`--docs <folder>`** is for docs in another folder than `docs`. It cannot be combined with the global `--config`; `init` exits `2` if both are given.
- **`--force`** replaces an existing config. With `--write-scripts` it replaces an existing script of the same name instead, and the config is kept. Without it, `init` replaces neither.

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

Each declaration's id is `<path>#<Name>`, and a class member's is `<path>#<Class>.<member>`. An id is unique in its file: a name declared as both a type and a value (an `interface` and a `class` or `const`) is one node, the value's, and two `interface` declarations of one name are one node. A static member whose name an instance member of the same class also has gets `<path>#<Class>.static.<member>`; no other member has a `static` segment. A default export's id ends in `#default`. `export let`, `export var`, members of a `namespace`, a property added to a function as in `Card.Header = …`, a class property that holds a function, as in `handle = () => {}`, destructured constants, other than the HTTP methods of a `route` file, and an object or other plain value exported as the default, as in `export default { … }`, get no node. A file under any `node_modules` folder is never listed, and a package folder whose name has glob characters, such as `pkg (old)`, is listed as normal. The type the checker infers for a `const` has every literal type widened, inside unions, objects and type arguments too, so `new Set(["a"] as const)` is a `Set<string>`; a type you write on it is kept. No comment ever reaches a fact or a hash. Type text comes from the type checker, with the members of unions, intersections and object types sorted, so an unrelated file cannot change it.

It also lists the file's edges: each import and re-export of another mapped file (`typeOnly` when only types cross), and each call to a mapped declaration, resolved by the type checker. A call of a `const` by its name goes to that `const`, however it is typed or wrapped, and a callable `const` that renames or wraps a function, as `const fast = memo(raw)` does, calls that function. An `import("./file.js")` whose path is written as one string is an import too, marked `dynamic` when the file has no static import of it that stays at run time, so `lazy(() => import("./card.js"))` is listed. A component used as a JSX tag, such as `<Card />`, is a call of that component, and so are a tagged template and a decorator written without parentheses. Reading or writing a property that is a getter or setter calls it, and a class without a constructor calls its base class's. A call it cannot resolve, such as one on an `any` value or through an interface, is counted in `unresolvedCalls` rather than guessed. Calls into packages are left out.

<a id="values"></a>A function passed as a value is not a call: `items.map(format)`, `onClick={save}` and `{ run: format }` add no edge, so `show`, `impact` and the map do not list the code that passes it on. The import between the two files is still listed. A function run through `.call`, `.apply` or `.bind`, as in `helper.call(scope)`, is not listed either.

NestJS code is recognised by decorators imported from `@nestjs/common`. Modules, controllers, providers, routes and DTOs get their own kinds (`nest-module`, `nest-controller`, `nest-provider`, `nest-route`, `nest-dto`). A route lists its HTTP method and full path, such as `GET /bookmarks/:id`. On the map each method and path is one route, `route:GET /bookmarks/:id`; with more than one package in the config there is one per package, `route:api GET /bookmarks/:id`. A Nest class lists the classes its constructor injects, and a module lists its imports, controllers, providers and exports by id, also when a list is a `const` that the module names. Anything that cannot be read, such as a provider written as an object, is kept as text and flagged, never guessed. A path or prefix that is no string the tool can read, such as `@Get(ROUTES.byId)` without `as const`, is written as its text in `<…>`, as in `GET /users/<ROUTES.byId>`; two such routes with the same method and text are one route. A module list that only a spread holds, as in `@Module({ ...shared })`, is not listed.

React and Next.js code gets its own kinds too. A PascalCase function in a `.tsx` file that returns JSX (written in the `return`, or held in a variable that it returns), including one wrapped in `memo` or `forwardRef`, written inside the call or named there as in `memo(CardImpl)`, is a `react-component` that lists its props, only those the repository's own sources declare: a prop that comes from a package or TypeScript's lib, such as `ComponentProps<"button">`, is left out. When the props are a union of types, a prop only some of them have is listed as optional. A component of the file that its default export wraps, as in `export default memo(Card)`, counts as exported; a plain function passed to such a call, as in `export default createStore(reducer)`, does not, because the call may only use it. A function named `use` plus a capital letter is a `hook`. Under a package's `app/` or `src/app/` folder, the default export of a `page` or `layout` file, wrapped or not as in `export default withAuth(Page)`, or taken from another file as in `export { default } from "./home"`, is a `next-page` or `next-layout` with its route, such as `/bookmarks/[id]` (route groups like `(marketing)` and slots like `@modal` leave no segment). An intercepting page keeps its marker, so `app/feed/(..)photos/[id]/page.tsx` has the route `/feed/(..)photos/[id]`, although the browser shows `/photos/[id]`: that is the route of the page it intercepts. Each HTTP method a `route` file exports is a `next-route-handler` with its method and path, also as `export { handler as GET, handler as POST }`, `export const { GET, POST } = …` and `export const GET = withAuth(…)`; a method re-exported from another module, as in `export { GET } from "./handlers"`, is not listed as a route. Other wrappers, such as `styled(Card)`, and `memo` of a component that comes from a package, cannot be known to give a component, so such a `const` stays a `const`. A file that begins with `"use client"` or `"use server"` is marked `client` or `server`.

**Between packages.** An import of one configured package from another, by the `name` in its `package.json`, is read from the source: its main entry and its subpath `exports`. So the facts are the same whether or not the packages are built. A built target such as `dist/index.js` is mapped back through the `outDir` and `rootDir` of that package's tsconfig, or by the usual names (`src/index.ts`); a tsconfig's own `paths` win. When such an import reaches no file on the map, every command that reads the code prints a `warning:` that names it.

**Path aliases.** Imports follow the `paths` of each package's tsconfig. A tsconfig without `paths` takes those of the tsconfigs it lists under `references`, as a Vite setup does. A tsconfig that `extends` a file that is not there, such as one from a package that is not installed, stops the command with exit `2`. Imports that match an alias but resolve to no file are counted in one `warning:` that names the first few.

A file whose bytes would not change is left alone, so a second run writes nothing. A facts file whose source file is gone is removed; facts are generated, so this is safe.

Then it brings the notes in `out.notes` up to date. Notes are YAML that agents write, never the tool: `src/a.ts` has `notes/src/a.ts.yml`, with a `file:` note and a `nodes:` map keyed by node id, a folder has `notes/_folders/<folder>.yml`, and the project has `notes/_project.yml`. `update` adds an empty stub for every node whose kind `require.summary` lists (`exported` covers every exported declaration, and `internal-function` every declaration of kind `function` that is not exported; a hook, a React component or a method is a kind of its own, which `internal-function` leaves out), for every folder of the map when it lists `folder` (a package's own folder and those above it have none), and for the project. A private method of an exported class counts as exported, so it needs a note too. A stub goes in at its place in id order. No line an agent wrote is changed, moved or removed: where the file system ignores case and a source file was renamed only in case, `update` stops and names the notes file to rename. Notes are indented by 4 spaces, and the result is already as Prettier writes it with `tabWidth: 4`; with another width, list the notes folder in `.prettierignore`. A second run writes nothing. A notes file with CRLF line endings gets its stubs with CRLF. A notes file may not be empty or use a YAML anchor, alias or merge key (`&a`, `*a`, `<<`): the command exits 2 and names the file. So does a file that would stop being YAML, or would read differently, with its stubs added, such as one that ends with `...` or whose top-level keys are indented: `update` leaves it as it was. `ack` does the same for a file it cannot stamp without changing something else, such as a key of your own under `reviewed`. A plain `~` or `null` as a value reads as empty, a quoted `"null"` as text. It then prints three lists, each id with its reason:

- **missing**: a note the config requires is absent (`no note`) or its summary is empty (`empty summary`).
- **stale**: a hash under the note's `reviewed` differs from the facts (`facts changed`, `body changed`, or `file changed` for a file note). A note without `reviewed` is never stale.
- **orphan**: the note's source file is gone (`source file deleted`), or its declaration or folder is (`node removed`). `update` keeps the note; deleting it is up to the agent.

The lists do not change the exit code. The command takes no arguments besides `--config` and exits `2` when the config, a package's tsconfig or a notes file is bad, or when `include` matches no source file in any package. With a bad config or tsconfig, or no source file, it writes and removes nothing. A bad notes file is found after the facts are up to date: it is left as it was, while the facts and any stubs already added to other notes files stay.

<br />

<h3 id="ack">✅ codemap ack</h3>

```sh
pnpm exec codemap ack --all-edited
# codemap ack: 2 acknowledged, 2 not stamped.
#     src/price.ts (acknowledged)
#     src/price.ts#withTax (acknowledged)
#     src/cart.ts#total (empty summary, not stamped)
#     src/cart.ts#count (code changed, note did not, not stamped)
pnpm exec codemap ack "src/search.ts#rankBy"
# codemap ack: 1 acknowledged, 0 not stamped.
#     src/search.ts#rankBy (acknowledged without edit)
```

Marks notes as reviewed against the current code, by setting the hashes under their `reviewed` key. From then on `update` and `check` call such a note stale when its code changes. Only `reviewed` is written; the rest of the file keeps every byte. A `reviewed` that lacks one of the hashes is written anew, without any comment inside it.

- **`--all-edited`** stamps the notes whose `summary`, `inputs`, `outputs` or `rules` differ from git `HEAD`, and the new ones. Staged, unstaged and untracked changes all count. A stale note nobody edited stays stale. So does a note whose code changed after its review while its words did not, even when `git` still shows it as edited: `ack` names it as not stamped. A note whose `reviewed` has no `text` hash cannot be told apart this way, and is stamped.
- **`<id> …`** stamps the named notes, each written as for [`show`](#show). Use it after reading a note that is still true although its code changed. A note that was not edited is printed as `acknowledged without edit`, so a reviewer can see it.

A note with an empty summary is never stamped. Folder and project notes have no hashes, so there is nothing to stamp. The command exits `1` when a named note has an empty summary, and `2` for an unknown id, for `--all-edited` outside a git repository, or for a bad argument; on exit `2` nothing is written.

<br />

<h3 id="build">🗺️ codemap build</h3>

```sh
pnpm exec codemap build
# codemap build: graph.json written, index.html written, 42 layers.
```

Joins the facts and the notes into the map and writes two files to `out.view`:

- **`graph.json`** holds every layer with its nodes, edges and positions.
- **`index.html`** draws the map. Open it from disk; it is one file with the styles, the script and the data inside, and its content security policy stops the browser from making any network request. A node whose note is missing or stale has a hatched frame, and a dashed node belongs to another layer.

On the page, double-click a node, or select it and choose **Go inside**, to open what it holds: from the project to a folder, a file and a function. A `const` that is called, or that wraps a function, opens too, to show those lines. The breadcrumb and the browser's Back button go up again. The address holds the open layer, such as `index.html#dir:src/bookmarks`, so you can share a link to a place.

Selecting a node shows its summary, inputs, return type, rules and the nodes around it on the right. The left side finds and filters:

- **Search** looks in every node's name, path, summary and rules, in all layers. Every word has to match. Enter opens the best match.
- **Needs attention** leaves only the nodes whose note is missing or stale, and the nodes beside them.
- **Groups** lists the colours of the open layer. Clear a checkbox to hide that group.

Longer answers open in a dialog: everything that uses a node with its summary, the full table of props or inputs, and why a note is stale with the commands to run next.

`build` extracts the facts in memory, so it needs no `update` first, and it never edits a facts or notes file. A missing or stale note does not stop it; the map then shows that note as missing or stale, and `codemap check` reports it. A bad config does stop it, with exit `2`.

A `+N more` layer is drawn like any other: a node outside it that shares a line with one of its nodes appears there as a dashed ghost, so what a folded node uses and what uses it is complete. Ghosts do not count towards `maxNodesPerLayer`. A `+N more` node is marked when a node folded into it needs attention, and counts once in the numbers of its layer. A limit below `3` is rejected, because a layer with its opener needs room for one node, the opener and the `+N more` node.

When the committed `graph.json` has the same inputs and differs from the new map only in positions, which another machine may round differently, `build` writes nothing and says the view is up to date.

Neither file holds source code, a timestamp or an absolute path, so the same code and notes give the same bytes. `graph.json` stores a hash of the config, the facts and the notes, which is how `check` notices an old view.

`codemap build --check` is for CI. It writes nothing and exits `1` when the committed view is not the one `build` would write. Only where the nodes are placed is left out of the comparison, because another machine may round a position differently.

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
- **rename** (error): a missing note and an orphan whose `reviewed` hash matches the missing node's current hash, reported as one likely rename instead of two findings. After a file is moved, its declarations are matched the same way. Move the note to the new id. An empty body, and a hash that more than one node of the project has, give no hint; a type has no body, so a renamed type is one missing and one orphan.
- **prose** (error): a note field breaks a writing rule below. The finding names the field, such as `src/cart.ts#total rules[1] (contains "=>")`.
- **view** (error): `graph.json` is missing or was built from another config, other facts or other notes. Run `codemap build`.
- **cycle** (warning): files that import each other, one finding for each group, such as `import cycle: src/a.ts -> src/b.ts -> src/a.ts`. Type-only imports, `import()` and a `require()` inside a function do not count, because none runs when a file is loaded. An import or re-export is type-only when the whole statement says so, as `import type` and `export type … from` do. When the package's tsconfig does not set `verbatimModuleSyntax`, it also is when every name it brings in is a type or says `type`; with it, `import { type A }` still loads the file. The config's [`cycles`](#config) makes it an error or turns it off.

<a id="prose"></a>A note says what the code means, never how it is written. These rules hold for every `summary`, input description, `outputs` and `rules` item, and for the package summaries in the project note:

- **One sentence.** A `.`, `!` or `?` before a space and a capital letter starts a second one. `e.g.`, `i.e.`, `vs.` and numbers such as `2.5` do not.
- **At most 140 characters**, or the config's `prose.maxSentenceLength`.
- **No code.** None of the texts in `prose.forbid`, by default a backtick, `=>`, `;`, `{`, `}` and `if (`. A `;` between two letters, as in `Lists bookmarks; newest first`, is prose and passes, and `if (` counts only where `if` is a whole word, so `a motif (colour)` passes too. A list in the config replaces the default one.

An empty field breaks no rule; an empty summary is **missing**.

It exits `1` when an error remains and `0` otherwise, so warnings alone pass. `--strict` turns warnings into errors, except **cycle** warnings, which only `"cycles": "error"` makes fail. `--format markdown` prints the findings as a table and, when the `GITHUB_STEP_SUMMARY` environment variable names a file, appends the table to it, so a GitHub Actions job shows it on its summary page:

```yaml
- name: Check the code map
  run: pnpm exec codemap check --strict --format markdown
```

It exits `2` for an unknown argument, a bad config or tsconfig, or a notes file that is not a notes file.

<br />

<h3 id="outline">🌳 codemap outline</h3>

```sh
pnpm exec codemap outline src/cart/total.ts
# codemap outline: src/cart/total.ts
#     Works out the cart's total.
#     CartItem  type, exported, :1
#         (needs attention: no note)
#     RATE: number  const, :2
#     total(items: CartItem[]): number  function, exported, :3
#         Adds the prices and the tax.
```

Prints the inside of the project, a package, a folder or a file as a tree, for someone who does not know a name yet. Each declaration has its signature, kind, line and the summary of its note; folders, files and packages have their path or id and summary. A missing or stale note is marked `needs attention`, as in [`show`](#show).

```sh
pnpm exec codemap outline                      # packages and folders of the project
pnpm exec codemap outline src/cart             # one folder: its subfolders and files
pnpm exec codemap outline src/cart --depth 2   # and the declarations of its files
```

- With no name, it prints the project: each package (the config's `packages` that hold a mapped file) and its folders. A package is named `pkg:<id>`, and a folder that holds packages lists them.
- A folder or a package shows one level: its subfolders and files. A file shows its declarations, with the members of a class under the class.
- `--depth <n>` shows `n` levels below what you named instead, `n` at least `1`.
- What is left out is counted, as `(2 entries hidden)`: the entries directly in that folder, file or declaration.
- A file you name lists all its declarations, and only the exported ones say `exported`. A file met inside a folder or a package lists the exported ones and counts the others, as `(1 not exported hidden)`. A class member follows its class, so a `private` method of an exported class is listed.
- Folders, files and packages are ordered by path, declarations by line.
- Several names are printed one after another, each once. A path is taken from the repository root or from the working folder. A declaration is not a name it takes, and a name that matches no mapped file, folder or package exits `2` and prints the closest ones.
- In plain text a type longer than 60 characters and a signature longer than 160 end in `…`.

`--json` prints one object, `{ "entries": [...] }`, with an entry for each name. Each entry has `id` (`project:root`, `pkg:…`, `dir:…`, a path or `path#Name`), `kind`, `summary`, `attention`, `entries`, `hidden` and `notExported`, and a declaration also `line`, `exported` and `signature`. Its signature is not shortened; a type text in it is as the [facts](#update) hold it, at most 160 characters.

The command reads the code as it is, so it needs no `update` first, and it writes nothing.

<br />

<h3 id="show">🔍 codemap show</h3>

```sh
pnpm exec codemap show "src/price.ts#withTax"
# codemap show: src/price.ts#withTax
#     function, exported
#     src/price.ts:2
#     Summary: Adds the sales tax to a net price.
#     Uses (0):
#     Used by (1):
#         src/cart.ts#total (function, calls)
```

Prints one file or declaration for a person or an agent: its kind, file and line, its note, what it uses and what uses it directly. A file or class counts with what it declares, so calls to a class's methods are listed under the class.

The name is a node id, or a path from the working folder, with `#Name` for a declaration; a default export also goes by the name it is declared with, such as `src/button.tsx#Button`. A name that matches nothing exits `2` and prints the closest ids. Folders, packages and routes are not names it takes; [`outline`](#outline) prints what is inside a folder or a package.

The command reads the code as it is, so it needs no `update` first, and it writes nothing. `--json` prints one object with `id`, `kind`, `file`, `line`, `exported`, `note`, `attention`, `uses` and `usedBy`. For a file, `exported` is `null`.

<br />

<h3 id="impact">💥 codemap impact</h3>

```sh
pnpm exec codemap impact "src/price.ts#withTax"
# codemap impact: 2 dependents of src/price.ts#withTax.
#     1  src/cart.ts#total (function, src/cart.ts:2, calls src/price.ts#withTax)
#     2  src/page.ts#render (function, src/page.ts:2, calls src/cart.ts#total)
```

Lists everything that depends on the named files or declarations, directly (`1`) and through others (`2` and up), so you know what a change can break. It takes one or more names, written as for [`show`](#show), and `--json` prints `targets` and `dependents`.

- A function or method is followed through its calls, component tags, tagged templates and decorators included, and a getter or setter through the code that reads or writes it.
- A type, a `const` or a class, a NestJS one included, is also used by naming it, so every file that imports its file is listed, and the importers of those files.
- What calls a class's constructor also depends on what the class itself uses, such as in a field initializer.
- A file counts with everything it declares, and is followed through its importers and re-exporters.
- A React component is also followed to the files that load its file with `import()`, as `lazy` and `dynamic` do, whichever export they take.
- A NestJS class is also followed through constructor injection and module lists.

The list can hold more than a change breaks, because an import names a file and not what is used from it. It can also miss a use: a type, `const` or class named only inside its own file, such as a `const` read by the function beside it, is not listed, and neither are [functions passed as values](#values), calls the type checker cannot resolve, or a getter read by destructuring or by `["name"]`.

<br />

<h3 id="docs-layout">🗂️ The docs folder</h3>

[`tasks`](#tasks) and [`docs-check`](#docs-check) work on a docs folder with this layout. The project here, a bookmark app, is made up:

```text
docs/
└── brain/
    ├── README.md                        the modules, and the tasks that are next
    ├── product.md                       what the product is, and its decisions
    └── modules/
        ├── api/
        │   ├── README.md                the module, and its table of tasks
        │   └── T-001-start-a-server.md  one task
        └── bookmarks/
            ├── README.md
            └── T-001-save-a-bookmark.md
```

`docs/brain/README.md` links the modules and holds the markers of the **Next up** list:

```md
---
id: brain
type: brain-entry
updated: 2026-01-05
---

# Bookmark app

<h2 id="next-up">Next up</h2>

<!-- BEGIN GENERATED next-up -->
<!-- END GENERATED next-up -->

<h2 id="modules">Modules</h2>

1. [`api`](./modules/api/README.md): the web server.
2. [`bookmarks`](./modules/bookmarks/README.md): saving bookmarks.
```

`docs/brain/product.md` needs only its frontmatter to start with:

```md
---
id: product
type: product
updated: 2026-01-05
---

# What the bookmark app is
```

A module, `docs/brain/modules/bookmarks/README.md`, holds the markers of its task table:

```md
---
id: bookmarks
type: module
code: [src/bookmarks]
updated: 2026-01-05
---

# Bookmarks

<!-- BEGIN GENERATED tasks -->
<!-- END GENERATED tasks -->
```

A task, `docs/brain/modules/bookmarks/T-001-save-a-bookmark.md`, waits for the tasks in `depends_on`. Its three badges show its number, module and status:

```md
---
id: bookmarks/T-001
title: Save a bookmark
type: task
status: todo
depends_on: [api/T-001]
links: [brain/modules/bookmarks/README.md]
branch: null
created: 2026-01-05
updated: 2026-01-05
---

# Save a bookmark

![T-001](https://img.shields.io/badge/T--001-blue)
![Module bookmarks](https://img.shields.io/badge/BOOKMARKS-blue)
![Status: todo](https://img.shields.io/badge/STATUS_-_TODO-gray)
```

The `api` module looks the same. Run `codemap tasks` to fill the markers, then `codemap docs-check`.

<br />

<h3 id="tasks">📋 codemap tasks</h3>

```sh
pnpm exec codemap tasks
# codemap tasks: 2 of 14 blocks updated.
#     docs/brain/README.md
#     docs/brain/modules/api/README.md
```

Writes the lists of tasks in a docs folder from the task files, so nobody keeps a board by hand. It only writes between the `BEGIN GENERATED` and `END GENERATED` markers, and it changes a page only when its block is out of date:

- **Next up**, in `brain/README.md`: how many tasks have each status, and the tasks that can start now, which are `todo` with every `depends_on` task `done`. They are in the order of the **Modules** list, a module's own tasks before those of its sub-modules, and the first one is marked as next.
- **The task table** of each module README: every task with its title, what it depends on and its status. A `done` task links its pull request; when `pr` is a number, the address comes from `repository` in the `package.json` beside the docs folder.

The tables are padded the way Prettier pads them, so a formatting check stays green. `--docs <folder>` works on another folder than `docs`. The command exits `0` when every block is up to date. A block is written with the line ending of the page, `\n` or `\r\n`, so a page never ends up with both. When a page has no markers, a task cannot be read, or the docs layout has a problem that hides a task (a task file with a wrong name, a module folder without a README, no `brain/product.md`), it names the file, writes nothing and exits `1`; fix the layout first, as `docs-check` reports it. It exits `2` for a bad argument or a folder that holds no docs.

<br />

<h3 id="docs-check">📚 codemap docs-check</h3>

```sh
pnpm exec codemap docs-check
# codemap docs-check: 2 findings.
#     docs/brain/modules/api/T-002-sign-in.md: "status" must be todo, done or cancelled, not "in-progress"
#     docs/brain/product.md:48: the number D-002 is used twice
```

Checks a docs folder that follows the module layout, with `brain/README.md`, `brain/product.md` and one folder per module under `brain/modules/`. It needs no code map and no config, and it never reads the source code, so it is fast in a repository that only holds docs. The sections it reads start with an HTML heading: `<h2 id="modules">`, `sub-modules`, `decisions`, `open-questions` or `reading-order`. A section under a plain `##` heading is not found. Each problem is printed as `path: message`, or `path:line: message`:

- **File names.** A task is `T-<nnn>-<slug>.md`, every folder name is lowercase kebab-case, and every module has a `README.md`. A folder that starts with `_`, such as `_template`, is skipped.
- **Frontmatter.** Every required key of the page's kind is there, no unknown key is, and each value has the right type. A task's status is `todo`, `done` or `cancelled`, a date is `YYYY-MM-DD`, and a `done` task that has a `pr` key names its pull request in it. The required keys are:
    - `brain/README.md` and `brain/product.md`: `id`, `type`, `updated`.
    - A module's `README.md`: `id`, `type`, `code`, `updated`. It may add `graph`.
    - A task: `id`, `title`, `type`, `status`, `depends_on`, `links`, `branch`, `created`, `updated`. It may add `graph` and `pr`.
- **Ids.** An `id` matches the file's place, such as `bookmarks/tags/T-002`, and no two files share one. The `branch` of an unfinished task is `null` or follows its id.
- **Decisions and open questions.** Each decision heading is an `<h3 id="d-<nnn>">`, each open question starts with 🟠 or ✅ and its `Q-<nnn>`, and no number is used twice in a file.
- **References.** Every `depends_on` names an existing task and never goes round in a circle, every `links` path exists under the docs folder with exactly that spelling, and every `graph` id is in the facts or notes.
- **Badges.** A task's header badges show its number, module path and status, and a decision's status badge says what the line after it says. Colours are not checked.
- **Superseded decisions.** A decision that supersedes another, or is superseded by one, names a decision that says the same back. One that is replaced only in part, written as `superseded for holidays by D-007`, stays accepted and needs no answer.
- **Generated blocks.** Each block has its two markers once, and holds exactly what [`codemap tasks`](#tasks) would write. A block that is out of date is printed with the ids of the tasks whose rows differ and a diff. Text outside the markers is not looked at.
- **Module lists.** Every top-level module is linked under **Modules** in `brain/README.md`, every sub-module under **Sub-modules** in its parent's README, and every listed module exists.
- **The manual.** When there is a `project/` folder, its chapters and those of each folder in it are named `<nn>-<title>.md` and numbered from 01 without gaps, and the **Reading order** of the folder's README links them all in that order. `project/README.md` links every folder's README.
- **Links.** In every Markdown page of the docs folder, each local link, image, `href` and `src` points to a file or folder that exists, spelled exactly. One that starts with `/` is read from the repository root: the nearest folder with a `.git`, or the folder that holds the docs folder when there is none. Each `#anchor` on a Markdown page is an `id` or a heading there, a `#` or underlined one or an HTML `<h1>` to `<h6>`. A link follows CommonMark: `[x]: address` is a definition only when nothing but a title follows the address, so a footnote is not one, and `\](` is not a link. A heading in an HTML comment makes no anchor, and a byte order mark is ignored. Links in code, web addresses and folders that start with `_` are skipped.

Graph ids need a code map. Without facts they are not checked, and an id outside the packages the config maps is not checked either; a `Notice:` line says so, and the exit code stays the same.

`--docs <folder>` checks another folder than `docs`, with the code map in that folder's own `graph/`, or the one the global `--config` names. The command writes nothing. It exits `0` when the docs are fine, `1` when there are findings, and `2` for a bad argument or a folder that holds no docs.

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

| Key         | Required | Meaning                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$schema`   | no       | Where editors find the JSON Schema.                                                                                                                                                                                                                                                                                                                                                                  |
| `schema`    | yes      | The config format version. Always `1`.                                                                                                                                                                                                                                                                                                                                                               |
| `root`      | yes      | The repository root, relative to this file.                                                                                                                                                                                                                                                                                                                                                          |
| `tsconfig`  | yes      | Each package's tsconfig, relative to the package folder.                                                                                                                                                                                                                                                                                                                                             |
| `packages`  | yes      | At least one `{ id, name, path }`. `id` starts with `pkg:` and is unique; `path` is the package folder relative to `root` and must stay inside it (`.` for a single-package repository).                                                                                                                                                                                                             |
| `include`   | yes      | At least one source glob, relative to each package folder. Together they must match a source file. `[id]` and `(shop)` also match folders with those names.                                                                                                                                                                                                                                          |
| `exclude`   | yes      | Globs to leave out, relative to each package folder. May be empty.                                                                                                                                                                                                                                                                                                                                   |
| `out`       | yes      | `facts`, `notes` and `view` output folders, relative to this file.                                                                                                                                                                                                                                                                                                                                   |
| `require`   | no       | `summary`: node kinds that must have a note: `file`, `folder`, or a declaration kind such as `function` or `react-component`. `exported` stands for every exported declaration and `internal-function` for every one of kind `function` that is not exported, so not for hooks, React components or methods. Default `["exported", "nest-route", "react-component", "next-page", "file", "folder"]`. |
| `staleness` | no       | `facts` and `body`: `"error"` or `"warning"` for a note whose facts hash or body hash changed. Default `"error"` and `"warning"`.                                                                                                                                                                                                                                                                    |
| `cycles`    | no       | How `check` reports import cycles: `"warning"` (default), `"error"` or `"off"`.                                                                                                                                                                                                                                                                                                                      |
| `prose`     | no       | `maxSentenceLength` (default `140`) and `forbid`, text a note may not contain (default a backtick, `=>`, `;`, `{`, `}` and `if (`).                                                                                                                                                                                                                                                                  |
| `layout`    | no       | `maxNodesPerLayer` for the drawn map: a whole number of at least `3`, the most nodes a layer holds besides its ghosts. A layer over it folds into a `+N more` layer. Default `300`.                                                                                                                                                                                                                  |

`loadConfig` throws an error whose `name` is `"CodemapConfigError"`, with `configPath` and `issues`; check the `name`, because the class is exported only as a type.

A section with a default may be left out whole or in part. Unknown keys are rejected at every level, and a `\` in a path is read as `/`. A bad value stops the command with exit `2` and a message that names its key path, such as `packages[0].id: must start with "pkg:"`.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments and the examples. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/codemap/v1/packages/codemap/FUNCTIONS.md) lists both in one table; `pnpm functions` writes it and these lines.

- [`runCli`](https://github.com/sgx4u/toolkit/blob/release/codemap/v1/packages/codemap/src/cli/run-cli/run-cli.ts) — Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.
- [`loadConfig`](https://github.com/sgx4u/toolkit/blob/release/codemap/v1/packages/codemap/src/config/load-config/load-config.ts) — Reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `node`. Universal code uses web standards and runs in browsers, workers, and Node. Edge code may use web standards and the Workers `nodejs_compat` modules that have an implementation. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

`pnpm --filter @sgx4u/codemap check:package` ends with a smoke test of the packed tarball: it installs the tarball in a temporary project outside the repository and runs the commands there.

The page has unit tests in `pnpm test`, and five tests in a real browser. They open the page of the fixture project from disk, go from the project to a function, search, open a dialog and move with the keyboard, and fail on any network request or console error:

```sh
pnpm --filter @sgx4u/codemap exec playwright install chromium # once
pnpm --filter @sgx4u/codemap test:e2e
```

CI does not run those tests, because they need a browser. Run them after a change to the page.

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
