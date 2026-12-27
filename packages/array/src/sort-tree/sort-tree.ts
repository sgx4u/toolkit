import type { SortTreeArgumentsType } from "./sort-tree.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyNode, foldForest } from "../utils/fold.util.js";
import { walkForest } from "../utils/walk.util.js";

/** A node of the input with its sorted copy. */
type SortedType<Item> = { node: Item; copy: Item };

/**
 * Returns a copy of a forest with the siblings of every level sorted.
 *
 * The roots are sorted, and so are the children of each node. A node stays
 * under its parent. Siblings that compare as equal keep their order. Every
 * node of the result is a shallow copy with a new children array, so the input
 * is not mutated. An empty forest gives `[]`. The walk uses its own stack, so
 * depth is not limited by the call stack. A forest that contains itself is not
 * detected, so the walk does not end.
 *
 * @example
 * sortTree({
 *     array: [{ name: "b" }, { name: "a", children: [{ name: "d" }, { name: "c" }] }],
 *     comparator: (first, second) => first.name.localeCompare(second.name),
 * })
 * // [{ name: "a", children: [{ name: "c", children: [] }, { name: "d", children: [] }] }, { name: "b", children: [] }]
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link listTreeRows} Lists the rows a tree view shows.
 */
export function sortTree<Item>({
    array,
    comparator,
    childrenKey = "children",
    getChildren,
}: SortTreeArgumentsType<Item>): Item[] {
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
    );
    const roots = foldForest<Item, SortedType<Item>>(
        entries,
        (entry, children) => ({
            node: entry.node,
            copy: copyNode(
                entry.node,
                childrenKey,
                sortSiblings(children, comparator),
            ),
        }),
    );

    return sortSiblings(roots, comparator);
}

/** Sorts siblings by their input nodes and returns their copies. */
function sortSiblings<Item>(
    siblings: SortedType<Item>[],
    comparator: (first: Item, second: Item) => number,
): Item[] {
    return siblings
        .sort((first, second) => comparator(first.node, second.node))
        .map((sibling) => sibling.copy);
}
