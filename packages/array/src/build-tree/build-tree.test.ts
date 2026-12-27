import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { buildTree } from "./build-tree.js";
import type { BuildTreeNodeType } from "./build-tree.type.js";

type Item = {
    id: number;
    parentId: number | null;
    name?: string;
    key?: number;
    parent?: number | null;
    kids?: unknown;
};

/** Lists the ids of a forest in depth-first pre-order. */
function ids(nodes: readonly BuildTreeNodeType<Item>[]): number[] {
    return flattenTree(nodes).map((node) => node.id);
}

describe("buildTree", () => {
    const items: Item[] = [
        { id: 1, parentId: null, name: "root" },
        { id: 2, parentId: 1, name: "a" },
        { id: 3, parentId: 2, name: "b" },
        { id: 4, parentId: 1, name: "c" },
        { id: 5, parentId: null, name: "other" },
        { id: 6, parentId: 5, name: "d" },
    ];

    it("matches a number id with its text, and an exact match first", () => {
        const forest = buildTree([
            { id: 1, parentId: null },
            { id: "2", parentId: "1" },
            { id: 3, parentId: 2 },
        ]);

        expect(forest).toHaveLength(1);
        expect(forest[0]?.children[0]?.children[0]?.id).toBe(3);
        expect(
            buildTree([
                { id: 1, parentId: null },
                { id: "1", parentId: null },
                { id: 2, parentId: "1" },
            ])[1]?.children,
        ).toHaveLength(1);
    });

    it("keeps a root for a parent id that only looks like a number", () => {
        expect(buildTree([{ id: 1 }, { id: 2, parentId: "01" }])).toHaveLength(
            2,
        );
        expect(
            buildTree([{ name: "no id" }, { id: 2, parentId: "x" }]),
        ).toHaveLength(2);
    });

    it("finds a cycle through ids of mixed types", () => {
        expect(
            buildTree([
                { id: 1, parentId: "2" },
                { id: 2, parentId: "1" },
            ]),
        ).toHaveLength(2);
    });

    it("nests items under their parents", () => {
        const forest = buildTree(items);

        expect(forest).toHaveLength(2);
        expect(forest[0]?.id).toBe(1);
        expect(forest[0]?.children.map((node) => node.id)).toEqual([2, 4]);
        expect(forest[0]?.children[0]?.children.map((node) => node.id)).toEqual(
            [3],
        );
        expect(forest[1]?.id).toBe(5);
        expect(forest[1]?.children.map((node) => node.id)).toEqual([6]);
    });

    it("accepts an arguments object", () => {
        expect(ids(buildTree({ array: items }))).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("keeps sibling order from the input", () => {
        const array: Item[] = [
            { id: 1, parentId: null },
            { id: 3, parentId: 1 },
            { id: 2, parentId: 1 },
        ];

        expect(buildTree(array)[0]?.children.map((node) => node.id)).toEqual([
            3, 2,
        ]);
    });

    it("nests a child whose parent comes later in the input", () => {
        const array: Item[] = [
            { id: 2, parentId: 1 },
            { id: 1, parentId: null },
        ];
        const forest = buildTree(array);

        expect(forest).toHaveLength(1);
        expect(forest[0]?.id).toBe(1);
        expect(forest[0]?.children.map((node) => node.id)).toEqual([2]);
    });

    it("makes an item whose parent is missing a root", () => {
        const array: Item[] = [
            { id: 1, parentId: 99 },
            { id: 2, parentId: null },
        ];
        const forest = buildTree(array);

        expect(forest.map((node) => node.id)).toEqual([1, 2]);
        expect(forest[0]?.children).toEqual([]);
    });

    it("treats a null or undefined parent id as no parent", () => {
        const array = [
            { id: 1, parentId: null },
            { id: 2, parentId: undefined },
        ] as unknown as Item[];

        expect(buildTree(array).map((node) => node.id)).toEqual([1, 2]);
    });

    it("returns new node objects with a children array", () => {
        const forest = buildTree(items);

        expect(forest[0]).not.toBe(items[0]);
        expect(forest[0]?.name).toBe("root");
        expect(forest[0]?.children).toEqual(expect.any(Array));
        expect(items[0]).not.toHaveProperty("children");
    });

    it("reads ids from idKey and parentIdKey", () => {
        const array: Item[] = [
            { id: 0, parentId: null, key: 1, parent: null },
            { id: 0, parentId: null, key: 2, parent: 1 },
        ];

        expect(
            ids(
                buildTree({
                    array,
                    idKey: "key",
                    parentIdKey: "parent",
                }),
            ),
        ).toEqual([0, 0]);
        expect(
            buildTree({ array, idKey: "key", parentIdKey: "parent" })[0]
                ?.children,
        ).toHaveLength(1);
    });

    it("lets getters win over idKey and parentIdKey", () => {
        const array: Item[] = [
            { id: 9, parentId: 8, key: 1, parent: null },
            { id: 9, parentId: 8, key: 2, parent: 1 },
        ];

        const forest = buildTree({
            array,
            idKey: "id",
            parentIdKey: "parentId",
            getId: (item) => item.key,
            getParentId: (item) => item.parent,
        });

        expect(forest).toHaveLength(1);
        expect(forest[0]?.key).toBe(1);
        expect(forest[0]?.children).toHaveLength(1);
    });

    it("writes children under childrenKey", () => {
        const array: Item[] = [
            { id: 1, parentId: null },
            { id: 2, parentId: 1 },
        ];
        const forest = buildTree({ array, childrenKey: "kids" });

        expect(forest[0]?.kids).toHaveLength(1);
        expect(
            (forest[0]?.kids as BuildTreeNodeType<Item, "kids">[])[0]?.id,
        ).toBe(2);
    });

    it("returns an empty array for an empty input", () => {
        expect(buildTree([])).toEqual([]);
        expect(buildTree({ array: [] })).toEqual([]);
    });

    it("keeps every item when two items share an id, and parents attach to the first", () => {
        const array: Item[] = [
            { id: 1, parentId: null, name: "first" },
            { id: 2, parentId: 1, name: "child" },
            { id: 1, parentId: null, name: "second" },
        ];
        const forest = buildTree(array);

        expect(forest.map((node) => node.name)).toEqual(["first", "second"]);
        expect(forest[0]?.children.map((node) => node.name)).toEqual(["child"]);
        expect(forest[1]?.children).toEqual([]);
    });

    it("makes every item on a parent cycle a root and keeps the rest of the forest", () => {
        const array: Item[] = [
            { id: 1, parentId: 2, name: "a" },
            { id: 2, parentId: 1, name: "b" },
            { id: 3, parentId: 1, name: "child" },
            { id: 4, parentId: null, name: "root" },
        ];
        const forest = buildTree(array);

        expect(forest.map((node) => node.name)).toEqual(["a", "b", "root"]);
        expect(forest[0]?.children.map((node) => node.name)).toEqual(["child"]);
        expect(forest[1]?.children).toEqual([]);
        expect(flattenTree(forest)).toHaveLength(4);
    });

    it("keeps an item that leads into a cycle as a child of the cycle root", () => {
        const array: Item[] = [
            { id: 3, parentId: 1, name: "into" },
            { id: 1, parentId: 2, name: "a" },
            { id: 2, parentId: 1, name: "b" },
        ];
        const forest = buildTree(array);

        expect(forest.map((node) => node.name)).toEqual(["a", "b"]);
        expect(forest[0]?.children.map((node) => node.name)).toEqual(["into"]);
    });

    it("makes an item that is its own parent a root", () => {
        const array: Item[] = [{ id: 1, parentId: 1, name: "loop" }];
        const forest = buildTree(array);

        expect(forest).toHaveLength(1);
        expect(forest[0]?.children).toEqual([]);
    });

    it("builds a chain 100,000 levels deep without overflowing the stack", () => {
        const array: Item[] = Array.from({ length: 100_000 }, (_, id) => ({
            id,
            parentId: id === 0 ? null : id - 1,
        }));
        const forest = buildTree(array);
        let node = forest[0];
        let depth = 0;
        while (node !== undefined) {
            depth += 1;
            node = node.children[0];
        }

        expect(forest).toHaveLength(1);
        expect(depth).toBe(100_000);
    });

    it("does not mutate the input", () => {
        const copy = structuredClone(items);
        buildTree(items);

        expect(items).toEqual(copy);
    });

    it("keeps the fields of a union, of an index signature and with any key", () => {
        type Row =
            | { id: number; parentId: number | null; type: "folder" }
            | { id: number; parentId: number; type: "file"; size: number };
        const rows: Row[] = [
            { id: 1, parentId: null, type: "folder" },
            { id: 2, parentId: 1, type: "file", size: 9 },
        ];
        const file = buildTree(rows)[0]!.children[0]!;
        const size: number = file.type === "file" ? file.size : 0;
        expect(size).toBe(9);

        const records: { id: number; [key: string]: unknown }[] = [{ id: 1 }];
        const id: number = buildTree(records)[0]!.id;
        expect(id).toBe(1);

        const childrenKey: string = "items";
        const wide = buildTree({ array: [{ id: 1, name: "a" }], childrenKey });
        const name: string = wide[0]!.name;
        expect(name).toBe("a");
        expect(wide).toEqual([{ id: 1, name: "a", items: [] }]);
    });
});
