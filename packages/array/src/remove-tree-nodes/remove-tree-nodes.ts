import type { RemoveTreeNodesArgumentsType } from "./remove-tree-nodes.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyNode, foldForest } from "../utils/fold.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";

/**
 * Removes every matching node of a forest, together with its descendants.
 *
 * Use it to delete a folder, or to hide the menu entries a user may not see.
 * It differs from `filterTree` with the opposite test, which keeps the
 * ancestors of every node it keeps and so keeps a matching node that has a
 * child that does not match. The predicate is not called for the descendants
 * of a match. Siblings keep their order. Every kept node is a shallow copy
 * with a new children array, so the input is not mutated. No match gives a
 * copy of the whole forest, and matching every root gives `[]`. The walk uses
 * its own stack, so depth is not limited by the call stack. A forest that
 * contains itself is not detected, so the walk does not end.
 *
 * @example
 * removeTreeNodes({
 *     array: [{ id: 1, children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }] }],
 *     predicate: (node) => node.id === 2,
 * })
 * // [{ id: 1, children: [{ id: 4, children: [] }] }]
 * @see {@link filterTree} Keeps matching nodes and their ancestors.
 * @see {@link insertTreeNode} Adds a node under another.
 * @see {@link moveTreeNode} Moves a node and its descendants.
 */
export function removeTreeNodes<Item>({
    array,
    predicate,
    childrenKey = "children",
    getChildren,
}: RemoveTreeNodesArgumentsType<Item>): Item[] {
    const removed = new Set<number>();
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
        (entry, entryIndex) => {
            if (!predicate(entry.node, readPosition(entry))) return undefined;

            removed.add(entryIndex);

            return "skip";
        },
    );

    return foldForest<Item, Item>(entries, (entry, children, entryIndex) =>
        removed.has(entryIndex)
            ? undefined
            : copyNode(entry.node, childrenKey, children),
    );
}
