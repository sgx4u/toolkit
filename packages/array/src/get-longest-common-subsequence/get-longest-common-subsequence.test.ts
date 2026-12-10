import { describe, expect, it } from "vitest";
import { getLongestCommonSubsequence } from "./get-longest-common-subsequence.js";

describe("getLongestCommonSubsequence", () => {
    it("returns items from the first array", () => {
        const first = Object.freeze([1, 2, 3, 4]);
        const second = Object.freeze([2, 4, 6]);
        const shared = getLongestCommonSubsequence({ first, second });
        expect(shared).toEqual([2, 4]);
        expect(shared).not.toBe(first);
        expect(first).toEqual([1, 2, 3, 4]);
        expect(second).toEqual([2, 4, 6]);
    });

    it("returns undefined when either side is not an array", () => {
        expect(
            getLongestCommonSubsequence({ first: null, second: [1] } as never),
        ).toBeUndefined();
    });

    it("returns an empty array when nothing is shared", () => {
        expect(
            getLongestCommonSubsequence({ first: [1], second: [2] }),
        ).toEqual([]);
        expect(getLongestCommonSubsequence({ first: [], second: [] })).toEqual(
            [],
        );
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

describe("getLongestCommonSubsequence with a custom equals", () => {
    it("matches case-insensitively with a custom equals", () => {
        expect(
            getLongestCommonSubsequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
                equals: caseInsensitiveEquals,
            }),
        ).toEqual(["a", "c"]);
        expect(
            getLongestCommonSubsequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
            }),
        ).toEqual(["c"]);
    });
});

describe("getLongestCommonSubsequence with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getLongestCommonSubsequence(input as never)).toBeUndefined();
    });
});

describe("getLongestCommonSubsequence shared prefix", () => {
    it("compares each item of two equal arrays once", () => {
        const items = Array.from({ length: 1000 }, (_, index) => index);
        let comparisons = 0;
        const subsequence = getLongestCommonSubsequence({
            first: items,
            second: [...items],
            equals: ({ left, right }) => {
                comparisons += 1;
                return left === right;
            },
        });
        expect(subsequence).toEqual(items);
        expect(comparisons).toBe(1000);
    });

    it("keeps the items from first after a shared prefix", () => {
        const first = [{ id: 1 }, { id: 2 }, { id: 3 }];
        const second = [{ id: 1 }, { id: 3 }];
        const subsequence = getLongestCommonSubsequence({
            first,
            second,
            equals: ({ left, right }) => left.id === right.id,
        });
        expect(subsequence).toEqual([{ id: 1 }, { id: 3 }]);
        expect(subsequence?.[0]).toBe(first[0]);
        expect(subsequence?.[1]).toBe(first[2]);
    });

    it("skips a shared suffix before building the table", () => {
        let calls = 0;
        const first = Array.from({ length: 3000 }, (_, index) => index);
        const second = [-1, ...first.slice(1)];
        const result = getLongestCommonSubsequence({
            first,
            second,
            equals: ({ left, right }) => {
                calls += 1;
                return left === right;
            },
        });
        expect(result).toEqual(first.slice(1));
        expect(calls).toBeLessThan(10 * first.length);
    });

    it("handles 20000 items that differ only in the first item", () => {
        const first = Array.from({ length: 20_000 }, (_, index) => index);
        const second = [-1, ...first.slice(1)];
        expect(getLongestCommonSubsequence({ first, second })).toEqual(
            first.slice(1),
        );
    });

    it("reads holes in a shared prefix and suffix as undefined", () => {
        // eslint-disable-next-line no-sparse-arrays -- the holes are the input under test
        const first = [, 1, 2, ,];
        const result = getLongestCommonSubsequence({
            first,
            second: [undefined, 1, 3, undefined],
        });
        expect(result).toEqual([undefined, 1, undefined]);
        expect(result?.every((_item, index) => index in result)).toBe(true);
        expect(Object.keys(result ?? [])).toEqual(["0", "1", "2"]);
    });
});
