/** The imports that reach no file on the map, gathered package by package. */
export type UnmappedImportsType = {
    /** The files that import each such configured package specifier. */
    importers: Map<string, Set<string>>;

    /** The alias imports that resolve to no file. */
    unresolvedAliases: Set<string>;
};
