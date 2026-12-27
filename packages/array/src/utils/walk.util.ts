import type { TreeNodePositionType } from "../types/tree.type.js";

/** One node of a walk, with its place in the forest. */
export type TreeWalkEntryType<Item> = TreeNodePositionType<Item> & {
    node: Item;
    /** The node's children, or an empty array when it has none. */
    children: readonly Item[];
    /** Position of the parent's entry in the walk, or `-1` for a root. */
    parentEntry: number;
    siblingCount: number;
};

/** A node waiting to be visited: an entry whose children are not read yet. */
type PendingType<Item> = Omit<TreeWalkEntryType<Item>, "children">;

/**
 * Lists the entries of a forest in depth-first pre-order, without recursion.
 *
 * `visit` is called with each entry and its position in the list. It returns
 * `"skip"` to leave out the node's descendants, or `"stop"` to end the walk.
 *
 * @example
 * walkForest([{ id: 1 }], () => undefined).length // 1
 */
export function walkForest<Item>(
    array: readonly Item[],
    readChildren: (node: Item) => unknown,
    visit?: (
        entry: TreeWalkEntryType<Item>,
        entryIndex: number,
    ) => "skip" | "stop" | undefined,
): TreeWalkEntryType<Item>[] {
    const entries: TreeWalkEntryType<Item>[] = [];
    const pending: PendingType<Item>[] = [];
    pushSiblings(pending, array, undefined, -1, 0);
    while (pending.length > 0) {
        const next = pending.pop() as PendingType<Item>;
        const children = readChildren(next.node);
        const entry: TreeWalkEntryType<Item> = {
            ...next,
            children: Array.isArray(children) ? (children as Item[]) : [],
        };
        const entryIndex = entries.length;
        entries.push(entry);

        const action = visit?.(entry, entryIndex);
        if (action === "stop") break;
        if (action === "skip") continue;

        pushSiblings(
            pending,
            entry.children,
            entry.node,
            entryIndex,
            entry.depth + 1,
        );
    }

    return entries;
}

/**
 * Takes the position of an entry, as a callback receives it.
 *
 * @example
 * readPosition(walkForest([{ id: 1 }], () => undefined)[0]!) // { depth: 0, parent: undefined, index: 0 }
 */
export function readPosition<Item>({
    depth,
    parent,
    index,
}: TreeWalkEntryType<Item>): TreeNodePositionType<Item> {
    return { depth, parent, index };
}

/** Pushes siblings last first, so popping reads them first first. */
function pushSiblings<Item>(
    pending: PendingType<Item>[],
    siblings: readonly Item[],
    parent: Item | undefined,
    parentEntry: number,
    depth: number,
): void {
    for (let index = siblings.length - 1; index >= 0; index -= 1) {
        pending.push({
            node: siblings[index] as Item,
            parent,
            parentEntry,
            depth,
            index,
            siblingCount: siblings.length,
        });
    }
}
