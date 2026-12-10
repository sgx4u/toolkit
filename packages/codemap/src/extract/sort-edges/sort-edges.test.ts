import { describe, expect, it } from "vitest";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { sortEdges } from "./sort-edges.js";

describe("sortEdges", () => {
    it("sorts by from, rel and to, by code unit", () => {
        const edges: EdgeFactType[] = [
            { from: "src/b.ts", to: "src/a.ts", rel: "imports" },
            {
                from: "src/a.ts#run",
                to: "src/c.ts#Z",
                rel: "calls",
                confidence: "static",
            },
            { from: "src/a.ts", to: "src/c.ts", rel: "reexports" },
            { from: "src/a.ts", to: "src/B.ts", rel: "imports" },
            {
                from: "src/a.ts#run",
                to: "src/c.ts#a",
                rel: "calls",
                confidence: "static",
            },
        ];
        expect(
            sortEdges(edges).map(
                (edge) => `${edge.from} ${edge.rel} ${edge.to}`,
            ),
        ).toEqual([
            "src/a.ts imports src/B.ts",
            "src/a.ts reexports src/c.ts",
            "src/a.ts#run calls src/c.ts#Z",
            "src/a.ts#run calls src/c.ts#a",
            "src/b.ts imports src/a.ts",
        ]);
    });

    it("merges duplicates, keeping typeOnly only when every duplicate is type-only", () => {
        const typeOnly: EdgeFactType = {
            from: "src/a.ts",
            to: "src/b.ts",
            rel: "imports",
            typeOnly: true,
        };
        const value: EdgeFactType = {
            from: "src/a.ts",
            to: "src/b.ts",
            rel: "imports",
        };
        expect(sortEdges([typeOnly, typeOnly])).toEqual([typeOnly]);
        expect(sortEdges([typeOnly, value, typeOnly])).toEqual([value]);
        expect(typeOnly.typeOnly).toBe(true);
    });

    it("gives the same result for any input order", () => {
        const edges: EdgeFactType[] = [
            { from: "src/a.ts", to: "src/b.ts", rel: "imports" },
            { from: "src/a.ts", to: "src/b.ts", rel: "reexports" },
            {
                from: "src/a.ts#f",
                to: "src/b.ts#g",
                rel: "calls",
                confidence: "static",
            },
        ];
        expect(sortEdges([...edges].reverse())).toEqual(sortEdges(edges));
    });
});
