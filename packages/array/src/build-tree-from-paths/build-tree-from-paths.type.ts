/** One folder or file of the forest `buildTreeFromPaths` returns. */
export type BuildTreeFromPathsNodeType = {
    /** The last segment of the node's path. */
    name: string;
    /** The segments from the root to this node, joined with the separator. */
    path: string;
    /** The nodes under it. A node without children is a leaf. */
    children: BuildTreeFromPathsNodeType[];
};

export type BuildTreeFromPathsArgumentsType = {
    /** Paths such as `"src/utils/a.ts"`, one for each file or item. */
    paths: readonly string[];
    /**
     * Text between the segments of a path. An empty text makes each whole path
     * one segment.
     *
     * @defaultValue `"/"`
     */
    separator?: string;
};
