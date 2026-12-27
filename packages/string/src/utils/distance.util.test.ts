import { describe, expect, it } from "vitest";
import {
    exceedsComparisonBound,
    levenshteinDistance,
} from "./distance.util.js";

describe("exceedsComparisonBound", () => {
    it("is true only past the cell limit", () => {
        expect(exceedsComparisonBound(2, 2)).toBe(false);
        expect(exceedsComparisonBound(4000, 4000)).toBe(false);
        expect(exceedsComparisonBound(4001, 4001)).toBe(true);
    });
});

describe("levenshteinDistance", () => {
    it("counts edits and shared ends", () => {
        expect(
            levenshteinDistance({
                first: ["k", "i", "t", "t", "e", "n"],
                second: ["s", "i", "t", "t", "i", "n", "g"],
            }),
        ).toBe(3);
        expect(levenshteinDistance({ first: [], second: [] })).toBe(0);
        expect(levenshteinDistance({ first: ["a"], second: ["a", "b"] })).toBe(
            1,
        );
    });
});
