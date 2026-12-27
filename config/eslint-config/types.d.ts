import type { ConfigArray } from "typescript-eslint";

/**
 * `"universal"` allows web-standard globals only and rejects Node built-in
 * imports. `"node"` allows Node globals and imports.
 */
export type PackageRuntimeType = "universal" | "node";

export type PackageLintOptionsType = {
    runtime: PackageRuntimeType;

    /** Absolute directory of the calling `eslint.config.js`. */
    rootDir: string;

    /**
     * Files of a universal package that only its `./node` entry loads, as
     * globs from the package folder. They may use Node globals and imports.
     */
    nodeFiles?: string[];
};

export type RootLintOptionsType = {
    /** Absolute directory of the root `eslint.config.js`. */
    rootDir: string;
};

/** Returns the flat ESLint config for one package. */
export function definePackageConfig(
    options: PackageLintOptionsType,
): ConfigArray;

/** Returns the flat ESLint config for the repository root. */
export function defineRootConfig(options: RootLintOptionsType): ConfigArray;
