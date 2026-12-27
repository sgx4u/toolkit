/** The `paths` compiler option: substitutions by import pattern. */
export type PathsType = Record<string, string[]>;

/** How the configured packages can be imported. */
export type PackagePathsType = {
    /** The `name` in each package's `package.json`. */
    packageNames: string[];

    /** Where each import of those names leads, when a source file is found. */
    paths: PathsType;
};
