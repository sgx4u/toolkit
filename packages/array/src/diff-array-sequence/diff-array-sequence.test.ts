import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { diffArraySequence } from "./diff-array-sequence.js";
import { applyArrayPatch } from "../apply-array-patch/apply-array-patch.js";
import { getLongestCommonSubsequence } from "../get-longest-common-subsequence/get-longest-common-subsequence.js";

describe("diffArraySequence", () => {
    it("returns undefined when either side is not an array", () => {
        expect(
            diffArraySequence({ first: [1], second: "no" } as never),
        ).toBeUndefined();
    });

    it("returns keep, insert, and remove runs", () => {
        const first = Object.freeze([1, 2, 3]);
        const second = Object.freeze([1, 3, 4]);
        expect(diffArraySequence({ first, second })).toEqual([
            { type: "keep", items: [1] },
            { type: "remove", items: [2] },
            { type: "keep", items: [3] },
            { type: "insert", items: [4] },
        ]);
        expect(first).toEqual([1, 2, 3]);
        expect(second).toEqual([1, 3, 4]);
    });

    it("returns an empty patch for two empty arrays", () => {
        expect(diffArraySequence({ first: [], second: [] })).toEqual([]);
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

describe("diffArraySequence with a custom equals", () => {
    it("matches case-insensitively with a custom equals", () => {
        expect(
            diffArraySequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
                equals: caseInsensitiveEquals,
            }),
        ).toEqual([
            { type: "keep", items: ["A"] },
            { type: "remove", items: ["b"] },
            { type: "keep", items: ["c"] },
        ]);
        expect(
            diffArraySequence({
                first: ["a", "b", "c"],
                second: ["A", "c"],
            }),
        ).toEqual([
            { type: "remove", items: ["a", "b"] },
            { type: "insert", items: ["A"] },
            { type: "keep", items: ["c"] },
        ]);
    });
});

describe("diffArraySequence with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(diffArraySequence(input as never)).toBeUndefined();
    });
});

describe("diffArraySequence shared prefix", () => {
    it("compares each item of a shared prefix once", () => {
        const items = Array.from({ length: 1000 }, (_, index) => index);
        let comparisons = 0;
        const patch = diffArraySequence({
            first: items,
            second: [...items, 1000],
            equals: ({ left, right }) => {
                comparisons += 1;
                return left === right;
            },
        });
        expect(patch).toEqual([
            { type: "keep", items },
            { type: "insert", items: [1000] },
        ]);
        expect(comparisons).toBe(1000);
    });

    it("gives the same patch as before when the arrays differ after a shared prefix", () => {
        expect(
            diffArraySequence({ first: [1, 2, 3, 4], second: [1, 2, 4, 3] }),
        ).toEqual([
            { type: "keep", items: [1, 2] },
            { type: "insert", items: [4] },
            { type: "keep", items: [3] },
            { type: "remove", items: [4] },
        ]);
    });

    it("skips a shared suffix before building the table", () => {
        let calls = 0;
        const first = Array.from({ length: 3000 }, (_, index) => index);
        const second = [-1, ...first.slice(1)];
        const patch = diffArraySequence({
            first,
            second,
            equals: ({ left, right }) => {
                calls += 1;
                return left === right;
            },
        });
        expect(patch).toEqual([
            { type: "remove", items: [0] },
            { type: "insert", items: [-1] },
            { type: "keep", items: first.slice(1) },
        ]);
        expect(calls).toBeLessThan(10 * first.length);
    });

    it("handles 20000 items that differ only in the first item", () => {
        const first = Array.from({ length: 20_000 }, (_, index) => index);
        const second = [-1, ...first.slice(1)];
        expect(diffArraySequence({ first, second })?.[2]).toEqual({
            type: "keep",
            items: first.slice(1),
        });
    });

    it("turns first into second, keeping a longest common subsequence", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer({ min: 0, max: 3 }), { maxLength: 14 }),
                fc.array(fc.integer({ min: 0, max: 3 }), { maxLength: 14 }),
                (first, second) => {
                    const patch = diffArraySequence({ first, second }) ?? [];
                    expect(applyArrayPatch({ array: first, patch })).toEqual(
                        second,
                    );
                    const kept = patch
                        .filter((run) => run.type === "keep")
                        .flatMap((run) => run.items);
                    expect(kept).toEqual(
                        getLongestCommonSubsequence({ first, second }),
                    );
                    for (let index = 1; index < patch.length; index += 1) {
                        expect(patch[index]?.type).not.toBe(
                            patch[index - 1]?.type,
                        );
                    }
                },
            ),
            { numRuns: 2000, seed: 1 },
        );
    });

    it("returns at once for large arrays with nothing in common", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);
        const second = first.map((value) => -value - 1);
        expect(diffArraySequence({ first, second })).toEqual([
            { type: "remove", items: first },
            { type: "insert", items: second },
        ]);
    });

    it("returns at once for large arrays that share one item", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);
        const second = first.map((value) => -value - 1);
        second[70_000] = 30_000;
        const patch = diffArraySequence({ first, second }) ?? [];
        expect(patch.filter((run) => run.type === "keep")).toEqual([
            { type: "keep", items: [30_000] },
        ]);
        expect(applyArrayPatch({ array: first, patch })).toEqual(second);
    });
});

describe("diffArraySequence option order", () => {
    it("throws for an invalid equals before the arrays are checked", () => {
        expect(() =>
            diffArraySequence({ first: 5, second: 5, equals: 5 } as never),
        ).toThrow(TypeError);
    });
});

describe("diffArraySequence with bad input", () => {
    it("throws when equals is not a function", () => {
        expect(() =>
            diffArraySequence({ first: [1], second: [1], equals: 5 as never }),
        ).toThrow(TypeError);
    });

    it("reads a hole as undefined", () => {
        expect(
            // eslint-disable-next-line no-sparse-arrays -- hole under test
            diffArraySequence({ first: [, 1], second: [undefined, 1] }),
        ).toEqual([{ type: "keep", items: [undefined, 1] }]);
    });
});
