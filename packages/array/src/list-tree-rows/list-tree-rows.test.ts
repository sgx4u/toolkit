import { describe, expect, it } from "vitest";
import { listTreeRows } from "./list-tree-rows.js";

type Node = { id: number; children?: Node[] };

describe("listTreeRows", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }],
        },
        { id: 5, children: [] },
    ];

    it("lists every row with its place when all are open", () => {
        const rows = listTreeRows(forest);

        expect(
            rows.map((row) => [
                row.node.id,
                row.depth,
                row.parent?.id,
                row.index,
                row.siblingCount,
                row.hasChildren,
            ]),
        ).toEqual([
            [1, 0, undefined, 0, 2, true],
            [2, 1, 1, 0, 2, true],
            [3, 2, 2, 0, 1, false],
            [4, 1, 1, 1, 2, false],
            [5, 0, undefined, 1, 2, false],
        ]);
        expect(rows[0]?.node).toBe(forest[0]);
    });

    it("leaves out the rows under a closed node", () => {
        const open = new Set([1]);
        const rows = listTreeRows({
            array: forest,
            isExpanded: (node) => open.has(node.id),
        });

        expect(rows.map((row) => row.node.id)).toEqual([1, 2, 4, 5]);
    });

    it("asks only about nodes with children, with the position", () => {
        const asked: [number, number][] = [];
        listTreeRows({
            array: forest,
            isExpanded: (node, { depth }) => {
                asked.push([node.id, depth]);

                return true;
            },
        });

        expect(asked).toEqual([
            [1, 0],
            [2, 1],
        ]);
    });

    it("reads children with childrenKey and gives [] for no nodes", () => {
        expect(
            listTreeRows({
                array: [{ id: 1, items: [{ id: 2 }] }],
                childrenKey: "items",
            }),
        ).toHaveLength(2);
        expect(listTreeRows([])).toEqual([]);
    });

    it("lists a tree 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const rows = listTreeRows(array);

        expect(rows).toHaveLength(100_000);
        expect(rows[99_999]?.depth).toBe(99_999);
    });
});
