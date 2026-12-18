export type FlattenTreeArgumentsType<Item> = {
    /** Roots of the forest. */
    array: readonly Item[];
    /**
     * Property that holds a node's children when `getChildren` is omitted.
     *
     * @defaultValue `"children"`
     */
    childrenKey?: string;
    /**
     * Reads the children of a node. When set, `childrenKey` is ignored. A
     * result that is not an array makes the node a leaf.
     */
    getChildren?: (node: Item) => readonly Item[] | undefined;
};
