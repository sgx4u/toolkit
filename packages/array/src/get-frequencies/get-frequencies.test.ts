import { describe, expect, it } from "vitest";
import { getFrequencies } from "./get-frequencies.js";

describe("getFrequencies", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getFrequencies({ array: [] })).toBeUndefined();
        expect(getFrequencies({ array: "no" } as never)).toBeUndefined();
    });

    it("counts first-seen values", () => {
        const values = Object.freeze(["a", "b", "a"]);
        expect(getFrequencies({ array: values })).toEqual([
            { value: "a", item: "a", count: 2 },
            { value: "b", item: "b", count: 1 },
        ]);
        expect(values).toEqual(["a", "b", "a"]);
    });

    it("counts keys and keeps the first item", () => {
        const first = { id: "a", n: 1 };
        const second = { id: "b", n: 2 };
        const third = { id: "a", n: 3 };
        expect(
            getFrequencies({ array: [first, second, third], by: "id" }),
        ).toEqual([
            { value: "a", item: first, count: 2 },
            { value: "b", item: second, count: 1 },
        ]);
    });

    it("treats a sparse hole as undefined", () => {
        const values: number[] = [];
        values[0] = 1;
        values[2] = 1;
        expect(getFrequencies({ array: values })).toEqual([
            { value: 1, item: 1, count: 2 },
            { value: undefined, item: undefined, count: 1 },
        ]);
    });
});

describe("getFrequencies with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getFrequencies(input as never)).toBeUndefined();
    });

    it("accepts a bare array", () => {
        expect(getFrequencies([1, 2, 3])).toEqual(
            getFrequencies({ array: [1, 2, 3] }),
        );
        expect(getFrequencies([])).toBeUndefined();
    });
});

describe("getFrequencies option order", () => {
    it("checks by before the array", () => {
        expect(() => getFrequencies({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
    });
});
