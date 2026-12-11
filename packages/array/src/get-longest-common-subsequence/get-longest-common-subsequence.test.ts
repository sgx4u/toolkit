import fc from "fast-check";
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

    it("finds a longest common subsequence, as long as a full table finds", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer({ min: 0, max: 3 }), { maxLength: 14 }),
                fc.array(fc.integer({ min: 0, max: 3 }), { maxLength: 14 }),
                (first, second) => {
                    const shared = getLongestCommonSubsequence({
                        first,
                        second,
                    }) as number[];
                    expect(shared).toHaveLength(tableLength({ first, second }));
                    expect(isSubsequence({ items: shared, of: first })).toBe(
                        true,
                    );
                    expect(isSubsequence({ items: shared, of: second })).toBe(
                        true,
                    );
                },
            ),
            { numRuns: 2000, seed: 1 },
        );
    });

    it("matches two long arrays with few edits without a table of every pair", () => {
        const first = Array.from({ length: 50_000 }, (_, index) => index);
        const second = first.filter((value) => value % 5000 !== 2500);
        second.splice(30_000, 0, -1, -2);
        expect(getLongestCommonSubsequence({ first, second })).toHaveLength(
            first.length - 10,
        );
    });
});

/** SameValueZero, the default comparison, written out for the reference. */
function isSameValueZero(left: unknown, right: unknown): boolean {
    return left === right || (left !== left && right !== right);
}

/** The LCS length from the full table, as a reference. */
function tableLength({
    first,
    second,
}: {
    first: readonly unknown[];
    second: readonly unknown[];
}): number {
    let previous = new Array<number>(second.length + 1).fill(0);
    for (const left of first) {
        const current = [0];
        for (let column = 0; column < second.length; column += 1) {
            current.push(
                isSameValueZero(left, second[column])
                    ? (previous[column] as number) + 1
                    : Math.max(
                          previous[column + 1] as number,
                          current[column] as number,
                      ),
            );
        }
        previous = current;
    }

    return previous[second.length] as number;
}

/** Whether `items` appear in `of` in order, by `same` (SameValueZero by default). */
function isSubsequence({
    items,
    of,
    same = isSameValueZero,
}: {
    items: readonly unknown[];
    of: readonly unknown[];
    same?: (left: unknown, right: unknown) => boolean;
}): boolean {
    let position = 0;
    for (const value of of) {
        if (position < items.length && same(items[position], value)) {
            position += 1;
        }
    }

    return position === items.length;
}

describe("getLongestCommonSubsequence with nothing in common", () => {
    it("returns at once for large arrays with nothing in common", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);
        const second = first.map((value) => -value - 1);
        expect(getLongestCommonSubsequence({ first, second })).toEqual([]);
    });

    it("returns at once for large arrays that share one item", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);
        const second = first.map((value) => -value - 1);
        second[70_000] = 30_000;
        expect(getLongestCommonSubsequence({ first, second })).toEqual([
            30_000,
        ]);
    });

    it("stays a longest common subsequence when many items appear on one side only", () => {
        const sharedObject = { id: 1 };
        const item = fc.oneof(
            fc.integer({ min: 0, max: 20 }),
            fc.constantFrom(Number.NaN, -0, 0, undefined, sharedObject),
        );
        fc.assert(
            fc.property(
                fc.array(item, { maxLength: 30 }),
                fc.array(item, { maxLength: 30 }),
                (first, second) => {
                    const shared = getLongestCommonSubsequence({
                        first,
                        second,
                    }) as unknown[];
                    expect(shared).toHaveLength(tableLength({ first, second }));
                    expect(
                        isSubsequence({
                            items: shared,
                            of: first,
                            same: Object.is,
                        }),
                    ).toBe(true);
                    expect(isSubsequence({ items: shared, of: second })).toBe(
                        true,
                    );
                },
            ),
            { numRuns: 2000, seed: 2 },
        );
    });
});

describe("getLongestCommonSubsequence option order", () => {
    it("throws for an invalid equals before the arrays are checked", () => {
        expect(() =>
            getLongestCommonSubsequence({
                first: 5,
                second: 5,
                equals: 5,
            } as never),
        ).toThrow(TypeError);
    });
});

describe("getLongestCommonSubsequence with bad input", () => {
    it("throws when equals is not a function", () => {
        expect(() =>
            getLongestCommonSubsequence({
                first: [1],
                second: [1],
                equals: 5 as never,
            }),
        ).toThrow(TypeError);
    });
});
