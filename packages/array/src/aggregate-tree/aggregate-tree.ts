import type {
    AggregateTreeArgumentsType,
    AggregateTreeNodeType,
} from "./aggregate-tree.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { foldForest } from "../utils/fold.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";

/**
 * Computes a value for every node of a forest from the values of its children,
 * from the leaves up.
 *
 * Use it for folder sizes, product counts per category, totals in an
 * organisation chart, or the half-checked state of a parent checkbox. Each
 * node of the result holds the input node, its value and its children. An
 * empty forest gives `[]`. TypeScript cannot infer the value type from an
 * `aggregator` whose parameter has no type, so name it, as in the example. The
 * walk uses its own stack, so depth is not limited by the call stack. A forest
 * that contains itself is not detected, so the walk does not end. The input is
 * not mutated.
 *
 * @example
 * aggregateTree<{ size?: number; children?: { size: number }[] }, number>({
 *     array: [{ children: [{ size: 2 }, { size: 3 }] }],
 *     aggregator: ({ node, childResults }) =>
 *         childResults.reduce((total, size) => total + size, node.size ?? 0),
 * })[0]?.value
 * // 5
 * @see {@link mapTree} Maps every node and keeps the same shape.
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 */
export function aggregateTree<Item, Value>({
    array,
    aggregator,
    childrenKey = "children",
    getChildren,
}: AggregateTreeArgumentsType<Item, Value>): AggregateTreeNodeType<
    Item,
    Value
>[] {
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
    );

    return foldForest<Item, AggregateTreeNodeType<Item, Value>>(
        entries,
        (entry, children) => ({
            node: entry.node,
            value: aggregator({
                node: entry.node,
                childResults: children.map((child) => child.value),
                ...readPosition(entry),
            }),
            children,
        }),
    );
}
