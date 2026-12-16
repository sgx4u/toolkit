import type { ConfigArray } from "typescript-eslint";

/**
 * Runtime whose globals and import bans a package config applies.
 *
 * `"universal"` allows the web globals Node and browsers share, and rejects
 * Node built-ins. `"edge"` allows those globals plus the worker globals
 * Workers provide, and rejects non-functional `nodejs_compat` stubs.
 * `"node"` allows Node globals and Node built-ins. The value does not change
 * which files are linted.
 */
export type PackageRuntimeType = "universal" | "edge" | "node";

export type PackageLintOptionsType = {
    /**
     * Selects the globals and the import bans. See {@link PackageRuntimeType}.
     */
    runtime: PackageRuntimeType;

    /**
     * Absolute directory of the calling `eslint.config.js`. Pass
     * `import.meta.dirname`. A relative path is rejected. The normalized value
     * becomes `parserOptions.tsconfigRootDir`.
     */
    rootDir: string;
};

export type RootLintOptionsType = {
    /**
     * Absolute directory of the root `eslint.config.js`. Pass
     * `import.meta.dirname`. A relative path is rejected. The normalized value
     * becomes `parserOptions.tsconfigRootDir`.
     */
    rootDir: string;
};

/**
 * Returns a flat ESLint config for one package.
 *
 * Use this as the default export of a package `eslint.config.js`.
 * Normalizes `options.rootDir` with `path.resolve` and copies it to
 * `parserOptions.tsconfigRootDir` on every config object that has
 * `languageOptions`, including the object that sets the TypeScript parser,
 * and on a final object with no `files` filter. Does not modify `options`.
 * Ignores `dist`, `coverage`, and `node_modules`. Does not ignore
 * `packages` or `config`.
 *
 * Files under `src` use the import bans for `options.runtime`. Files next
 * to the config, and files under `scripts` and `turbo`, use the Node bans.
 * A file in any other folder gets no import ban. The extensions are `ts`,
 * `tsx`, `mts`, `cts`, `js`, `mjs`, and `cjs`. The bans cover a static
 * `import` or `export`, `import()`, `require()`, and
 * `import name = require(...)`. A dynamic specifier is checked when it is a
 * string or a template literal with no `${}`. One built at run time cannot
 * be checked.
 *
 * @throws {@link TypeError} When `runtime` is not `"universal"`, `"edge"`, or
 * `"node"`, or when `rootDir` is missing or not absolute.
 * @example
 * definePackageConfig({ runtime: "universal", rootDir: import.meta.dirname })
 */
export function definePackageConfig(
    options: PackageLintOptionsType,
): ConfigArray;

/**
 * Returns a flat ESLint config for the repository root.
 *
 * Use this as the default export of the repository `eslint.config.js`.
 * Uses the Node runtime, then adds `packages` and `config` to the ignore
 * list so each library and each preset lints itself. `options.rootDir` is
 * normalized and copied to `parserOptions.tsconfigRootDir` the same way as
 * {@link definePackageConfig}. Does not modify `options`.
 *
 * @throws {@link TypeError} When `rootDir` is missing or not absolute.
 * @example
 * defineRootConfig({ rootDir: import.meta.dirname })
 */
export function defineRootConfig(options: RootLintOptionsType): ConfigArray;
