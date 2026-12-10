import { defineLibraryConfig } from "@sgx4u/tsdown-config";
import type { UserConfig } from "tsdown";

/**
 * tsdown config for this package.
 *
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. A Node library sets `platform` to `"node"`. Two entries: `index`
 * is the library `runCli` and its types, and `cli` is the `codemap` bin,
 * whose shebang tsdown keeps and whose file it marks executable.
 */
const libraryConfig: UserConfig = defineLibraryConfig({
    entry: {
        index: "src/index.ts",
        cli: "src/cli/bin/bin.ts",
    },
    platform: "node",
});

export default libraryConfig;
