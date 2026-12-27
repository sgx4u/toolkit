/** Which node holds which: project, packages, folders, files, then declarations. */
export type GraphTreeType = {
    /** The node that holds each node. */
    parents: ReadonlyMap<string, string>;

    /** The nodes each node holds, sorted. */
    children: ReadonlyMap<string, readonly string[]>;

    /** The packages that are nodes: none when the config has only one. */
    packageIds: ReadonlySet<string>;
};
