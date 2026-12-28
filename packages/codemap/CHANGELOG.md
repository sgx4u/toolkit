# @sgx4u/codemap

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: the `codemap` command turns a TypeScript repository into facts, asks agents for a short note on each node that needs one, checks the notes, import cycles and a docs folder in CI, answers what a node uses and what a change can break, and draws the map as one HTML file. Its commands are `init`, `update`, `ack`, `build`, `check`, `outline`, `show`, `impact`, `tasks` and `docs-check`. The package also exports `runCli` and `loadConfig`, ships ESM and CommonJS with types, and needs Node 22.12 or newer.
