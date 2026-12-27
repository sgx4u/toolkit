import { describe, expect, it } from "vitest";
import { interleave } from "./interleave.js";

describe("interleave", () => {
    it("reads arrays in round-robin order", () => {
        expect(interleave([[1, 2, 3], [4], [5, 6]])).toEqual([
            1, 4, 5, 2, 6, 3,
        ]);
    });

    it("keeps the order of equal-length arrays", () => {
        expect(
            interleave([
                [1, 2],
                [3, 4],
            ]),
        ).toEqual([1, 3, 2, 4]);
    });

    it("skips empty arrays", () => {
        expect(interleave([[], [1, 2], []])).toEqual([1, 2]);
    });

    it("accepts arrays of different item types", () => {
        expect(interleave([[1, 2], ["a"]])).toEqual([1, "a", 2]);
    });

    it("returns an empty array for no arrays", () => {
        expect(interleave([])).toEqual([]);
    });

    it("handles many arrays and one long array", () => {
        const long = Array.from({ length: 5000 }, (_, index) => index);
        const arrays = [long, ...Array.from({ length: 5000 }, () => [-1])];
        const result = interleave(arrays);

        expect(result).toHaveLength(10_000);
        expect(result.slice(0, 3)).toEqual([0, -1, -1]);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [3];
        interleave([first, second]);

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([3]);
    });
});
