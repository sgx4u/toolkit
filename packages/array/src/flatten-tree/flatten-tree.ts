import type { FlattenTreeArgumentsType } from "./flatten-tree.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { createChildrenReader } from "../utils/children.util.js";

/**
 * Lists every node of a forest in depth-first pre-order.
 *
 * A node comes before its children, and siblings keep their order. A node whose
 * children are missing or not an array is a leaf. An empty forest gives `[]`. A
 * node that appears under two parents is listed once for each place. The walk
 * uses its own stack, so a tree of 100,000 levels does not overflow the call
 * stack, and there is no size limit. A bare array is the same as `{ array }`.
 * The input is not mutated, and the result holds the same node objects.
 *
 * @decision A forest that contains itself is not detected, so the walk does not end.
 * @example
 * flattenTree([{ id: 1, children: [{ id: 2 }] }, { id: 3 }]) // nodes 1, 2, 3
 * flattenTree({ array: [{ id: 1, kids: [{ id: 2 }] }], childrenKey: "kids" }) // nodes 1, 2
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link filterTree} Keeps matching nodes and their ancestors.
 * @see {@link findTreePath} Returns the path to the first matching node.
 * @see {@link mapTree} Maps every node and keeps the same shape.
 */
export function flattenTree<Item>(array: readonly Item[]): Item[];
export function flattenTree<Item>(
    flattenTreeArguments: FlattenTreeArgumentsType<Item>,
): Item[];
export function flattenTree<Item>(
    input: readonly Item[] | FlattenTreeArgumentsType<Item>,
): Item[] {
    const {
        array,
        childrenKey = "children",
        getChildren,
    } = readArrayArguments<FlattenTreeArgumentsType<Item>>(input);

    const readChildren = createChildrenReader(childrenKey, getChildren);

    // Only the nodes are needed here. `walkForest` also builds an entry for each
    // node, which takes several times as long on a large tree.
    const result: Item[] = [];
    const pending: Item[] = [];
    pushReversed(pending, array);
    while (pending.length > 0) {
        const node = pending.pop() as Item;
        result.push(node);

        const children = readChildren(node);
        if (Array.isArray(children)) pushReversed(pending, children);
    }

    return result;
}

/** Pushes the items last first, so popping reads them first first. */
function pushReversed<Item>(pending: Item[], items: readonly Item[]): void {
    for (let index = items.length - 1; index >= 0; index -= 1) {
        pending.push(items[index] as Item);
    }
}
