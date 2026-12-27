import type { BuildTreeFromDepthsArgumentsType } from "./build-tree-from-depths.type.js";
import type { BuildTreeNodeType } from "../build-tree/build-tree.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { copyNode } from "../utils/fold.util.js";

/**
 * Builds a forest from items in display order that each carry a depth.
 *
 * Use it for a table of contents made from headings with a level, for rows
 * imported with an indent or level column, or to save a tree view that edits
 * a flat list of rows with depths. Each item goes under the nearest earlier
 * item with a smaller depth, and is a root when there is none. Depths are only
 * compared, so they can start at any number, be negative or be indent widths,
 * and a skipped level adds no node. Each item becomes a new node with its own
 * children array, which replaces a children property of the item. Roots and
 * siblings keep their input order, and no item is dropped. An empty array
 * gives `[]`. A bare array is the same as `{ array }`. The depth of the forest
 * is not limited by the call stack. The input is not mutated.
 *
 * @returns The roots of the forest, in input order.
 * @example
 * buildTreeFromDepths([{ depth: 0 }, { depth: 1 }, { depth: 0 }])
 * // [{ depth: 0, children: [{ depth: 1, children: [] }] }, { depth: 0, children: [] }]
 * buildTreeFromDepths({ array: [{ level: 2 }, { level: 4 }], depthKey: "level" })
 * // [{ level: 2, children: [{ level: 4, children: [] }] }]
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link listTreeRows} Lists the rows of a forest with their depth, the other way round.
 */
export function buildTreeFromDepths<Item>(
    array: readonly Item[],
): BuildTreeNodeType<Item>[];
export function buildTreeFromDepths<
    Item,
    ChildrenKey extends string = "children",
>(
    buildTreeFromDepthsArguments: BuildTreeFromDepthsArgumentsType<
        Item,
        ChildrenKey
    >,
): BuildTreeNodeType<Item, NoInfer<ChildrenKey>>[];
export function buildTreeFromDepths<
    Item,
    ChildrenKey extends string = "children",
>(
    input:
        readonly Item[] | BuildTreeFromDepthsArgumentsType<Item, ChildrenKey>,
): BuildTreeNodeType<Item, ChildrenKey>[] {
    const {
        array,
        depthKey = "depth",
        childrenKey = "children" as ChildrenKey,
        getDepth = (item: Item): number =>
            toDepth((item as Record<string, unknown>)[depthKey]),
    } = readArrayArguments<BuildTreeFromDepthsArgumentsType<Item, ChildrenKey>>(
        input,
    );

    type Node = BuildTreeNodeType<Item, ChildrenKey>;
    const roots: Node[] = [];
    const open: { depth: number; children: Node[] }[] = [];
    for (const item of array) {
        const depth = getDepth(item);
        // Negated, so that a `NaN` on either side closes the ancestor.
        while (open.length > 0 && !(open[open.length - 1]!.depth < depth)) {
            open.pop();
        }

        const children: Node[] = [];
        const siblings = open[open.length - 1]?.children ?? roots;
        siblings.push(copyNode<Node>(item, childrenKey, children));
        open.push({ depth, children });
    }

    return roots;
}

/** The number a depth property holds, as itself or as text, or else `NaN`. */
function toDepth(value: unknown): number {
    if (typeof value === "number") return value;

    return typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
}
