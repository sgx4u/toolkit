/** The packages `codemap init` found in a repository. */
export type DetectedPackagesType = {
    /** The packages to map, by path, as the config lists them. */
    packages: Array<{ id: string; name: string; path: string }>;

    /** Workspace folders with a `package.json` but no `tsconfig.json`, which cannot be mapped. */
    skipped: string[];
};
