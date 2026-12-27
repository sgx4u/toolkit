import type { InsertTreeNodeArgumentsType } from "./insert-tree-node.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyForest } from "../utils/fold.util.js";
import { placeNode } from "../utils/place.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";

/**
 * Returns a copy of a forest with one node added under a parent, or as a root.
 *
 * Use it for a new folder, a reply to a comment, or a child loaded when a
 * branch opens. Every node of the result, the added one and its descendants
 * too, is a shallow copy with a new children array, so neither the forest nor
 * the node is mutated. The walk uses its own stack, so depth is not limited by
 * the call stack. A forest that contains itself is not detected, so the walk
 * does not end.
 *
 * @returns The new forest, or `undefined` when no node matches `parent`.
 * @example
 * insertTreeNode({
 *     array: [{ id: 1, children: [{ id: 2 }] }],
 *     node: { id: 3 },
 *     parent: (node) => node.id === 1,
 *     index: 0,
 * })
 * // [{ id: 1, children: [{ id: 3, children: [] }, { id: 2, children: [] }] }]
 * @see {@link moveTreeNode} Moves a node and its descendants.
 * @see {@link removeTreeNodes} Removes matching nodes and their descendants.
 */
export function insertTreeNode<Item>({
    array,
    node,
    parent,
    index,
    childrenKey = "children",
    getChildren,
}: InsertTreeNodeArgumentsType<Item>): Item[] | undefined {
    const readChildren = createChildrenReader(childrenKey, getChildren);
    const entries = walkForest(array, readChildren);
    let targetEntry = -1;
    if (parent !== null) {
        targetEntry = entries.findIndex((entry) =>
            parent(entry.node, readPosition(entry)),
        );
        if (targetEntry < 0) return undefined;
    }

    return placeNode({
        entries,
        childrenKey,
        node: copyForest([node], readChildren, childrenKey)[0] as Item,
        targetEntry,
        removedEntry: -1,
        index,
    });
}
