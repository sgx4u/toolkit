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
    {
        files: ["src/cli/check-command/check-command.ts"],
        rules: {
            // `codemap check` reads GITHUB_STEP_SUMMARY when it runs in a
            // user's GitHub Actions job. No turbo task of this repository
            // reads it, so it stays out of turbo.json, where it would only
            // be handed to every task.
            "turbo/no-undeclared-env-vars": [
                "error",
                { allowList: ["^GITHUB_STEP_SUMMARY$"] },
            ],
        },
    },
    {
        files: ["scripts/smoke-pack.mjs"],
        rules: {
            // pnpm sets npm_execpath for every script it runs, inside the
            // turbo task, so turbo has nothing to pass on.
            "turbo/no-undeclared-env-vars": [
                "error",
                { allowList: ["^npm_execpath$"] },
            ],
        },
    },
];
