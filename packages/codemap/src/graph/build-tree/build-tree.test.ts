import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { buildTree } from "./build-tree.js";

describe("buildTree", () => {
    it("puts the folders of the one package under the project", () => {
        const { parents, children, packageIds } = buildTree({
            facts: [
                createFacts("packages/app/src/a/b.ts", { run: {} }),
                createFacts("packages/app/main.ts"),
            ],
            packages: [{ id: "pkg:app", path: "packages/app" }],
            routes: [{ id: "route:GET /", file: "packages/app/main.ts" }],
        });

        expect(Object.fromEntries(children)).toEqual({
            "project:root": ["dir:packages/app/src", "packages/app/main.ts"],
            "dir:packages/app/src": ["dir:packages/app/src/a"],
            "dir:packages/app/src/a": ["packages/app/src/a/b.ts"],
            "packages/app/src/a/b.ts": ["packages/app/src/a/b.ts#run"],
            "packages/app/main.ts": ["route:GET /"],
        });
        expect(parents.get("packages/app/src/a/b.ts#run")).toBe(
            "packages/app/src/a/b.ts",
        );
        expect(packageIds.size).toBe(0);
    });

    it("gives a file to the package with the longest path that holds it", () => {
        const { children, packageIds } = buildTree({
            facts: [
                createFacts("src/a.ts"),
                createFacts("libs/b/c/index.ts"),
                createFacts("libs/b/index.ts"),
            ],
            packages: [
                { id: "pkg:all", path: "." },
                { id: "pkg:c", path: "libs/b/c" },
                { id: "pkg:b", path: "libs/b" },
                { id: "pkg:empty", path: "libs/empty" },
            ],
            routes: [],
        });

        expect(children.get("project:root")).toEqual([
            "pkg:all",
            "pkg:b",
            "pkg:c",
        ]);
        expect(children.get("pkg:c")).toEqual(["libs/b/c/index.ts"]);
        expect(children.get("pkg:b")).toEqual(["libs/b/index.ts"]);
        expect(packageIds.has("pkg:empty")).toBe(false);
    });

    it("keeps a file outside every package under the project", () => {
        const { children } = buildTree({
            facts: [createFacts("shared/a.ts")],
            packages: [{ id: "pkg:app", path: "app" }],
            routes: [],
        });

        expect(children.get("project:root")).toEqual(["dir:shared"]);
    });
});
