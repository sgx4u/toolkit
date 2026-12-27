import { describe, expect, it } from "vitest";
import { aggregateEdges } from "./aggregate-edges.js";

describe("aggregateEdges", () => {
    it("adds up the edges of one pair and relation, sorted, without self links", () => {
        expect(
            aggregateEdges([
                { from: "b", to: "a", rel: "imports", count: 1 },
                { from: "a", to: "b", rel: "reexports", count: 1 },
                { from: "a", to: "b", rel: "imports", count: 2 },
                { from: "a", to: "a", rel: "imports", count: 1 },
                { from: "a", to: "b", rel: "imports", count: 3 },
            ]),
        ).toEqual([
            { from: "a", to: "b", rel: "imports", count: 5 },
            { from: "a", to: "b", rel: "reexports", count: 1 },
            { from: "b", to: "a", rel: "imports", count: 1 },
        ]);
    });
});
