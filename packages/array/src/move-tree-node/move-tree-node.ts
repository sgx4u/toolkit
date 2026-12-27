import type { MoveTreeNodeArgumentsType } from "./move-tree-node.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyForest } from "../utils/fold.util.js";
import { placeNode } from "../utils/place.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";
import type { TreeWalkEntryType } from "../utils/walk.util.js";

/**
 * Returns a copy of a forest with one node, and its descendants, moved to
 * another place.
 *
 * Use it for drag and drop in a page tree, a category editor or a file list.
 * The same parent reorders the siblings. Every node of the result is a shallow
 * copy with a new children array, so the input is not mutated. The walk uses
 * its own stack, so depth is not limited by the call stack. A forest that
 * contains itself is not detected, so the walk does not end.
 *
 * @returns The new forest, or `undefined` when `source` or `parent` matches no
 * node, or when the new parent is the moved node or one of its descendants.
 * @example
 * moveTreeNode({
 *     array: [{ id: 1, children: [{ id: 2 }] }, { id: 3 }],
 *     source: (node) => node.id === 2,
 *     parent: (node) => node.id === 3,
 * })
 * // [{ id: 1, children: [] }, { id: 3, children: [{ id: 2, children: [] }] }]
 * @see {@link insertTreeNode} Adds a node under another.
 * @see {@link removeTreeNodes} Removes matching nodes and their descendants.
 */
export function moveTreeNode<Item>({
    array,
    source,
    parent,
    index,
    childrenKey = "children",
    getChildren,
}: MoveTreeNodeArgumentsType<Item>): Item[] | undefined {
    const readChildren = createChildrenReader(childrenKey, getChildren);
    const entries = walkForest(array, readChildren);
    const sourceEntry = entries.findIndex((entry) =>
        source(entry.node, readPosition(entry)),
    );
    if (sourceEntry < 0) return undefined;

    let targetEntry = -1;
    if (parent !== null) {
        targetEntry = entries.findIndex((entry) =>
            parent(entry.node, readPosition(entry)),
        );
        if (targetEntry < 0 || isInside(entries, targetEntry, sourceEntry)) {
            return undefined;
        }
    }

    const moved = entries[sourceEntry] as TreeWalkEntryType<Item>;

    return placeNode({
        entries,
        childrenKey,
        node: copyForest([moved.node], readChildren, childrenKey)[0] as Item,
        targetEntry,
        removedEntry: sourceEntry,
        index,
    });
}

/** Whether an entry is `ancestorEntry` or one of its descendants. */
function isInside<Item>(
    entries: readonly TreeWalkEntryType<Item>[],
    entryIndex: number,
    ancestorEntry: number,
): boolean {
    let current = entryIndex;
    while (current >= 0 && current !== ancestorEntry) {
        current = (entries[current] as TreeWalkEntryType<Item>).parentEntry;
    }

    return current === ancestorEntry;
}
