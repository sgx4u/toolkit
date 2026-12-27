import { describe, expect, it } from "vitest";
import { flattenTree } from "./flatten-tree.js";

type Node = { id: number; children?: Node[]; kids?: Node[] };

/** Lists the ids of the nodes in order. */
function ids(nodes: readonly Node[]): number[] {
    return nodes.map((node) => node.id);
}

describe("flattenTree", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }],
        },
        { id: 5, children: [{ id: 6 }] },
    ];

    it("lists nodes in depth-first pre-order", () => {
        expect(ids(flattenTree(forest))).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("accepts an arguments object", () => {
        expect(ids(flattenTree({ array: forest }))).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("returns the same node objects", () => {
        expect(flattenTree(forest)[0]).toBe(forest[0]);
    });

    it("reads children from childrenKey", () => {
        const array: Node[] = [{ id: 1, kids: [{ id: 2 }] }];

        expect(ids(flattenTree({ array, childrenKey: "kids" }))).toEqual([
            1, 2,
        ]);
    });

    it("lets getChildren win over childrenKey", () => {
        const array: Node[] = [
            { id: 1, children: [{ id: 2 }], kids: [{ id: 3 }] },
        ];

        expect(
            ids(
                flattenTree({
                    array,
                    childrenKey: "children",
                    getChildren: (node) => node.kids,
                }),
            ),
        ).toEqual([1, 3]);
    });

    it("treats missing or non-array children as a leaf", () => {
        const array = [
            { id: 1, children: undefined },
            { id: 2, children: "text" },
            { id: 3, children: null },
        ] as unknown as Node[];

        expect(ids(flattenTree(array))).toEqual([1, 2, 3]);
    });

    it("returns an empty array for an empty forest", () => {
        expect(flattenTree([])).toEqual([]);
        expect(flattenTree({ array: [] })).toEqual([]);
    });

    it("lists a shared node once per place it appears", () => {
        const shared: Node = { id: 9 };
        const array: Node[] = [
            { id: 1, children: [shared] },
            { id: 2, children: [shared] },
        ];

        expect(ids(flattenTree(array))).toEqual([1, 9, 2, 9]);
    });

    it("walks a tree 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = flattenTree(array);

        expect(result).toHaveLength(100_000);
        expect(result[99_999]?.id).toBe(99_999);
    });

    it("walks a very wide level", () => {
        const array: Node[] = [
            {
                id: 0,
                children: Array.from({ length: 300_000 }, (_, id) => ({ id })),
            },
        ];

        expect(flattenTree(array)).toHaveLength(300_001);
    });

    it("does not mutate the input", () => {
        const copy = structuredClone(forest);
        flattenTree(forest);

        expect(forest).toEqual(copy);
    });
});
