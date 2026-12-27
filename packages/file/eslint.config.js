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
        "src/file-lock-error/**",
        "src/file-system-hostile-input.test.ts",
        "src/file-system-input-sweep.test.ts",
        "src/find-files/**",
        "src/find-up/**",
        "src/node.ts",
        "src/resolve-inside/**",
        "src/utils/error.util.ts",
        "src/utils/follow-links.util.ts",
        "src/utils/path.util.ts",
        "src/utils/windows-retry.util.ts",
        "src/with-file-lock/**",
        "src/write-file-atomic/**",
    ],
});
