export type SortTreeArgumentsType<Item> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Compares two siblings, as for `Array.prototype.sort`: a negative result
     * puts `first` before `second`. It is called with the input nodes.
     */
    comparator: (first: Item, second: Item) => number;
    /**
     * Property that holds a node's children when `getChildren` is omitted. The
     * result writes children under this property.
     *
     * @defaultValue `"children"`
     */
    childrenKey?: string;
    /**
     * Reads the children of a node. When set, `childrenKey` is ignored for
     * reading. A result that is not an array makes the node a leaf. Set
     * `childrenKey` to the property it reads: otherwise the result keeps that
     * property with the old children. A nested source such as
     * `node.nested.list` keeps them either way.
     */
    getChildren?: (node: Item) => readonly Item[] | undefined;
};
