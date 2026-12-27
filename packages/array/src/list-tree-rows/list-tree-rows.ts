import type {
    ListTreeRowsArgumentsType,
    ListTreeRowsRowType,
} from "./list-tree-rows.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { createChildrenReader } from "../utils/children.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";

/**
 * Lists the rows a tree view shows, in display order, each with its depth,
 * parent and place among its siblings.
 *
 * Use it for a tree table, a virtual list, an indented `<select>`, or the
 * `aria-level`, `aria-posinset` and `aria-setsize` of a tree, which are
 * `depth + 1`, `index + 1` and `siblingCount`. A closed node has its own row,
 * and its descendants have none. A bare array is the same as `{ array }`. An
 * empty forest gives `[]`. The rows hold the input's own nodes. The walk uses
 * its own stack, so depth is not limited by the call stack. A forest that
 * contains itself is not detected, so the walk does not end.
 *
 * @example
 * listTreeRows([{ id: 1, children: [{ id: 2 }] }]).map((row) => [row.node.id, row.depth])
 * // [[1, 0], [2, 1]]
 * listTreeRows({ array: [{ id: 1, children: [{ id: 2 }] }], isExpanded: () => false })
 * // [{ node: { id: 1, children: [{ id: 2 }] }, depth: 0, parent: undefined, index: 0, siblingCount: 1, hasChildren: true }]
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 * @see {@link sortTree} Sorts the siblings of every level.
 * @see {@link buildTreeFromDepths} Builds a forest from rows with a depth, the other way round.
 */
export function listTreeRows<Item>(
    array: readonly Item[],
): ListTreeRowsRowType<Item>[];
export function listTreeRows<Item>(
    listTreeRowsArguments: ListTreeRowsArgumentsType<Item>,
): ListTreeRowsRowType<Item>[];
export function listTreeRows<Item>(
    input: readonly Item[] | ListTreeRowsArgumentsType<Item>,
): ListTreeRowsRowType<Item>[] {
    const {
        array,
        isExpanded,
        childrenKey = "children",
        getChildren,
    } = readArrayArguments<ListTreeRowsArgumentsType<Item>>(input);
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
        (entry) =>
            isExpanded === undefined ||
            entry.children.length === 0 ||
            isExpanded(entry.node, readPosition(entry))
                ? undefined
                : "skip",
    );

    return entries.map((entry) => ({
        node: entry.node,
        ...readPosition(entry),
        siblingCount: entry.siblingCount,
        hasChildren: entry.children.length > 0,
    }));
}
