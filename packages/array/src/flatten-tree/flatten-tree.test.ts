import { describe, expect, it } from "vitest";
import { flattenTree } from "./flatten-tree.js";

function* generate(): Generator<number, void, unknown> {
    yield 1;
}

type TreeNodeType = {
    id: string;
    children?: unknown;
    kids?: TreeNodeType[];
};

const invalidArrays: readonly (readonly [string, unknown])[] = [
    ["null", null],
    ["an empty object", {}],
    ["a string", "text"],
    ["a typed array", new Uint8Array()],
    ["a set", new Set()],
    ["a generator", generate()],
];

describe("flattenTree", () => {
    it("walks depth-first and emits a node before its children", () => {
        const forest: TreeNodeType[] = [
            {
                id: "a",
                children: [{ id: "b", children: [{ id: "c" }] }, { id: "d" }],
            },
        ];
        expect(flattenTree({ array: forest })?.map((node) => node.id)).toEqual([
            "a",
            "b",
            "c",
            "d",
        ]);
    });

    it("uses getChildren instead of childrenKey", () => {
        const forest: TreeNodeType[] = [
            {
                id: "root",
                children: [{ id: "ignored" }],
                kids: [{ id: "kept" }],
            },
        ];
        const result = flattenTree({
            array: forest,
            getChildren: (node) => node.kids,
        });

        expect(result?.map((node) => node.id)).toEqual(["root", "kept"]);
    });

    it("treats missing or non-array children as a leaf", () => {
        const mixed = flattenTree({
            array: [{ id: "a", children: "no" }, { id: "b" }, 1],
        });
        expect(
            mixed?.map((node) =>
                typeof node === "object" && node !== null && "id" in node
                    ? node.id
                    : node,
            ),
        ).toEqual(["a", "b", 1]);
    });

    it("skips an object that is already on the path", () => {
        const node: TreeNodeType = { id: "loop", children: [] };
        node.children = [node];
        const result = flattenTree({ array: [node] });

        expect(result).toEqual([node]);
    });

    it("emits a shared child again when it is not an ancestor", () => {
        const child = { id: "child" };
        const left = { id: "left", children: [child] };
        const right = { id: "right", children: [child] };
        expect(
            flattenTree({ array: [left, right] })?.map((node) => node.id),
        ).toEqual(["left", "child", "right", "child"]);
    });

    it("returns an empty array for an empty forest", () => {
        const array: TreeNodeType[] = [];
        const result = flattenTree({ array });

        expect(result).toEqual([]);
        expect(result).not.toBe(array);
    });

    it("reads a custom children key", () => {
        expect(
            flattenTree({
                array: [{ id: "a", kids: [{ id: "b" }] }],
                childrenKey: "kids",
            })?.map((node) => node.id),
        ).toEqual(["a", "b"]);
    });

    it("returns undefined for a non-object", () => {
        expect(flattenTree(null as never)).toBeUndefined();
        expect(flattenTree("text" as never)).toBeUndefined();
        expect(flattenTree(generate as never)).toBeUndefined();
    });

    it.each(invalidArrays)(
        "returns undefined when array is %s",
        (_label, array) => {
            expect(flattenTree({ array: array as never })).toBeUndefined();
        },
    );

    it("throws when getChildren is present and is not a function", () => {
        expect(() =>
            flattenTree({ array: [], getChildren: "no" as never }),
        ).toThrow(TypeError);
        expect(() => flattenTree({ getChildren: 1 } as never)).toThrow(
            TypeError,
        );
    });

    it("throws TypeError when childrenKey is present and is not a string", () => {
        expect(() =>
            flattenTree({ array: [{ children: [] }], childrenKey: 1 as never }),
        ).toThrow(
            'flattenTree: expected "childrenKey" to be a string, but received 1.',
        );
        expect(() =>
            flattenTree({
                array: "not an array" as never,
                childrenKey: null as never,
            }),
        ).toThrow(
            'flattenTree: expected "childrenKey" to be a string, but received null.',
        );
    });

    it("does not mutate a frozen node", () => {
        const child = Object.freeze({ id: "b" });
        const root = Object.freeze({
            id: "a",
            children: Object.freeze([child]),
        });
        const array = Object.freeze([root]);
        const result = flattenTree({ array });

        expect(result).toEqual([root, child]);
        expect(result).not.toBe(array);
        expect(array[0]).toBe(root);
    });

    it("treats a sparse hole as undefined", () => {
        // eslint-disable-next-line no-sparse-arrays -- hole under test
        const array = [{ id: "a" }, , { id: "c" }] as TreeNodeType[];
        const result = flattenTree({ array });

        expect(result?.[1]).toBeUndefined();
        expect(1 in array).toBe(false);
    });

    it("walks a tree deeper than the call stack in pre-order", () => {
        const depth = 20_000;
        type ChainNode = { id: number; children: ChainNode[] };
        const root: ChainNode = { id: 0, children: [] };
        let parent = root;
        for (let id = 1; id < depth; id += 1) {
            const child: ChainNode = { id, children: [] };
            parent.children.push(child);
            parent = child;
        }

        const ids = flattenTree({ array: [root] })?.map((node) => node.id);

        expect(ids).toHaveLength(depth);
        expect(ids?.[0]).toBe(0);
        expect(ids?.[depth - 1]).toBe(depth - 1);
    });

    it("visits a node again in a later branch after leaving it, in pre-order", () => {
        const shared = { id: "shared", children: [] as unknown[] };
        const first = { id: "first", children: [shared] };
        const second = { id: "second", children: [shared] };
        shared.children.push(first);

        const ids = flattenTree({ array: [first, second] })?.map(
            (node) => (node as { id: string }).id,
        );

        expect(ids).toEqual(["first", "shared", "second", "shared", "first"]);
    });

    it("walks children that getChildren returns for a primitive node", () => {
        expect(
            flattenTree({
                array: [1],
                getChildren: (node) =>
                    (node as number) < 3 ? [(node as number) + 1] : undefined,
            }),
        ).toEqual([1, 2, 3]);
    });

    it("accepts a bare array", () => {
        expect(flattenTree([{ id: 1, children: [{ id: 2 }] }])).toEqual(
            flattenTree({ array: [{ id: 1, children: [{ id: 2 }] }] }),
        );
    });
});
