import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { insertTreeNode } from "./insert-tree-node.js";

type Node = { id: number; children?: Node[] };

const forest: Node[] = [{ id: 1, children: [{ id: 2 }, { id: 3 }] }];

/** Ids of the children of the first root. */
function childIds(result: Node[] | undefined): number[] | undefined {
    return result?.[0]?.children?.map((node) => node.id);
}

describe("insertTreeNode", () => {
    it("adds a reply last, without mutating the input", () => {
        const node: Node = { id: 9 };
        const copy = structuredClone(forest);
        const result = insertTreeNode({
            array: forest,
            node,
            parent: (item) => item.id === 1,
        });

        expect(childIds(result)).toEqual([2, 3, 9]);
        expect(forest).toEqual(copy);
        expect(node).toEqual({ id: 9 });
    });

    it.each([
        [0, [9, 2, 3]],
        [1, [2, 9, 3]],
        [1.9, [2, 9, 3]],
        [-4, [9, 2, 3]],
        [99, [2, 3, 9]],
        [Number.NaN, [9, 2, 3]],
    ])("places the node at index %s", (index, expected) => {
        const result = insertTreeNode({
            array: forest,
            node: { id: 9 },
            parent: (item) => item.id === 1,
            index,
        });

        expect(childIds(result)).toEqual(expected);
    });

    it("adds a root", () => {
        const result = insertTreeNode({
            array: forest,
            node: { id: 9 },
            parent: null,
            index: 0,
        });

        expect(result?.map((node) => node.id)).toEqual([9, 1]);
        expect(
            insertTreeNode({ array: [], node: { id: 9 }, parent: null }),
        ).toEqual([{ id: 9, children: [] }]);
    });

    it("copies the branch of the added node", () => {
        const node: Node = { id: 9, children: [{ id: 10 }] };
        const result = insertTreeNode({
            array: forest,
            node,
            parent: (_item, { depth }) => depth === 1,
        });
        const added = result?.[0]?.children?.[0]?.children?.[0];

        expect(added).toEqual({ id: 9, children: [{ id: 10, children: [] }] });
        expect(added?.children?.[0]).not.toBe(node.children?.[0]);
    });

    it("gives undefined when no parent matches", () => {
        expect(
            insertTreeNode({
                array: forest,
                node: { id: 9 },
                parent: () => false,
            }),
        ).toBeUndefined();
    });

    it("reads children with getChildren", () => {
        type Nested = { id: number; kids?: Nested[] };
        const array: Nested[] = [{ id: 1, kids: [{ id: 2 }] }];

        expect(
            insertTreeNode({
                array,
                node: { id: 3 },
                parent: (node) => node.id === 2,
                getChildren: (node) => node.kids,
                childrenKey: "kids",
            }),
        ).toEqual([{ id: 1, kids: [{ id: 2, kids: [{ id: 3, kids: [] }] }] }]);
    });

    it("adds under the deepest of 100,000 levels without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = insertTreeNode({
            array,
            node: { id: -1 },
            parent: (item) => item.id === 99_999,
        });

        expect(flattenTree(result ?? [])).toHaveLength(100_001);
    });
});
