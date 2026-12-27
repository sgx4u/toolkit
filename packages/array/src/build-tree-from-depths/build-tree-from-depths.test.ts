import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { listTreeRows } from "../list-tree-rows/list-tree-rows.js";
import { buildTreeFromDepths } from "./build-tree-from-depths.js";

type Item = { name: string; depth?: unknown; level?: number };

/** Draws each node of a forest as its name indented by its place in the tree. */
function outline(items: readonly Item[]): string[] {
    return listTreeRows(buildTreeFromDepths(items)).map(
        (row) => `${"-".repeat(row.depth)}${row.node.name}`,
    );
}

/** Makes items named after their place, one for each depth. */
function make(...depths: unknown[]): Item[] {
    return depths.map((depth, index) => ({ name: String(index), depth }));
}

describe("buildTreeFromDepths", () => {
    it("matches the examples of its documentation", () => {
        expect(
            buildTreeFromDepths([{ depth: 0 }, { depth: 1 }, { depth: 0 }]),
        ).toEqual([
            { depth: 0, children: [{ depth: 1, children: [] }] },
            { depth: 0, children: [] },
        ]);
        expect(
            buildTreeFromDepths({
                array: [{ level: 2 }, { level: 4 }],
                depthKey: "level",
            }),
        ).toEqual([{ level: 2, children: [{ level: 4, children: [] }] }]);
    });

    it("puts each item under the nearest earlier item with a smaller depth", () => {
        expect(outline(make(1, 2, 3, 2, 1, 2))).toEqual([
            "0",
            "-1",
            "--2",
            "-3",
            "4",
            "-5",
        ]);
    });

    it("adds no node for a skipped level and keeps a later shallower item", () => {
        expect(outline(make(2, 4, 3))).toEqual(["0", "-1", "-2"]);
    });

    it("makes a root of a first item deeper than a later one", () => {
        expect(outline(make(3, 2, 3))).toEqual(["0", "1", "-2"]);
    });

    it("only compares depths", () => {
        expect(outline(make(-4, 0, 8, 0))).toEqual(["0", "-1", "--2", "-3"]);
    });

    it("compares depths written as text as numbers", () => {
        expect(outline(make("9", "10", " 9 "))).toEqual(["0", "-1", "2"]);
    });

    it.each([Number.NaN, undefined, null, "", " ", "two", true])(
        "makes a root of a depth of %j, and of the item after it",
        (depth) => {
            expect(outline(make(0, depth, 1, 2))).toEqual([
                "0",
                "1",
                "2",
                "-3",
            ]);
        },
    );

    it("reads the depth with getDepth, which wins over depthKey", () => {
        const forest = buildTreeFromDepths({
            array: ["a", "  b", "c"],
            depthKey: "length",
            getDepth: (line) => line.search(/\S/),
        });

        expect(forest).toHaveLength(2);
    });

    it("writes the children under childrenKey and replaces the old property", () => {
        const array = [
            { depth: 0, items: "old" },
            { depth: 1, items: "old" },
        ];
        const forest = buildTreeFromDepths({ array, childrenKey: "items" });

        expect(forest).toEqual([
            { depth: 0, items: [{ depth: 1, items: [] }] },
        ]);
        expect(forest[0]?.items[0]?.depth).toBe(1);
        expect(array[0]).toEqual({ depth: 0, items: "old" });
        expect(forest[0]).not.toBe(array[0]);
    });

    it("returns an empty array for an empty input", () => {
        expect(buildTreeFromDepths([])).toEqual([]);
        expect(buildTreeFromDepths({ array: [] })).toEqual([]);
    });

    it("builds a chain and a wide forest of 100,000 items", () => {
        const array = Array.from({ length: 100_000 }, (_, depth) => ({
            depth,
        }));

        expect(flattenTree(buildTreeFromDepths(array))).toHaveLength(100_000);
        expect(buildTreeFromDepths(array)).toHaveLength(1);
        expect(
            buildTreeFromDepths(array.map(() => ({ depth: 0 }))),
        ).toHaveLength(100_000);
    });
});
