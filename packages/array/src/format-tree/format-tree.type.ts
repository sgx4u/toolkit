export type FormatTreeArgumentsType<Item> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /** Gives the text of a node. */
    getLabel: (node: Item) => string;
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
