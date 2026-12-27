import type { TreeNodePositionType } from "../types/tree.type.js";

export type MoveTreeNodeArgumentsType<Item> = {
    /** Roots of the forest. The forest is not mutated. */
    array: readonly Item[];
    /**
     * Picks the node to move: the first node, in depth-first pre-order, for
     * which it returns a truthy value. It is called with the node and its
     * position.
     */
    source: (node: Item, position: TreeNodePositionType<Item>) => unknown;
    /**
     * Picks the new parent: the first node, in depth-first pre-order, for
     * which it returns a truthy value. It is called with the node and its
     * position. `null` makes the moved node a root.
     */
    parent:
        ((node: Item, position: TreeNodePositionType<Item>) => unknown) | null;
    /**
     * Place among the new siblings, counted from `0` after the node is taken
     * out of its old place. A place outside them is clamped, a fraction is
     * rounded down and `NaN` is `0`.
     *
     * @defaultValue after the last sibling
     */
    index?: number;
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
