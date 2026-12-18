import { describe, expect, it } from "vitest";
import { zip } from "./zip.js";

describe("zip", () => {
    it("builds tuples from the items at each index", () => {
        expect(
            zip([
                [1, 2],
                ["a", "b"],
            ]),
        ).toEqual([
            [1, "a"],
            [2, "b"],
        ]);
    });

    it("accepts an arguments object", () => {
        expect(zip({ arrays: [[1], [2]] })).toEqual([[1, 2]]);
    });

    it("fills missing entries with undefined in longest mode by default", () => {
        expect(zip([[1, 2], [3]])).toEqual([
            [1, 3],
            [2, undefined],
        ]);
    });

    it("fills missing entries with fillValue", () => {
        expect(zip({ arrays: [[1, 2], [3]], fillValue: 0 })).toEqual([
            [1, 3],
            [2, 0],
        ]);
    });

    it("keeps an undefined item that is inside the array", () => {
        expect(zip({ arrays: [[undefined, 1], [2]], fillValue: 0 })).toEqual([
            [undefined, 2],
            [1, 0],
        ]);
    });

    it("stops at the shortest array in shortest mode", () => {
        expect(
            zip({
                arrays: [
                    [1, 2, 3],
                    [4, 5],
                ],
                mode: "shortest",
            }),
        ).toEqual([
            [1, 4],
            [2, 5],
        ]);
    });

    it("zips equal lengths in strict mode", () => {
        expect(zip({ arrays: [[1], [2]], mode: "strict" })).toEqual([[1, 2]]);
    });

    it("throws RangeError in strict mode when lengths differ", () => {
        expect(() => zip({ arrays: [[1], [2, 3]], mode: "strict" })).toThrow(
            new RangeError(
                'zip: arrays must have the same length when mode is "strict", but array 1 has length 2 and array 0 has length 1',
            ),
        );
    });

    it("names the first array whose length differs in strict mode", () => {
        expect(() =>
            zip({ arrays: [[1], [2], [3, 4], [5, 6, 7]], mode: "strict" }),
        ).toThrow(
            new RangeError(
                'zip: arrays must have the same length when mode is "strict", but array 2 has length 2 and array 0 has length 1',
            ),
        );
    });

    it("returns no tuples for no arrays, in every mode", () => {
        expect(zip([])).toEqual([]);
        expect(zip({ arrays: [], mode: "shortest" })).toEqual([]);
        expect(zip({ arrays: [], mode: "strict" })).toEqual([]);
    });

    it("returns no tuples when an array is empty in shortest mode", () => {
        expect(zip({ arrays: [[1], []], mode: "shortest" })).toEqual([]);
    });

    it("zips a single array into one-item tuples", () => {
        expect(zip([[1, 2]])).toEqual([[1], [2]]);
    });

    it("handles a long list of arrays", () => {
        const arrays = Array.from({ length: 200_000 }, () => [1]);
        const [row] = zip({ arrays, mode: "shortest" });

        expect(row).toHaveLength(200_000);
    });

    it("does not mutate the inputs and returns new tuples", () => {
        const first = [1, 2];
        const second = [3];
        const result = zip([first, second]);

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([3]);
        expect(result[0]).not.toBe(first);
    });
});
