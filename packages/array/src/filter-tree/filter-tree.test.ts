import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { filterTree } from "./filter-tree.js";

type Node = { id: number; children?: Node[] };

/** Lists ids of a forest. */
function ids(nodes: readonly Node[]): number[] {
    return flattenTree(nodes).map((node) => node.id);
}

describe("filterTree", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }, { id: 4 }] }, { id: 5 }],
        },
        { id: 6, children: [{ id: 7 }] },
    ];

    it("keeps a match and its ancestors", () => {
        const result = filterTree({
            array: forest,
            predicate: (node) => node.id === 3,
        });

        expect(ids(result)).toEqual([1, 2, 3]);
    });

    it("gives the predicate the position of the node", () => {
        const result = filterTree({
            array: forest,
            predicate: (_node, { depth, parent, index }) =>
                depth === 2 && parent?.id === 2 && index === 1,
        });

        expect(ids(result)).toEqual([1, 2, 4]);
    });

    it("drops descendants of a match that do not match", () => {
        const result = filterTree({
            array: forest,
            predicate: (node) => node.id === 2,
        });

        expect(ids(result)).toEqual([1, 2]);
    });

    it("keeps every descendant of a match when asked", () => {
        const result = filterTree({
            array: forest,
            predicate: (node) => node.id === 2,
            keepDescendants: true,
        });

        expect(ids(result)).toEqual([1, 2, 3, 4]);
    });

    it("copies nodes and does not mutate the input", () => {
        const copy = structuredClone(forest);
        const result = filterTree({
            array: forest,
            predicate: (node) => node.id === 3,
        });

        expect(forest).toEqual(copy);
        expect(result[0]).not.toBe(forest[0]);
        expect(result[0]?.children?.[0]).not.toBe(forest[0]?.children?.[0]);
    });

    it("returns an empty array when nothing matches", () => {
        expect(filterTree({ array: forest, predicate: () => false })).toEqual(
            [],
        );
        expect(filterTree({ array: [], predicate: () => true })).toEqual([]);
    });

    it("filters a tree 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = filterTree({
            array,
            predicate: (node) => node.id === 99_999,
        });

        expect(ids(result)).toHaveLength(100_000);
        expect(flattenTree(result)[99_999]?.id).toBe(99_999);
    });

    it("treats a node whose children are missing or not an array as a leaf", () => {
        const array = [{ id: 1 }, { id: 2, children: "none" }];

        expect(filterTree({ array, predicate: () => true })).toEqual([
            { id: 1, children: [] },
            { id: 2, children: [] },
        ]);
    });

    it("reads and writes the children under childrenKey", () => {
        const array = [{ id: 1, items: [{ id: 2 }, { id: 3 }] }];

        expect(
            filterTree({
                array,
                childrenKey: "items",
                predicate: (node) => node.id === 3,
            }),
        ).toEqual([{ id: 1, items: [{ id: 3, items: [] }] }]);
    });

    it("reads the children with getChildren", () => {
        type NodeType = { id: number; nested?: { list: NodeType[] } };
        const array: NodeType[] = [
            { id: 1, nested: { list: [{ id: 2 }, { id: 3 }] } },
        ];

        expect(
            filterTree({
                array,
                getChildren: (node) => node.nested?.list,
                predicate: (node) => node.id === 3,
            }),
        ).toMatchObject([{ id: 1, children: [{ id: 3, children: [] }] }]);
    });
});
