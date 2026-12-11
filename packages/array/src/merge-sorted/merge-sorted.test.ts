import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { MergeSortedArgumentsType } from "./merge-sorted.type.js";
import { mergeSorted } from "./merge-sorted.js";
import { isPermutationOf } from "../is-permutation-of/is-permutation-of.js";
import { isSorted } from "../is-sorted/is-sorted.js";
import { sortBy } from "../sort-by/sort-by.js";

function* generate(): Generator<number, void, unknown> {
    yield 1;
}

describe("mergeSorted", () => {
    it("takes from the first array when the keys tie", () => {
        const first = [
            { id: 1, source: "first" },
            { id: 3, source: "first" },
        ];
        const second = [
            { id: 2, source: "second" },
            { id: 3, source: "second" },
            { id: 4, source: "second" },
        ];
        const mergeSortedArguments: MergeSortedArgumentsType<{
            id: number;
            source: string;
        }> = {
            first,
            second,
            by: "id",
            locale: "en-US",
        };
        const result = mergeSorted(mergeSortedArguments);
        expect(result).toEqual([
            { id: 1, source: "first" },
            { id: 2, source: "second" },
            { id: 3, source: "first" },
            { id: 3, source: "second" },
            { id: 4, source: "second" },
        ]);
        expect(result).not.toBe(first);
        expect(result).not.toBe(second);
    });

    it("merges numbers and uses numeric string order", () => {
        expect(
            mergeSorted({
                first: [1, 3, 5],
                second: [2, 3, 4],
                locale: "en-US",
            }),
        ).toEqual([1, 2, 3, 3, 4, 5]);
        for (const locale of ["en-US", "en-IN"] as const) {
            expect(
                mergeSorted({
                    first: ["item1", "item10"],
                    second: ["item2", "item3"],
                    numeric: true,
                    locale,
                }),
            ).toEqual(["item1", "item2", "item3", "item10"]);
        }
    });

    it("copies the other side when one side is empty", () => {
        const first = [1, 2];
        const result = mergeSorted({
            first,
            second: [],
            locale: "en-US",
        });
        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(first);
        expect(mergeSorted({ first: [], second: [], locale: "en-US" })).toEqual(
            [],
        );
    });

    it("returns undefined when either side is not an array", () => {
        expect(mergeSorted(null)).toBeUndefined();
        expect(mergeSorted({})).toBeUndefined();
        expect(mergeSorted("text")).toBeUndefined();
        expect(mergeSorted(new Uint8Array([1]))).toBeUndefined();
        expect(mergeSorted(new Set([1]))).toBeUndefined();
        expect(mergeSorted(generate())).toBeUndefined();
        expect(
            mergeSorted({ first: [1], second: "no" as never, locale: "en-US" }),
        ).toBeUndefined();
        expect(
            mergeSorted({ first: "no" as never, second: [1], locale: "en-US" }),
        ).toBeUndefined();
    });

    it("does not mutate frozen inputs and reads holes as undefined", () => {
        const first = Object.freeze([1, 4]);
        const second = Object.freeze([2, 3]);
        expect(mergeSorted({ first, second, locale: "en-US" })).toEqual([
            1, 2, 3, 4,
        ]);
        expect(first).toEqual([1, 4]);
        const sparse: number[] = [];
        sparse[0] = 1;
        sparse[2] = 3;
        expect(
            mergeSorted({ first: sparse, second: [2], locale: "en-US" }),
        ).toEqual([1, 2, undefined, 3]);
    });

    it("throws when by or numeric is invalid", () => {
        expect(() =>
            mergeSorted({
                first: [1],
                second: [2],
                by: {} as never,
                locale: "en-US",
            }),
        ).toThrow(TypeError);
        expect(() =>
            mergeSorted({
                first: [1],
                second: [2],
                numeric: "yes" as never,
                locale: "en-US",
            }),
        ).toThrow(TypeError);
        expect(() =>
            mergeSorted({
                first: "no" as never,
                second: "no" as never,
                by: null as never,
            }),
        ).toThrow(TypeError);
    });

    it("is a sorted permutation of the two inputs", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { maxLength: 12 }),
                fc.array(fc.integer(), { maxLength: 12 }),
                (left, right) => {
                    const keys = [(item: number) => item];
                    const first = sortBy({ array: left, keys }) ?? [];
                    const second = sortBy({ array: right, keys }) ?? [];
                    const merged = mergeSorted({ first, second });
                    expect(isSorted({ array: merged ?? [] })).toBe(true);
                    expect(
                        isPermutationOf({
                            array: merged ?? [],
                            other: [...first, ...second],
                        }),
                    ).toBe(true);
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });

    it("merges arrays sorted descending with nulls first", () => {
        expect(
            mergeSorted({
                first: [null, 4, 2],
                second: [null, 3, 1],
                direction: "descending",
                nulls: "first",
            }),
        ).toEqual([null, null, 4, 3, 2, 1]);
    });
});

describe("mergeSorted sensitivity", () => {
    it("keeps first ahead only for keys the sensitivity treats as equal", () => {
        const first = ["A"];
        const second = ["a"];
        expect(mergeSorted({ first, second, locale: "en" })).toEqual([
            "a",
            "A",
        ]);
        expect(
            mergeSorted({ first, second, locale: "en", sensitivity: "base" }),
        ).toEqual(["A", "a"]);
    });
});

describe("mergeSorted key reads", () => {
    it("reads each compared item's key once", () => {
        const seen: number[] = [];
        expect(
            mergeSorted({
                first: [1, 3, 5],
                second: [2, 4, 6],
                by: (item: number) => {
                    seen.push(item);
                    return item;
                },
            }),
        ).toEqual([1, 2, 3, 4, 5, 6]);
        expect(seen).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("does not read the keys when either side is empty", () => {
        const seen: number[] = [];
        const by = (item: number) => {
            seen.push(item);
            return item;
        };
        expect(mergeSorted({ first: [], second: [1, 2], by })).toEqual([1, 2]);
        expect(mergeSorted({ first: [1, 2], second: [], by })).toEqual([1, 2]);
        expect(seen).toEqual([]);
    });
});
