import type {
    BuildTreeArgumentsType,
    BuildTreeNodeType,
} from "./build-tree.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { copyNode } from "../utils/fold.util.js";

/**
 * Builds a forest from flat items that each name an id and a parent id.
 *
 * Each item becomes a new node with a children array. Siblings keep their
 * input order, and a parent may come after its child. An item whose parent id
 * is `null` or `undefined`, or whose parent id matches no item, is a root.
 * A number and its text match, so a parent id `"1"` from a form or a CSV file
 * finds the id `1`, and the other way round. An exact match comes first, and
 * only the usual text of a number counts: `"01"` does not find `1`.
 * When two items share an id, a child of that id attaches to the first of
 * them, and every item still appears once. When parent ids form a cycle, each
 * item on the cycle is a root, and an item that only leads into the cycle
 * stays under its parent, so no item is dropped. An empty array gives `[]`. A
 * bare array is the same as `{ array }`. The depth of the forest is not
 * limited by the call stack. The input is not mutated.
 *
 * @returns The roots of the forest, in input order.
 * @example
 * buildTree([
 *     { id: 1, parentId: null },
 *     { id: 2, parentId: 1 },
 *     { id: 3, parentId: null },
 * ])
 * // [{ id: 1, parentId: null, children: [{ id: 2, parentId: 1, children: [] }] }, { id: 3, parentId: null, children: [] }]
 * buildTree([{ id: 1 }, { id: 2, parentId: "1" }])
 * // [{ id: 1, children: [{ id: 2, parentId: "1", children: [] }] }]
 * @see {@link flattenTree} Lists every node of a forest in depth-first pre-order.
 * @see {@link filterTree} Keeps matching nodes of a forest and their ancestors.
 * @see {@link findTreePath} Returns the path to the first matching node.
 * @see {@link mapTree} Maps every node and keeps the same shape.
 * @see {@link buildTreeFromPaths} Builds a forest from a list of paths.
 * @see {@link buildTreeFromDepths} Builds a forest from items that carry a depth.
 */
export function buildTree<Item>(
    array: readonly Item[],
): BuildTreeNodeType<Item>[];
export function buildTree<Item, ChildrenKey extends string = "children">(
    buildTreeArguments: BuildTreeArgumentsType<Item, ChildrenKey>,
): BuildTreeNodeType<Item, NoInfer<ChildrenKey>>[];
export function buildTree<Item, ChildrenKey extends string = "children">(
    input: readonly Item[] | BuildTreeArgumentsType<Item, ChildrenKey>,
): BuildTreeNodeType<Item, ChildrenKey>[] {
    const {
        array,
        idKey = "id",
        parentIdKey = "parentId",
        childrenKey = "children" as ChildrenKey,
        getId = (item: Item): unknown =>
            (item as Record<string, unknown>)[idKey],
        getParentId = (item: Item): unknown =>
            (item as Record<string, unknown>)[parentIdKey],
    } = readArrayArguments<BuildTreeArgumentsType<Item, ChildrenKey>>(input);

    const nodes: BuildTreeNodeType<Item, ChildrenKey>[] = [];
    const indexById = new Map<unknown, number>();
    const parentOf: number[] = [];

    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        nodes.push(copyNode(item, childrenKey, []));
        const id = getId(item);
        if (!indexById.has(id)) indexById.set(id, index);
    }

    for (let index = 0; index < array.length; index += 1) {
        parentOf.push(
            readParentIndex(getParentId(array[index] as Item), indexById),
        );
    }

    const onCycle = markCycleItems(parentOf);
    const roots: BuildTreeNodeType<Item, ChildrenKey>[] = [];
    for (let index = 0; index < nodes.length; index += 1) {
        const node = nodes[index] as BuildTreeNodeType<Item, ChildrenKey>;
        const parentIndex = parentOf[index] as number;
        if (parentIndex < 0 || onCycle[index] === 1) {
            roots.push(node);
        } else {
            (nodes[parentIndex] as Record<string, unknown[]>)[
                childrenKey
            ]!.push(node);
        }
    }

    return roots;
}

/** Index of the first item with `parentId`, or `-1` when there is no parent. */
function readParentIndex(
    parentId: unknown,
    indexById: Map<unknown, number>,
): number {
    if (parentId === null || parentId === undefined) return -1;

    const exact = indexById.get(parentId);
    if (exact !== undefined) return exact;

    const other = toOtherType(parentId);

    return other === undefined ? -1 : (indexById.get(other) ?? -1);
}

/** Marks every item that is its own ancestor, without recursion. */
function markCycleItems(parentOf: readonly number[]): Uint8Array {
    const state = new Uint8Array(parentOf.length);
    const onCycle = new Uint8Array(parentOf.length);
    for (let start = 0; start < parentOf.length; start += 1) {
        if (state[start] !== 0) continue;

        const path: number[] = [];
        let current = start;
        while (current >= 0 && state[current] === 0) {
            state[current] = 1;
            path.push(current);
            current = parentOf[current] as number;
        }

        if (current >= 0 && state[current] === 1) {
            let marking = false;
            for (const node of path) {
                if (node === current) marking = true;
                if (marking) onCycle[node] = 1;
            }
        }

        for (const node of path) state[node] = 2;
    }

    return onCycle;
}

/**
 * Turns a number into its text, and the usual text of a number into that
 * number. Any other value gives `undefined`.
 */
function toOtherType(id: unknown): unknown {
    if (typeof id === "number") return String(id);
    if (typeof id !== "string" || String(Number(id)) !== id) return undefined;

    return Number(id);
}
