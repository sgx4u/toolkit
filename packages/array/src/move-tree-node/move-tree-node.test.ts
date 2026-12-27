import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { moveTreeNode } from "./move-tree-node.js";

type Node = { id: number; children?: Node[] };

const forest: Node[] = [
    {
        id: 1,
        children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }, { id: 5 }],
    },
    { id: 6 },
];

/** Moves one id under another id, or to the roots. */
function move(
    source: number,
    parent: number | null,
    index?: number,
): Node[] | undefined {
    return moveTreeNode({
        array: forest,
        source: (node) => node.id === source,
        parent: parent === null ? null : (node) => node.id === parent,
        ...(index === undefined ? {} : { index }),
    });
}

/** Lists ids of a forest. */
function ids(nodes: Node[] | undefined): number[] {
    return flattenTree(nodes ?? []).map((node) => node.id);
}

describe("moveTreeNode", () => {
    it("moves a branch under a later node without mutating", () => {
        const copy = structuredClone(forest);
        const result = move(2, 6);

        expect(ids(result)).toEqual([1, 4, 5, 6, 2, 3]);
        expect(forest).toEqual(copy);
    });

    it("moves a later node under an earlier one", () => {
        expect(ids(move(6, 3))).toEqual([1, 2, 3, 6, 4, 5]);
    });

    it("counts the index after the node is taken out", () => {
        expect(ids(move(2, 1, 1))).toEqual([1, 4, 2, 3, 5, 6]);
        expect(ids(move(5, 1, 0))).toEqual([1, 5, 2, 3, 4, 6]);
    });

    it("makes a node a root", () => {
        expect(move(3, null, 0)?.map((node) => node.id)).toEqual([3, 1, 6]);
    });

    it("gives undefined for a move into its own branch", () => {
        expect(move(2, 2)).toBeUndefined();
        expect(move(1, 3)).toBeUndefined();
    });

    it("gives undefined when a predicate matches nothing", () => {
        expect(move(99, 1)).toBeUndefined();
        expect(move(2, 99)).toBeUndefined();
    });

    it("gives both predicates the position", () => {
        const result = moveTreeNode({
            array: forest,
            source: (_node, { depth }) => depth === 2,
            parent: (_node, { depth, index }) => depth === 0 && index === 1,
        });

        expect(ids(result)).toEqual([1, 2, 4, 5, 6, 3]);
    });

    it("moves a branch 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = moveTreeNode({
            array,
            source: (node) => node.id === 1,
            parent: null,
        });

        expect(ids(result)).toHaveLength(100_000);
        expect(result?.map((node) => node.id)).toEqual([0, 1]);
    });

    it.each([
        [-1, [1, 2, 3]],
        [Number.NaN, [1, 2, 3]],
        [1.9, [2, 1, 3]],
        [99, [2, 3, 1]],
    ])("reads the index %d as insertTreeNode does", (index, expected) => {
        const result = moveTreeNode({
            array: [{ id: 2 }, { id: 3, children: [{ id: 1 }] }],
            source: (node) => node.id === 1,
            parent: null,
            index,
        });
        expect(result?.map((node) => node.id)).toEqual(expected);
    });
});
