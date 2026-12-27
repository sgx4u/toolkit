import { describe, expect, it } from "vitest";
import { parseNumberRanges } from "./parse-number-ranges.js";

describe("parseNumberRanges", () => {
    it("reads numbers and ranges in the order written", () => {
        expect(parseNumberRanges(" 8 - 10,1–3, 2,2 ")).toEqual([
            { start: 8, end: 10 },
            { start: 1, end: 3 },
            { start: 2, end: 2 },
            { start: 2, end: 2 },
        ]);
    });

    it("does not expand a large range", () => {
        expect(parseNumberRanges("1-999999999")).toEqual([
            { start: 1, end: 999_999_999 },
        ]);
    });

    it.each([
        "",
        " ",
        "1,",
        "1,,2",
        "5-1",
        "-5",
        "5-",
        "1-2-3",
        "1.5",
        "a",
        "1 2",
        "1 000",
        "9007199254740993",
    ])("refuses %j", (text) => {
        expect(parseNumberRanges(text)).toBeUndefined();
    });

    it("has no answer for a range that ends past the safe integers", () => {
        expect(parseNumberRanges("1-9007199254740991")).toHaveLength(1);
        expect(parseNumberRanges("1-9007199254740992")).toBeUndefined();
    });
});
