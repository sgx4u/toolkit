import type { TreeNodePositionType } from "../types/tree.type.js";

export type FindTreePathArgumentsType<Item> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Reports whether a node matches. It is called with the node and its
     * position. A truthy result counts.
     */
    predicate: (node: Item, position: TreeNodePositionType<Item>) => unknown;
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
