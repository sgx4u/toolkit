import { describe, expect, it } from "vitest";
import type { IsSortedArgumentsType } from "./is-sorted.type.js";
import { isSorted } from "./is-sorted.js";

function* generate(): Generator<number, void, unknown> {
    yield 1;
}

describe("isSorted", () => {
    it("is true when each item is less than or equal to the next", () => {
        const isSortedArguments: IsSortedArgumentsType<number> = {
            array: [1, 2, 2, 3],
            locale: "en-US",
        };
        expect(isSorted(isSortedArguments)).toBe(true);
        expect(isSorted({ array: [1, 3, 2], locale: "en-US" })).toBe(false);
        expect(
            isSorted({
                array: [3, 2, 2, 1],
                direction: "descending",
                locale: "en-US",
            }),
        ).toBe(true);
    });

    it("accepts mixed directions and numeric order for en-US and en-IN", () => {
        const array = [
            { group: "a", label: "item2" },
            { group: "a", label: "item10" },
            { group: "b", label: "item1" },
        ];
        for (const locale of ["en-US", "en-IN"] as const) {
            expect(
                isSorted({
                    array,
                    keys: [
                        { by: "group", direction: "ascending" },
                        { by: "label", direction: "ascending", numeric: true },
                    ],
                    locale,
                }),
            ).toBe(true);
            expect(
                isSorted({
                    array: ["item1", "item10", "item2"],
                    numeric: true,
                    locale,
                }),
            ).toBe(false);
            expect(
                isSorted({
                    array: ["item1", "item10", "item2"],
                    numeric: false,
                    locale,
                }),
            ).toBe(true);
        }
    });

    it("uses nulls first and last", () => {
        expect(
            isSorted({
                array: [null, 1, 2],
                nulls: "first",
                locale: "en-US",
            }),
        ).toBe(true);
        expect(
            isSorted({
                array: [1, 2, null, Number.NaN],
                nulls: "last",
                locale: "en-US",
            }),
        ).toBe(true);
        expect(
            isSorted({
                array: [null, 1],
                nulls: "last",
                locale: "en-US",
            }),
        ).toBe(false);
        expect(
            isSorted({
                array: [2, 1, null],
                direction: "descending",
                nulls: "last",
                locale: "en-US",
            }),
        ).toBe(true);
    });

    it("treats an empty or single-item array as sorted", () => {
        expect(isSorted({ array: [] })).toBe(true);
        expect(isSorted([1])).toBe(true);
    });

    it("reads the options before the array", () => {
        expect(isSorted({ array: [1], keys: "bad" as never })).toBe(false);
        expect(isSorted({ array: [], direction: "sideways" as never })).toBe(
            false,
        );
        expect(
            isSorted({ array: null as never, nulls: "middle" as never }),
        ).toBe(false);
    });

    it("returns false for invalid input and never throws", () => {
        const invalidValues = [
            null,
            {},
            "text",
            new Uint8Array([1]),
            new Set([1]),
            generate(),
        ];
        for (const value of invalidValues) {
            expect(isSorted(value)).toBe(false);
        }
        expect(
            isSorted({ array: [1, 2], keys: "bad" as never, locale: "en-US" }),
        ).toBe(false);
        expect(
            isSorted({
                array: [1, 2],
                direction: "sideways" as never,
                locale: "en-US",
            }),
        ).toBe(false);
        expect(
            isSorted({
                array: [1, 2],
                nulls: "middle" as never,
                locale: "en-US",
            }),
        ).toBe(false);
        expect(
            isSorted({
                array: ["a", "b"],
                numeric: "yes" as never,
                locale: "en-US",
            }),
        ).toBe(false);
        expect(isSorted(generate)).toBe(false);
    });

    it("does not mutate a frozen array and reads holes as undefined", () => {
        const array = Object.freeze([1, 2, 3]);
        expect(isSorted({ array, locale: "en-US" })).toBe(true);
        expect(array).toEqual([1, 2, 3]);
        const sparse: number[] = [];
        sparse[0] = 1;
        sparse[2] = 3;
        expect(
            isSorted({ array: sparse, nulls: "last", locale: "en-US" }),
        ).toBe(false);
        expect(
            isSorted({
                array: [1, 3, undefined],
                nulls: "last",
                locale: "en-US",
            }),
        ).toBe(true);
    });
});

describe("isSorted option handling", () => {
    it("sorts without a locale using the default comparison", () => {
        expect(isSorted({ array: [1, 2, 3] })).toBe(true);
        expect(isSorted({ array: [3, 1] })).toBe(false);
    });

    it("treats strings that differ only by case as tied under base sensitivity", () => {
        expect(
            isSorted({
                array: ["a", "A", "b"],
                locale: "en-US",
                sensitivity: "base",
            }),
        ).toBe(true);
    });

    it("rethrows an error that is not a type or range error", () => {
        const boom = new Error("boom");
        expect(() =>
            isSorted({
                array: [1, 2],
                get keys(): never {
                    throw boom;
                },
            } as never),
        ).toThrow(boom);
    });

    it("reads chronologically ordered Date keys as sorted", () => {
        expect(
            isSorted({
                array: [
                    new Date("2023-06-05T00:00:00Z"),
                    new Date("2024-01-01T00:00:00Z"),
                    new Date("2024-01-02T00:00:00Z"),
                ],
                keys: [(date) => date],
            }),
        ).toBe(true);
    });

    it("accepts a bare array", () => {
        expect(isSorted([1, 2, 3])).toEqual(isSorted({ array: [1, 2, 3] }));
        // A bare array used to read as an invalid argument and return false.
        expect(isSorted([1, 2, 3])).toBe(true);
    });
});

describe("isSorted key reads", () => {
    it("reads each key once per item", () => {
        const seen: number[] = [];
        expect(
            isSorted({
                array: [1, 2, 3, 4],
                keys: [
                    (item: number) => {
                        seen.push(item);
                        return item;
                    },
                ],
            }),
        ).toBe(true);
        expect(seen).toEqual([1, 2, 3, 4]);
    });

    it("reads a later key only when the earlier keys tie", () => {
        const seen: string[] = [];
        expect(
            isSorted({
                array: [
                    { group: 1, name: "b" },
                    { group: 1, name: "c" },
                    { group: 2, name: "a" },
                ],
                keys: [
                    "group",
                    (item: { name: string }) => {
                        seen.push(item.name);
                        return item.name;
                    },
                ],
            }),
        ).toBe(true);
        expect(seen).toEqual(["b", "c"]);
    });

    it("still reports a break found by a later key", () => {
        expect(
            isSorted({
                array: [
                    { group: 1, name: "c" },
                    { group: 1, name: "b" },
                ],
                keys: ["group", "name"],
            }),
        ).toBe(false);
    });
});
