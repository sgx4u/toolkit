import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { removeTreeNodes } from "./remove-tree-nodes.js";

type Node = { id: number; children?: Node[] };

/** Lists ids of a forest. */
function ids(nodes: readonly Node[]): number[] {
    return flattenTree(nodes).map((node) => node.id);
}

describe("removeTreeNodes", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }],
        },
        { id: 5 },
    ];

    it("removes a match with its descendants and does not mutate", () => {
        const copy = structuredClone(forest);
        const result = removeTreeNodes({
            array: forest,
            predicate: (node) => node.id === 2,
        });

        expect(ids(result)).toEqual([1, 4, 5]);
        expect(forest).toEqual(copy);
        expect(result[1]).not.toBe(forest[1]);
    });

    it("does not call the predicate under a match", () => {
        const seen: number[] = [];
        removeTreeNodes({
            array: forest,
            predicate: (node) => {
                seen.push(node.id);

                return node.id === 2;
            },
        });

        expect(seen).toEqual([1, 2, 4, 5]);
    });

    it("gives the position of the node", () => {
        const result = removeTreeNodes({
            array: forest,
            predicate: (_node, { depth, parent, index }) =>
                depth === 1 && parent?.id === 1 && index === 1,
        });

        expect(ids(result)).toEqual([1, 2, 3, 5]);
    });

    it("copies everything on no match and gives [] when all roots match", () => {
        expect(
            ids(removeTreeNodes({ array: forest, predicate: () => false })),
        ).toEqual([1, 2, 3, 4, 5]);
        expect(
            removeTreeNodes({ array: forest, predicate: () => true }),
        ).toEqual([]);
    });

    it("works under another children property", () => {
        expect(
            removeTreeNodes({
                array: [{ id: 1, items: [{ id: 2 }] }],
                childrenKey: "items",
                predicate: (node) => node.id === 2,
            }),
        ).toEqual([{ id: 1, items: [] }]);
    });

    it("handles 100,000 levels", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = removeTreeNodes({
            array,
            predicate: (node) => node.id === 99_999,
        });

        expect(flattenTree(result)).toHaveLength(99_999);
    });
});
