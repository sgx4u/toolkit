import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { buildTree } from "../build-tree/build-tree.js";
import { findGroups } from "./find-groups.js";

function group(options: {
    files: string[];
    packages?: Array<{ id: string; path: string }>;
    namedLayers?: Array<{ name: string; nodes: string[] }>;
}): Record<string, string> {
    const { files, packages = [{ id: "pkg:app", path: "." }] } = options;
    const tree = buildTree({
        facts: files.map((file) => createFacts(file)),
        packages,
        routes: [],
    });
    const ids = [...tree.parents.keys()];
    return Object.fromEntries(
        findGroups({
            tree,
            labels: new Map(
                ["project:root", ...ids].map((id) => [
                    id,
                    id.split(/[:/]/).at(-1) ?? id,
                ]),
            ),
            ids,
            namedLayers: options.namedLayers ?? [],
        }),
    );
}

describe("findGroups", () => {
    it("colours by the first folder level with more than one entry", () => {
        expect(
            group({
                files: [
                    "main.ts",
                    "src/index.ts",
                    "src/cart/a/b.ts",
                    "src/shop/c.ts",
                ],
            }),
        ).toMatchObject({
            "main.ts": "root",
            "dir:src": "src",
            "src/index.ts": "src",
            "src/cart/a/b.ts": "src",
        });
        expect(
            group({
                files: ["src/index.ts", "src/cart/a/b.ts", "src/shop/c.ts"],
            }),
        ).toEqual({
            "dir:src": "src",
            "src/index.ts": "src",
            "dir:src/cart": "cart",
            "dir:src/cart/a": "cart",
            "src/cart/a/b.ts": "cart",
            "dir:src/shop": "shop",
            "src/shop/c.ts": "shop",
        });
    });

    it("uses the package for its own files, and the folders inside it", () => {
        expect(
            group({
                files: ["a/main.ts", "a/src/x.ts", "b/src/y.ts"],
                packages: [
                    { id: "pkg:a", path: "a" },
                    { id: "pkg:b", path: "b" },
                ],
            }),
        ).toEqual({
            "pkg:a": "a",
            "a/main.ts": "a",
            "dir:a/src": "src",
            "a/src/x.ts": "src",
            "pkg:b": "b",
            "dir:b/src": "src",
            "b/src/y.ts": "src",
        });
    });

    it("prefers the named layer of the nearest node above", () => {
        expect(
            group({
                files: ["src/cart/a.ts", "src/cart/pay/b.ts", "src/c.ts"],
                namedLayers: [
                    { name: "Shop", nodes: ["dir:src/cart"] },
                    { name: "Money", nodes: ["dir:src/cart/pay"] },
                ],
            }),
        ).toMatchObject({
            "src/cart/a.ts": "Shop",
            "src/cart/pay/b.ts": "Money",
            "src/c.ts": "src",
        });
    });
});
