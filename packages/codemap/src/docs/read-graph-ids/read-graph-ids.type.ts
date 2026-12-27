/** The graph ids of a repository's code map. */
export type GraphIdsType = {
    /** Every id in the facts and notes. */
    ids: ReadonlySet<string>;

    /** The mapped package folders, as repository paths; `undefined` without a config. */
    packagePaths: readonly string[] | undefined;
};
