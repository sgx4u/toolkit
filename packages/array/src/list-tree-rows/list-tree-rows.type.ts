import type { TreeNodePositionType } from "../types/tree.type.js";

/** One visible row of a tree. */
export type ListTreeRowsRowType<Item> = TreeNodePositionType<Item> & {
    /** The input node of this row. */
    node: Item;
    /** Number of nodes under the same parent, this one included. */
    siblingCount: number;
    /** Whether the node has at least one child, shown or not. */
    hasChildren: boolean;
};

export type ListTreeRowsArgumentsType<Item> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Reports whether a node is open, so its children have rows. It is called
     * with the node and its position, only for a node that has children. A
     * truthy result counts.
     *
     * @defaultValue every node is open
     */
    isExpanded?: (node: Item, position: TreeNodePositionType<Item>) => unknown;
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
