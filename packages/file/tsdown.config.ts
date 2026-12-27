import { defineLibraryConfig } from "@sgx4u/tsdown-config";
import type { UserConfig } from "tsdown";

/**
 * tsdown config for this package.
 *
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. A universal library keeps the neutral platform. A Node library
 * sets `platform` to `"node"`. A config preset is loaded only through
 * `import` by the repository's own tools, so it builds ESM for Node and
 * leaves CommonJS out. The `./node` entry needs Node, so its built-ins stay
 * imports.
 */
const libraryConfig: UserConfig = defineLibraryConfig({
    entry: ["src/index.ts", "src/node.ts"],
    deps: { neverBundle: [/^node:/] },
});

export default libraryConfig;
