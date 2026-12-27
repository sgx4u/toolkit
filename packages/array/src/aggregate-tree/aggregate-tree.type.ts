import type { TreeNodePositionType } from "../types/tree.type.js";

/** What `aggregator` receives for one node. */
export type AggregateTreeInputType<Item, Value> = TreeNodePositionType<Item> & {
    /** The input node. */
    node: Item;
    /** The values of the node's children, in order. A leaf has `[]`. */
    childResults: Value[];
};

/** One node of the forest `aggregateTree` returns. */
export type AggregateTreeNodeType<Item, Value> = {
    /** The input node. */
    node: Item;
    /** What `aggregator` returned for the node. */
    value: Value;
    /** The nodes under it, in order. */
    children: AggregateTreeNodeType<Item, Value>[];
};

export type AggregateTreeArgumentsType<Item, Value> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Computes the value of a node from the node and the values of its
     * children. It is called once for each node, after all of its children.
     */
    aggregator: (input: AggregateTreeInputType<Item, Value>) => Value;
    /**
     * Property that holds a node's children when `getChildren` is omitted. The
     * result always uses `children`.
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
