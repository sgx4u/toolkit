import type { MapTreeArgumentsType, MapTreeNodeType } from "./map-tree.type.js";
import { createChildrenReader } from "../utils/children.util.js";
import { copyNode, foldForest } from "../utils/fold.util.js";
import { readPosition, walkForest } from "../utils/walk.util.js";

/**
 * Maps every node of a forest and keeps the same shape.
 *
 * Each node of the result is a shallow copy of what `mapper` returned, with a
 * new children array, so the input nodes are not mutated and are not the
 * objects in the result. Siblings keep their order. A node whose children are
 * missing or not an array is a leaf. An empty forest gives `[]`. The walk uses
 * its own stack, so a tree of 100,000 levels does not overflow the call stack.
 * A forest that contains itself is not detected, so the walk does not end.
 * `mapper` returns an object, which can hold the children. The result type has
 * them under `childrenKey`; with type arguments written out, name that key as
 * the third one.
 *
 * @example
 * mapTree({
 *     array: [{ id: 1, children: [{ id: 2 }] }],
 *     mapper: (node) => ({ id: node.id * 10 }),
 * })
 * // [{ id: 10, children: [{ id: 20, children: [] }] }]
 * @see {@link filterTree} Keeps matching nodes and their ancestors.
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 * @see {@link findTreePath} Returns the path to the first matching node.
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link aggregateTree} Computes values from the leaves up.
 */
export function mapTree<
    Item,
    Result extends object,
    Key extends string = "children",
>({
    array,
    mapper,
    childrenKey = "children" as Key,
    getChildren,
}: MapTreeArgumentsType<Item, Result, Key>): MapTreeNodeType<Result, Key>[] {
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
    );
    const mapped = entries.map((entry) =>
        mapper(entry.node, readPosition(entry)),
    );

    return foldForest<Item, MapTreeNodeType<Result, Key>>(
        entries,
        (_entry, children, entryIndex) =>
            copyNode(mapped[entryIndex], childrenKey, children),
    );
}
