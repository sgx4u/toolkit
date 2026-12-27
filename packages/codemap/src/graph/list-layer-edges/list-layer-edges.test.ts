import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { GraphEdgeType } from "../build-graph/build-graph.type.js";
import { buildTree } from "../build-tree/build-tree.js";
import { deriveRoutes } from "../derive-routes/derive-routes.js";
import { listLayerEdges } from "./list-layer-edges.js";

function listEdges(facts: FileFactsType[]): Record<string, string[]> {
    const routes = deriveRoutes(facts, []);
    const tree = buildTree({
        facts,
        packages: [{ id: "pkg:app", path: "." }],
        routes,
    });
    const format = ({ from, rel, to }: GraphEdgeType): string =>
        `${from} ${rel} ${to}`;
    return Object.fromEntries(
        [...listLayerEdges({ tree, facts, routes })].map(([id, edges]) => [
            id,
            edges.map(format),
        ]),
    );
}

describe("listLayerEdges", () => {
    it("draws an import in every folder around either file", () => {
        expect(
            listEdges([
                createFacts("src/a/deep/x.ts", {}, [
                    ["src/a/deep/x.ts", "imports", "src/b/y.ts"],
                    ["src/a/deep/x.ts", "reexports", "src/a/deep/z.ts"],
                ]),
                createFacts("src/a/deep/z.ts"),
                createFacts("src/b/y.ts"),
            ]),
        ).toEqual({
            "dir:src": ["dir:src/a imports dir:src/b"],
            "dir:src/a": ["dir:src/a/deep imports dir:src/b"],
            "dir:src/a/deep": [
                "src/a/deep/x.ts imports dir:src/b",
                "src/a/deep/x.ts reexports src/a/deep/z.ts",
            ],
            "dir:src/b": ["dir:src/a imports src/b/y.ts"],
        });
    });

    it("draws a call in both files, both declarations and their classes", () => {
        expect(
            listEdges([
                createFacts(
                    "a.ts",
                    {
                        Cart: { kind: "class" },
                        "Cart.add": { kind: "method" },
                        "Cart.sum": { kind: "method" },
                    },
                    [
                        ["a.ts#Cart.add", "calls", "b.ts#save"],
                        ["a.ts#Cart.add", "calls", "a.ts#Cart.sum"],
                        ["a.ts", "calls", "b.ts#save"],
                    ],
                ),
                createFacts("b.ts", { save: {} }),
            ]),
        ).toEqual({
            "a.ts": [
                "a.ts#Cart contains a.ts#Cart.add",
                "a.ts#Cart contains a.ts#Cart.sum",
                "a.ts#Cart.add calls b.ts",
                "a.ts#Cart.add calls a.ts#Cart.sum",
            ],
            "b.ts": ["a.ts calls b.ts#save", "a.ts calls b.ts#save"],
            "a.ts#Cart.add": [
                "a.ts#Cart.add calls b.ts#save",
                "a.ts#Cart.add calls a.ts#Cart.sum",
            ],
            "a.ts#Cart.sum": ["a.ts#Cart.add calls a.ts#Cart.sum"],
            "a.ts#Cart": ["a.ts#Cart calls b.ts#save"],
            "b.ts#save": [
                "a.ts#Cart.add calls b.ts#save",
                "a.ts calls b.ts#save",
            ],
        });
    });

    it("links a route to its handler in the file and in the handler's layer", () => {
        const http = { method: "GET", path: "/" };
        expect(listEdges([createFacts("a.ts", { GET: { http } })])).toEqual({
            "a.ts": ["route:GET / handles a.ts#GET"],
            "a.ts#GET": ["route:GET / handles a.ts#GET"],
        });
    });
});
