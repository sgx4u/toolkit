import { definePackageConfig } from "@sgx4u/eslint-config";

/**
 * Lint config for this package.
 *
 * `runtime` selects the globals and the import bans. `rootDir` is this
 * file's directory, which becomes `parserOptions.tsconfigRootDir`. The
 * fixture projects under `test/fixtures/` are sample code the extractor
 * reads, not package code, so they are not linted; `pnpm typecheck` still
 * compiles the Shelf fixture with its own tsconfig.
 */
export default [
    ...definePackageConfig({
        runtime: "node",
        rootDir: import.meta.dirname,
    }),
    { ignores: ["test/fixtures/**"] },
];
