import { describe, expect, it } from "vitest";
import { separateRanges } from "./range.util.js";

describe("separateRanges", () => {
    it("trims a range that runs past one before it and drops one inside", () => {
        expect(
            separateRanges([
                { start: 2, end: 8 },
                { start: 0, end: 5 },
                { start: 1, end: 4 },
                { start: 6, end: 12 },
            ]),
        ).toEqual([
            { start: 0, end: 5 },
            { start: 5, end: 8 },
            { start: 8, end: 12 },
        ]);
    });

    it("keeps the longer of two ranges with one start", () => {
        expect(
            separateRanges([
                { start: 0, end: 3 },
                { start: 0, end: 6 },
            ]),
        ).toEqual([{ start: 0, end: 6 }]);
    });
});
