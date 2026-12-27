import { describe, expect, it } from "vitest";
import { findCycles } from "./find-cycles.js";

function cyclesOf(graph: Record<string, string[]>): string[][] {
    return findCycles(new Map(Object.entries(graph)));
}

describe("findCycles", () => {
    it("finds nothing in a graph without cycles", () => {
        expect(cyclesOf({ a: ["b", "c"], b: ["c"], c: [], d: ["x"] })).toEqual(
            [],
        );
    });

    it("reports each loop once, from its first item by name", () => {
        expect(cyclesOf({ b: ["a"], a: ["b"] })).toEqual([["a", "b", "a"]]);
        expect(cyclesOf({ a: ["a"] })).toEqual([["a", "a"]]);
        expect(
            cyclesOf({ z: ["y"], y: ["x"], x: ["z"], a: ["z"], m: ["m"] }),
        ).toEqual([
            ["m", "m"],
            ["x", "z", "y", "x"],
        ]);
    });

    it("takes the shortest way round", () => {
        expect(cyclesOf({ a: ["b", "c"], b: ["c"], c: ["a"] })).toEqual([
            ["a", "c", "a"],
            ["b", "c", "a", "b"],
        ]);
    });
});
