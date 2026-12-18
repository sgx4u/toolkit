import { describe, expect, it } from "vitest";
import { getLongestCommonSubsequence } from "./get-longest-common-subsequence.js";

describe("getLongestCommonSubsequence", () => {
    it("returns the shared items in order", () => {
        expect(
            getLongestCommonSubsequence({
                first: [1, 2, 3, 4],
                second: [2, 4, 6],
            }),
        ).toEqual([2, 4]);
    });

    it("returns a classic example of the right length", () => {
        const subsequence = getLongestCommonSubsequence({
            first: [..."ABCABBA"],
            second: [..."CBABAC"],
        });

        expect(subsequence).toHaveLength(4);
        expect(isSubsequence(subsequence, [..."ABCABBA"])).toBe(true);
        expect(isSubsequence(subsequence, [..."CBABAC"])).toBe(true);
    });

    it("returns an empty array when nothing is shared or a side is empty", () => {
        expect(
            getLongestCommonSubsequence({ first: [1], second: [2] }),
        ).toEqual([]);
        expect(getLongestCommonSubsequence({ first: [], second: [1] })).toEqual(
            [],
        );
        expect(getLongestCommonSubsequence({ first: [1], second: [] })).toEqual(
            [],
        );
        expect(getLongestCommonSubsequence({ first: [], second: [] })).toEqual(
            [],
        );
    });

    it("returns everything for equal arrays, as a new array", () => {
        const first = [1, 2, 3];
        const subsequence = getLongestCommonSubsequence({
            first,
            second: [1, 2, 3],
        });

        expect(subsequence).toEqual([1, 2, 3]);
        expect(subsequence).not.toBe(first);
    });

    it("keeps a shared prefix and suffix", () => {
        expect(
            getLongestCommonSubsequence({
                first: [1, 2, 8, 9, 3, 4],
                second: [1, 2, 7, 3, 4],
            }),
        ).toEqual([1, 2, 3, 4]);
    });

    it("returns the same result for the same inputs", () => {
        const first = [..."ABCABBA"];
        const second = [..."CBABAC"];

        expect(getLongestCommonSubsequence({ first, second })).toEqual(
            getLongestCommonSubsequence({ first, second }),
        );
    });

    it("uses a custom equals and returns items from first", () => {
        expect(
            getLongestCommonSubsequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["a", "c"]);
        expect(
            getLongestCommonSubsequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
            }),
        ).toEqual(["c"]);
    });

    it("passes an item of first as left and an item of second as right", () => {
        const first = [{ id: 1 }, { id: 2 }];
        const second = [{ id: 2 }];
        const subsequence = getLongestCommonSubsequence({
            first,
            second,
            equals: ({ left, right }) => {
                expect(first).toContain(left);
                expect(second).toContain(right);
                return left.id === right.id;
            },
        });

        expect(subsequence).toEqual([{ id: 2 }]);
        expect(subsequence[0]).toBe(first[1]);
    });

    it.each([
        { maximumLength: 4, alphabet: "abc" },
        { maximumLength: 6, alphabet: "ab" },
    ])(
        "has the table-based length on every input up to $maximumLength items over $alphabet",
        ({ maximumLength, alphabet }) => {
            const sequences = allSequences(maximumLength, alphabet);
            for (const first of sequences) {
                for (const second of sequences) {
                    const subsequence = getLongestCommonSubsequence({
                        first,
                        second,
                    });

                    expect(subsequence).toHaveLength(
                        tableLength(first, second),
                    );
                    expect(isSubsequence(subsequence, first)).toBe(true);
                    expect(isSubsequence(subsequence, second)).toBe(true);
                }
            }
        },
    );

    it("handles long, mostly different arrays", () => {
        const first = Array.from({ length: 3000 }, (_, index) => index % 7);
        const second = Array.from({ length: 3000 }, (_, index) => index % 5);
        const subsequence = getLongestCommonSubsequence({ first, second });

        expect(subsequence).toHaveLength(tableLength(first, second));
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2, 3];
        const second = [3, 2, 1];
        getLongestCommonSubsequence({ first, second });

        expect(first).toEqual([1, 2, 3]);
        expect(second).toEqual([3, 2, 1]);
    });

    it("returns [] for unrelated arrays of 20,000 items", () => {
        const first = Array.from({ length: 20_000 }, (_, index) => index);
        const second = first.map((item) => item + 20_000);

        expect(getLongestCommonSubsequence({ first, second })).toEqual([]);
    });

    it("returns [] for 100,000 items against one unrelated item", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);

        expect(getLongestCommonSubsequence({ first, second: [-1] })).toEqual(
            [],
        );
    });

    it("maps indexes back when shared and unshared items mix", () => {
        const subsequence = getLongestCommonSubsequence({
            first: [9, 1, 8, 2, 7, 3, 6, 3, NaN, 5],
            second: [1, 4, 2, 4, 3, NaN, 0, 3, 4],
        });

        expect(subsequence).toHaveLength(4);
        expect(subsequence.slice(0, 3)).toEqual([1, 2, 3]);
    });
});

/** Lists every sequence over `alphabet` up to `maximumLength`, the empty one included. */
function allSequences(maximumLength: number, alphabet: string): string[][] {
    let level: string[][] = [[]];
    const all: string[][] = [[]];
    for (let length = 1; length <= maximumLength; length += 1) {
        level = level.flatMap((sequence) =>
            [...alphabet].map((letter) => [...sequence, letter]),
        );
        all.push(...level);
    }

    return all;
}

/** Reports whether `candidate` appears in `source` in order, with gaps allowed. */
function isSubsequence<Item>(
    candidate: readonly Item[],
    source: readonly Item[],
): boolean {
    let position = 0;
    for (const item of source) {
        if (
            position < candidate.length &&
            Object.is(item, candidate[position])
        ) {
            position += 1;
        }
    }

    return position === candidate.length;
}

/** Computes the longest common subsequence length with the full table, as a reference. */
function tableLength<Item>(
    first: readonly Item[],
    second: readonly Item[],
): number {
    let previous: number[] = new Array<number>(second.length + 1).fill(0);
    for (const firstItem of first) {
        const row = [0];
        second.forEach((secondItem, index) => {
            row.push(
                firstItem === secondItem
                    ? previous[index]! + 1
                    : Math.max(previous[index + 1]!, row[index]!),
            );
        });
        previous = row;
    }

    return previous[second.length]!;
}
