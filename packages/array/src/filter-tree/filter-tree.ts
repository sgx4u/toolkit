import type { FilterTreeArgumentsType } from "./filter-tree.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyNode, foldForest } from "../utils/fold.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";
import type { TreeWalkEntryType } from "../utils/walk.util.js";

/**
 * Filters a forest, keeping the ancestors of every match.
 *
 * A node stays when it matches, when a descendant matches, or, with
 * `keepDescendants`, when an ancestor matches. Siblings keep their order.
 * Every kept node is a shallow copy with a new children array, so the input
 * nodes are not mutated and are not the objects in the result. A node whose
 * children are missing or not an array is a leaf. An empty forest, and a
 * forest with no match, give `[]`. The walk uses its own stack, so a tree of
 * 100,000 levels does not overflow the call stack. A forest that contains
 * itself is not detected, so the walk does not end.
 *
 * @example
 * filterTree({
 *     array: [{ id: 1, children: [{ id: 2 }, { id: 3 }] }],
 *     predicate: (node) => node.id === 2,
 * })
 * // [{ id: 1, children: [{ id: 2, children: [] }] }]
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 * @see {@link findTreePath} Returns the path to the first matching node.
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link mapTree} Maps every node and keeps the same shape.
 * @see {@link removeTreeNodes} Removes matching nodes and their descendants.
 */
export function filterTree<Item>({
    array,
    predicate,
    childrenKey = "children",
    getChildren,
    keepDescendants = false,
}: FilterTreeArgumentsType<Item>): Item[] {
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
    );
    const matched = entries.map((entry) =>
        Boolean(predicate(entry.node, readPosition(entry))),
    );
    if (keepDescendants) {
        for (let index = 0; index < entries.length; index += 1) {
            const parent = (entries[index] as TreeWalkEntryType<Item>)
                .parentEntry;
            if (parent >= 0 && matched[parent]) matched[index] = true;
        }
    }

    return foldForest<Item, Item>(entries, (entry, children, entryIndex) =>
        matched[entryIndex] || children.length > 0
            ? copyNode(entry.node, childrenKey, children)
            : undefined,
    );
}
