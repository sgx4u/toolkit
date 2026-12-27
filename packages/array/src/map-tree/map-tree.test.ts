import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { mapTree } from "./map-tree.js";

type Node = { id: number; children?: Node[] };

/** Lists ids of a forest. */
function ids(nodes: readonly Node[]): number[] {
    return flattenTree(nodes).map((node) => node.id);
}

describe("mapTree", () => {
    const forest: Node[] = [
        {
            id: 1,
            children: [{ id: 2, children: [{ id: 3 }, { id: 4 }] }, { id: 5 }],
        },
        { id: 6, children: [{ id: 7 }] },
    ];

    it("maps every node and keeps the shape", () => {
        const result = mapTree({
            array: forest,
            mapper: (node): Node => ({ id: node.id * 10 }),
        });

        expect(ids(result)).toEqual([10, 20, 30, 40, 50, 60, 70]);
        expect(result[0]?.children?.[0]?.children?.[0]).toEqual({
            id: 30,
            children: [],
        });
    });

    it("copies nodes and does not mutate the input", () => {
        const copy = structuredClone(forest);
        const result = mapTree({
            array: forest,
            mapper: (node): Node => ({ id: node.id }),
        });

        expect(forest).toEqual(copy);
        expect(result[0]).not.toBe(forest[0]);
        expect(result[0]?.children?.[0]).not.toBe(forest[0]?.children?.[0]);
    });

    it("returns an empty array for an empty forest", () => {
        expect(mapTree({ array: [], mapper: (node: Node) => node })).toEqual(
            [],
        );
    });

    it("maps a tree 100,000 levels deep without overflowing the stack", () => {
        let root: Node = { id: 0 };
        const array = [root];
        for (let id = 1; id < 100_000; id += 1) {
            const child: Node = { id };
            root.children = [child];
            root = child;
        }

        const result = mapTree({
            array,
            mapper: (node): Node => ({ id: node.id }),
        });

        expect(flattenTree(result)).toHaveLength(100_000);
        expect(flattenTree(result)[99_999]?.id).toBe(99_999);
    });

    it("treats a node whose children are missing or not an array as a leaf", () => {
        const array = [{ id: 1 }, { id: 2, children: "none" }];

        expect(
            mapTree({
                array,
                mapper: (node) => ({ id: node.id }),
            }),
        ).toEqual([
            { id: 1, children: [] },
            { id: 2, children: [] },
        ]);
    });

    it("reads and writes the children under childrenKey", () => {
        const array = [{ id: 1, items: [{ id: 2 }, { id: 3 }] }];

        expect(
            mapTree({
                array,
                childrenKey: "items",
                mapper: (node) => ({ id: node.id }),
            }),
        ).toEqual([
            {
                id: 1,
                items: [
                    { id: 2, items: [] },
                    { id: 3, items: [] },
                ],
            },
        ]);
    });

    it("reads the children with getChildren", () => {
        type NodeType = { id: number; nested?: { list: NodeType[] } };
        const array: NodeType[] = [
            { id: 1, nested: { list: [{ id: 2 }, { id: 3 }] } },
        ];

        expect(
            mapTree({
                array,
                getChildren: (node) => node.nested?.list,
                mapper: (node) => ({ id: node.id }),
            }),
        ).toMatchObject([
            {
                id: 1,
                children: [
                    { id: 2, children: [] },
                    { id: 3, children: [] },
                ],
            },
        ]);
    });

    it("gives the mapper the position of the node", () => {
        const labels: string[] = [];
        mapTree({
            array: forest,
            mapper: (node, { depth, parent, index }) => {
                labels.push(
                    `${node.id}:${depth}:${parent?.id ?? "-"}:${index}`,
                );

                return node;
            },
        });

        expect(labels.slice(0, 4)).toEqual([
            "1:0:-:0",
            "2:1:1:0",
            "3:2:2:0",
            "4:2:2:1",
        ]);
    });

    it("calls the mapper with the node", () => {
        const seen: number[] = [];
        mapTree({
            array: forest,
            mapper: (node) => {
                seen.push(node.id);

                return { id: node.id };
            },
        });

        expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it("does not take a mapper that returns text or a number", () => {
        // @ts-expect-error a node has to be an object to hold children
        mapTree({ array: forest, mapper: (node: Node) => String(node.id) });
        // @ts-expect-error a node has to be an object to hold children
        mapTree({ array: forest, mapper: (node: Node) => node.id });
    });

    it("types the children of the result under the key", () => {
        const array = [{ id: 1, children: [{ id: 2 }] }];
        const items = [{ id: 1, items: [{ id: 2 }] }];
        const mapper = (node: { id: number }) => ({ label: node.id });
        const unknownKey: string = "items";

        const plain = mapTree({ array, mapper });
        const named = mapTree({ array: items, mapper, childrenKey: "items" });
        const wide = mapTree({
            array: items,
            mapper,
            childrenKey: unknownKey,
        });

        expect(plain[0]?.children[0]?.label).toBe(2);
        expect(named[0]?.items[0]?.label).toBe(2);
        // @ts-expect-error a key that is not a literal cannot be named
        expect(wide[0]?.items).toHaveLength(1);
    });

    it("types each child as what the mapper returns for a copy of a node", () => {
        const array: Node[] = [{ id: 1, children: [{ id: 2 }] }];

        const result = mapTree({
            array,
            mapper: (node) => ({ ...node, label: `#${node.id}` }),
        });

        expect(result[0]?.children.map((child) => child.label)).toEqual(["#2"]);
    });
});
