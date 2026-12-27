import { copyNode, foldForest } from "./fold.util.js";
import type { TreeWalkEntryType } from "./walk.util.js";

/**
 * Copies a forest with `node` added under one entry, and optionally without
 * another entry and its descendants.
 *
 * `targetEntry` is the new parent, or `-1` for a root. `removedEntry` is `-1`
 * when nothing is removed. `index` is clamped to the siblings, and the node
 * goes last when it is omitted.
 *
 * @example
 * placeNode({ entries: [], childrenKey: "children", node: 1, targetEntry: -1, removedEntry: -1 }) // [1]
 */
export function placeNode<Item>({
    entries,
    childrenKey,
    node,
    targetEntry,
    removedEntry,
    index,
}: {
    entries: readonly TreeWalkEntryType<Item>[];
    childrenKey: string;
    node: Item;
    targetEntry: number;
    removedEntry: number;
    index?: number | undefined;
}): Item[] {
    const roots = foldForest<Item, Item>(
        entries,
        (entry, children, entryIndex) => {
            if (entryIndex === removedEntry) return undefined;
            if (entryIndex === targetEntry) insertAt(children, node, index);

            return copyNode(entry.node, childrenKey, children);
        },
    );
    if (targetEntry < 0) insertAt(roots, node, index);

    return roots;
}

/** Adds an item at a clamped index, or last when there is no index. */
function insertAt<Item>(
    list: Item[],
    item: Item,
    index: number | undefined,
): void {
    list.splice(
        index === undefined ? list.length : Math.max(0, index),
        0,
        item,
    );
}
