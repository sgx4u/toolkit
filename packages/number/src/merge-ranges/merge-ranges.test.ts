import { describe, expect, it } from "vitest";
import { mergeRanges } from "./merge-ranges.js";

describe("mergeRanges", () => {
    it("sorts, joins overlapping, touching and contained ranges", () => {
        const ranges = Object.freeze([
            Object.freeze({ start: 10, end: 12 }),
            Object.freeze({ start: 1, end: 9 }),
            Object.freeze({ start: 2, end: 3 }),
            Object.freeze({ start: 9, end: 9.5 }),
        ]);
        expect(mergeRanges(ranges)).toEqual([
            { start: 1, end: 9.5 },
            { start: 10, end: 12 },
        ]);
    });

    it("joins across a gap that is allowed, measured in decimal", () => {
        expect(
            mergeRanges({
                ranges: [
                    { start: 0, end: 0.2 },
                    { start: 0.3, end: 1 },
                ],
                maximumGap: 0.1,
            }),
        ).toEqual([{ start: 0, end: 1 }]);
    });

    it("gives an empty list for an empty list", () => {
        expect(mergeRanges([])).toEqual([]);
    });

    it("joins everything when the gap passes the number range", () => {
        const ranges = [
            { start: 0, end: 1.7e308 },
            { start: 1.75e308, end: 1.75e308 },
        ];
        expect(mergeRanges({ ranges, maximumGap: 1e308 })).toHaveLength(1);
    });

    it.each([
        [{ ranges: [{ start: 2, end: 1 }] }],
        [{ ranges: [{ start: Number.NaN, end: 1 }] }],
        [{ ranges: [{ start: 0, end: Infinity }] }],
        [{ ranges: [], maximumGap: -1 }],
        [{ ranges: [], maximumGap: Number.NaN }],
    ])("refuses %j", (input) => {
        expect(mergeRanges(input)).toBeUndefined();
    });

    it("has no answer for a start of -Infinity", () => {
        expect(mergeRanges([{ start: -Infinity, end: 1 }])).toBeUndefined();
    });
});
