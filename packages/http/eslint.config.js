import { definePackageConfig } from "@sgx4u/eslint-config";

/**
 * Lint config for this package.
 *
 * `runtime` selects the globals and the import bans, and `nodeFiles` names the
 * files that only the `./node` entry loads. `rootDir` is this
 * file's directory, which becomes `parserOptions.tsconfigRootDir`.
 */
export default definePackageConfig({
    runtime: "universal",
    rootDir: import.meta.dirname,
    nodeFiles: [
        "src/create-public-lookup/**",
        "src/fetch-public-url/**",
        "src/node.ts",
        "src/parse-public-url/**",
        "src/public-url-error/**",
        "src/safe-fetch-hostile-input.test.ts",
        "src/safe-fetch-input-sweep.test.ts",
        "src/utils/ports.util.test.ts",
        "src/utils/ports.util.ts",
        "src/utils/public-address.util.test.ts",
        "src/utils/public-address.util.ts",
    ],
});
