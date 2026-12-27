import { walkForest } from "./walk.util.js";
import type { TreeWalkEntryType } from "./walk.util.js";

/**
 * Builds a forest from the entries of a walk, from the leaves up.
 *
 * `combine` gets each entry after all of its children, with their results in
 * sibling order. A result of `undefined` leaves the node and its descendants
 * out.
 *
 * @returns The results of the roots, in order.
 * @example
 * foldForest(walkForest([1], () => undefined), (entry) => entry.node) // [1]
 */
export function foldForest<Item, Result>(
    entries: readonly TreeWalkEntryType<Item>[],
    combine: (
        entry: TreeWalkEntryType<Item>,
        childResults: Result[],
        entryIndex: number,
    ) => Result | undefined,
): Result[] {
    const childResults: Result[][] = entries.map(() => []);
    const roots: Result[] = [];
    for (let index = entries.length - 1; index >= 0; index -= 1) {
        const entry = entries[index] as TreeWalkEntryType<Item>;
        const children = (childResults[index] as Result[]).reverse();
        const result = combine(entry, children, index);
        if (result === undefined) continue;

        const siblings =
            entry.parentEntry < 0
                ? roots
                : (childResults[entry.parentEntry] as Result[]);
        siblings.push(result);
    }

    return roots.reverse();
}

/**
 * Copies every node of a forest, each with its own children array.
 *
 * @example
 * copyForest([{ id: 1 }], () => undefined, "children") // [{ id: 1, children: [] }]
 */
export function copyForest<Item>(
    array: readonly Item[],
    readChildren: (node: Item) => unknown,
    childrenKey: string,
): Item[] {
    return foldForest<Item, Item>(
        walkForest(array, readChildren),
        (entry, children) => copyNode(entry.node, childrenKey, children),
    );
}

/**
 * Copies a node and gives the copy the children array.
 *
 * @example
 * copyNode({ id: 1 }, "children", []) // { id: 1, children: [] }
 */
export function copyNode<Item>(
    node: unknown,
    childrenKey: string,
    children: readonly unknown[],
): Item {
    return { ...(node as object), [childrenKey]: children } as Item;
}
