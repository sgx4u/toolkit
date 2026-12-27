import { describe, expect, it } from "vitest";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { buildTreeFromPaths } from "./build-tree-from-paths.js";

describe("buildTreeFromPaths", () => {
    it("makes each folder once, in the order of first appearance", () => {
        const forest = buildTreeFromPaths([
            "src/utils/a.ts",
            "README.md",
            "src/index.ts",
            "src/utils/a.ts",
        ]);

        expect(flattenTree(forest).map((node) => node.path)).toEqual([
            "src",
            "src/utils",
            "src/utils/a.ts",
            "src/index.ts",
            "README.md",
        ]);
    });

    it("skips empty segments and empty paths", () => {
        expect(buildTreeFromPaths(["/a//b/", "", "/"])).toEqual([
            {
                name: "a",
                path: "a",
                children: [{ name: "b", path: "a/b", children: [] }],
            },
        ]);
        expect(buildTreeFromPaths([])).toEqual([]);
    });

    it("splits on another separator", () => {
        const forest = buildTreeFromPaths({
            paths: ["mail::host", "mail::port"],
            separator: "::",
        });

        expect(forest[0]?.children.map((node) => node.path)).toEqual([
            "mail::host",
            "mail::port",
        ]);
    });

    it("takes a whole path as one segment with an empty separator", () => {
        expect(
            buildTreeFromPaths({ paths: ["a/b"], separator: "" })[0]?.name,
        ).toBe("a/b");
    });

    it("handles names of object properties and a long path", () => {
        expect(
            buildTreeFromPaths(["__proto__/constructor"])[0]?.children[0]?.name,
        ).toBe("constructor");
        expect(
            flattenTree(buildTreeFromPaths(["a/".repeat(100_000)])),
        ).toHaveLength(100_000);
    });

    it("tells names apart that differ in case", () => {
        expect(buildTreeFromPaths(["A/x", "a/y"])).toHaveLength(2);
    });
});
