import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { findTreePath } from "./find-tree-path.js";

type Node = { id: number; children?: Node[]; kids?: Node[] };

/** Lists the ids of a path. */
function ids(path: readonly Node[] | undefined): number[] | undefined {
    return path?.map((node) => node.id);
}

/** Depth-first path from a recursive walk, used as a slow oracle. */
function brutePath(
    nodes: readonly Node[],
    predicate: (node: Node) => boolean,
    trail: Node[] = [],
): Node[] | undefined {
    for (const node of nodes) {
        const path = [...trail, node];
        if (predicate(node)) return path;
        const nested = brutePath(node.children ?? [], predicate, path);
        if (nested !== undefined) return nested;
    }

    return undefined;
}

describe("findTreePath", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }, { id: 4 }] }, { id: 5 }],
        },
        { id: 6, children: [{ id: 7 }] },
    ];

    it("returns the path to the first match in pre-order", () => {
        expect(
            ids(
                findTreePath({
                    array: forest,
                    predicate: (node) => node.id === 4,
                }),
            ),
        ).toEqual([1, 2, 4]);
    });

    it("returns the same node objects", () => {
        const path = findTreePath({
            array: forest,
            predicate: (node) => node.id === 1,
        });

        expect(path?.[0]).toBe(forest[0]);
    });

    it("returns undefined when nothing matches", () => {
        expect(
            findTreePath({ array: forest, predicate: () => false }),
        ).toBeUndefined();
        expect(
            findTreePath({ array: [], predicate: () => true }),
        ).toBeUndefined();
    });

    it("reads children from childrenKey", () => {
        const array: Node[] = [{ id: 1, kids: [{ id: 2 }] }];

        expect(
            ids(
                findTreePath({
                    array,
                    childrenKey: "kids",
                    predicate: (node) => node.id === 2,
                }),
            ),
        ).toEqual([1, 2]);
    });

    it("lets getChildren win over childrenKey", () => {
        const array: Node[] = [
            { id: 1, children: [{ id: 2 }], kids: [{ id: 3 }] },
        ];

        expect(
            ids(
                findTreePath({
                    array,
                    childrenKey: "children",
                    getChildren: (node) => node.kids,
                    predicate: (node) => node.id === 3,
                }),
            ),
        ).toEqual([1, 3]);
    });

    it("treats missing or non-array children as a leaf", () => {
        const array = [
            { id: 1, children: undefined },
            { id: 2, children: "text" },
        ] as unknown as Node[];

        expect(
            ids(findTreePath({ array, predicate: (node) => node.id === 2 })),
        ).toEqual([2]);
    });

    it("walks a tree 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const path = findTreePath({
            array,
            predicate: (node) => node.id === 99_999,
        });

        expect(path).toHaveLength(100_000);
        expect(path?.[99_999]?.id).toBe(99_999);
    });

    it("does not mutate the input", () => {
        const copy = structuredClone(forest);
        findTreePath({ array: forest, predicate: (node) => node.id === 3 });

        expect(forest).toEqual(copy);
    });

    it("agrees with a recursive walk and with flattenTree", () => {
        for (const id of [1, 3, 5, 7, 9]) {
            const predicate = (node: Node): boolean => node.id === id;
            const path = findTreePath({ array: forest, predicate });
            const expected = brutePath(forest, predicate);
            const first = flattenTree(forest).find(predicate);

            expect(ids(path)).toEqual(ids(expected));
            expect(path?.at(-1)).toBe(first);
        }
    });

    it("gives the predicate the position of the node", () => {
        const path = findTreePath({
            array: [{ id: 1, children: [{ id: 2 }, { id: 3 }] }],
            predicate: (_node, { depth, parent, index }) =>
                depth === 1 && parent?.id === 1 && index === 1,
        });

        expect(path?.map((node) => node.id)).toEqual([1, 3]);
    });
});
