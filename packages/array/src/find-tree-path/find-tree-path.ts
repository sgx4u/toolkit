import type { FindTreePathArgumentsType } from "./find-tree-path.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";
import type { TreeWalkEntryType } from "../utils/walk.util.js";

/**
 * Returns the nodes from the root to the first match in depth-first pre-order.
 *
 * The match is last. A node comes before its children, and siblings keep their
 * order, so the first match is the one `flattenTree` would list first. A node
 * whose children are missing or not an array is a leaf. An empty forest, or a
 * forest with no match, gives `undefined`. The result holds the same node
 * objects as the input. The walk uses its own stack, so a tree of 100,000
 * levels does not overflow the call stack. A forest that contains itself is
 * not detected, so the walk does not end. The input is not mutated.
 *
 * @returns The path from the forest root to the match, or `undefined` when
 * nothing matches.
 * @example
 * findTreePath({
 *     array: [{ id: 1, children: [{ id: 2 }, { id: 3 }] }],
 *     predicate: (node) => node.id === 3,
 * })
 * // [{ id: 1, children: [{ id: 2 }, { id: 3 }] }, { id: 3 }]
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 * @see {@link filterTree} Keeps matching nodes and their ancestors.
 * @see {@link mapTree} Maps every node and keeps the same shape.
 */
export function findTreePath<Item>({
    array,
    predicate,
    childrenKey = "children",
    getChildren,
}: FindTreePathArgumentsType<Item>): Item[] | undefined {
    let matchEntry = -1;
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
        (entry, entryIndex) => {
            if (!predicate(entry.node, readPosition(entry))) return undefined;

            matchEntry = entryIndex;

            return "stop";
        },
    );

    return matchEntry < 0 ? undefined : pathTo(entries, matchEntry);
}

/** Builds the path from the forest root to one entry. */
function pathTo<Item>(
    entries: readonly TreeWalkEntryType<Item>[],
    entryIndex: number,
): Item[] {
    const path: Item[] = [];
    let current = entryIndex;
    while (current >= 0) {
        const entry = entries[current] as TreeWalkEntryType<Item>;
        path.push(entry.node);
        current = entry.parentEntry;
    }

    return path.reverse();
}
