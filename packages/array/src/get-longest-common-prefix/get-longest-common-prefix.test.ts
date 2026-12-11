import { describe, expect, it } from "vitest";
import { getLongestCommonPrefix } from "./get-longest-common-prefix.js";

describe("getLongestCommonPrefix", () => {
    it("returns the shared leading items from the first array", () => {
        const first = Object.freeze([1, 2, 3]);
        const second = Object.freeze([1, 2, 9]);
        const prefix = getLongestCommonPrefix({ first, second });
        expect(prefix).toEqual([1, 2]);
        expect(prefix).not.toBe(first);
        expect(first).toEqual([1, 2, 3]);
    });

    it("returns undefined when either side is not an array", () => {
        expect(
            getLongestCommonPrefix({ first: [1], second: "no" } as never),
        ).toBeUndefined();
    });

    it("returns an empty array when the first items differ", () => {
        expect(
            getLongestCommonPrefix({ first: [1, 2], second: [9, 2] }),
        ).toEqual([]);
    });
});

function caseInsensitiveEquals({
    left,
    right,
}: {
    left: string;
    right: string;
}): boolean {
    return left.toLowerCase() === right.toLowerCase();
}

describe("getLongestCommonPrefix with a custom equals", () => {
    it("matches case-insensitively with a custom equals", () => {
        expect(
            getLongestCommonPrefix({
                first: ["a", "B", "x"],
                second: ["A", "b", "y"],
                equals: caseInsensitiveEquals,
            }),
        ).toEqual(["a", "B"]);
        expect(
            getLongestCommonPrefix({
                first: ["a", "B", "x"],
                second: ["A", "b", "y"],
            }),
        ).toEqual([]);
    });
});

describe("getLongestCommonPrefix with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getLongestCommonPrefix(input as never)).toBeUndefined();
    });
});

describe("getLongestCommonPrefix with a shorter first array", () => {
    it("stops at the end of the shorter array", () => {
        expect(
            getLongestCommonPrefix({ first: [1, 2], second: [1, 2, 3] }),
        ).toEqual([1, 2]);
    });
});

describe("getLongestCommonPrefix option order", () => {
    it("throws for an invalid equals before the arrays are checked", () => {
        expect(() =>
            getLongestCommonPrefix({ first: 5, second: 5, equals: 5 } as never),
        ).toThrow(TypeError);
    });
});

describe("getLongestCommonPrefix with bad input", () => {
    it("throws when equals is not a function", () => {
        expect(() =>
            getLongestCommonPrefix({
                first: [1],
                second: [1],
                equals: 5 as never,
            }),
        ).toThrow(TypeError);
    });

    it("reads a hole as undefined", () => {
        expect(
            // eslint-disable-next-line no-sparse-arrays -- hole under test
            getLongestCommonPrefix({ first: [, 1], second: [undefined, 1] }),
        ).toEqual([undefined, 1]);
    });

    it("returns an empty array when either side is empty", () => {
        expect(getLongestCommonPrefix({ first: [], second: [1] })).toEqual([]);
        expect(getLongestCommonPrefix({ first: [1], second: [] })).toEqual([]);
    });
});
