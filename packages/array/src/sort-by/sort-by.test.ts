import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { SortByArgumentsType } from "./sort-by.type.js";
import { sortBy } from "./sort-by.js";
import { isPermutationOf } from "../is-permutation-of/is-permutation-of.js";
import { isSorted } from "../is-sorted/is-sorted.js";

type RowType = {
    group: string;
    score: number;
    order: number;
};

function* generate(): Generator<number, void, unknown> {
    yield 1;
}

describe("sortBy", () => {
    it("sorts by later keys after earlier keys tie", () => {
        const rows: RowType[] = [
            { group: "b", score: 1, order: 1 },
            { group: "a", score: 2, order: 2 },
            { group: "b", score: 3, order: 3 },
            { group: "a", score: 1, order: 4 },
        ];
        const sortByArguments: SortByArgumentsType<RowType> = {
            array: rows,
            keys: [
                { by: "group", direction: "ascending" },
                { by: "score", direction: "descending" },
            ],
            locale: "en-US",
        };
        const result = sortBy(sortByArguments);
        expect(result?.map((row) => row.order)).toEqual([2, 4, 3, 1]);
        expect(result).not.toBe(rows);
    });

    it("keeps the original order when keys are equal", () => {
        const array = [
            { name: "same", order: 1 },
            { name: "same", order: 2 },
            { name: "same", order: 3 },
        ];
        const result = sortBy({
            array,
            keys: ["name"],
            locale: "en-US",
        });
        expect(result?.map((row) => row.order)).toEqual([1, 2, 3]);
    });

    it("places nullish and NaN keys first or last without flipping for direction", () => {
        expect(
            sortBy({
                array: [1, null, 3, undefined, 2],
                keys: [(item: number | null | undefined) => item],
                nulls: "first",
                locale: "en-US",
            }),
        ).toEqual([null, undefined, 1, 2, 3]);
        expect(
            sortBy({
                array: [1, null, 3, undefined, 2, Number.NaN],
                keys: [(item: number | null | undefined) => item],
                nulls: "last",
                locale: "en-US",
            }),
        ).toEqual([1, 2, 3, null, undefined, Number.NaN]);
        expect(
            sortBy({
                array: [1, null, 2],
                keys: [
                    {
                        by: (item: number | null) => item,
                        direction: "descending",
                    },
                ],
                nulls: "last",
                locale: "en-US",
            }),
        ).toEqual([2, 1, null]);
        expect(
            sortBy({
                array: [1, null, 2],
                keys: [
                    {
                        by: (item: number | null) => item,
                        direction: "descending",
                    },
                ],
                nulls: "first",
                locale: "en-US",
            }),
        ).toEqual([null, 2, 1]);
    });

    it('sorts "item2" before "item10" for en-US and en-IN when numeric is true', () => {
        for (const locale of ["en-US", "en-IN"] as const) {
            expect(
                sortBy({
                    array: ["item10", "item2", "item1"],
                    keys: [(item: string) => item],
                    numeric: true,
                    locale,
                }),
            ).toEqual(["item1", "item2", "item10"]);
        }
        expect(
            sortBy({
                array: ["item10", "item2"],
                keys: [(item: string) => item],
                numeric: false,
                locale: "en-US",
            }),
        ).toEqual(["item10", "item2"]);
    });

    it.each([
        {
            scenario: "bigints beyond the safe integer range",
            array: [10n ** 20n, -(10n ** 20n), 5n],
            expected: [-(10n ** 20n), 5n, 10n ** 20n],
        },
        {
            scenario: "booleans with false before true",
            array: [true, false, true, false],
            expected: [false, false, true, true],
        },
        {
            scenario: "negative, zero and fractional numbers",
            array: [0.5, -1, 0, -0.5, 2],
            expected: [-1, -0.5, 0, 0.5, 2],
        },
        {
            scenario: "strings by locale order",
            array: ["b", "a", "C"],
            expected: ["a", "b", "C"],
        },
        {
            scenario: "numbers sorted as numbers, not as text",
            array: [10, 9, 100, 1],
            expected: [1, 9, 10, 100],
        },
    ])("sorts $scenario", ({ array, expected }) => {
        expect(sortBy({ array, keys: [(item: unknown) => item] })).toEqual(
            expected,
        );
    });

    it("treats case differences as ties only under base sensitivity", () => {
        const array = ["A", "a"];
        const keys = [(item: string) => item];

        expect(
            sortBy({ array, keys, sensitivity: "base", locale: "en-US" }),
        ).toEqual(["A", "a"]);
        expect(
            sortBy({ array, keys, sensitivity: "variant", locale: "en-US" }),
        ).toEqual(["a", "A"]);
    });

    it("lets a key object override the direction, locale and nulls of the call", () => {
        const rows = [
            { name: "b", rank: 2 },
            { name: "a", rank: 2 },
            { name: "c", rank: undefined },
            { name: "d", rank: 1 },
        ];

        expect(
            sortBy({
                array: rows,
                keys: [
                    { by: "rank", direction: "descending", nulls: "first" },
                    { by: "name", direction: "ascending" },
                ],
            })?.map((row) => row.name),
        ).toEqual(["c", "a", "b", "d"]);
        expect(
            sortBy({
                array: rows,
                keys: ["rank", { by: "name", direction: "descending" }],
                nulls: "last",
            })?.map((row) => row.name),
        ).toEqual(["d", "b", "a", "c"]);
    });

    it("accepts a list of locale tags on a key", () => {
        expect(
            sortBy({
                array: ["b", "a"],
                keys: [{ by: (item: string) => item, locale: ["de", "en"] }],
            }),
        ).toEqual(["a", "b"]);
        expect(() =>
            sortBy({
                array: ["b", "a"],
                keys: [
                    {
                        by: (item: string) => item,
                        locale: [1] as unknown as string[],
                    },
                ],
            }),
        ).toThrow(TypeError);
        expect(() =>
            sortBy({
                array: ["b", "a"],
                keys: [
                    {
                        by: (item: string) => item,
                        locale: "not_a_locale!!",
                    },
                ],
            }),
        ).toThrow(RangeError);
    });

    it.each([
        { scenario: "null", key: null },
        { scenario: "a boolean", key: true },
        { scenario: "an object without by", key: {} },
    ])("throws a TypeError for a key that is $scenario", ({ key }) => {
        expect(() => sortBy({ array: [2, 1], keys: [key as never] })).toThrow(
            TypeError,
        );
    });

    it("returns a shallow copy when keys is empty", () => {
        const array = [{ name: "b" }, { name: "a" }];
        const result = sortBy({ array, keys: [], locale: "en-US" });
        expect(result).toEqual(array);
        expect(result).not.toBe(array);
        const sparse: number[] = [];
        sparse[0] = 1;
        sparse[2] = 3;
        expect(sortBy({ array: sparse, keys: [], locale: "en-US" })).toEqual([
            1,
            undefined,
            3,
        ]);
    });

    it("returns an empty array for an empty array", () => {
        const array: number[] = [];
        const result = sortBy({
            array,
            keys: [(item) => item],
            locale: "en-US",
        });
        expect(result).toEqual([]);
        expect(result).not.toBe(array);
    });

    it("returns undefined for a non-array and does not mutate a frozen array", () => {
        expect(sortBy(null)).toBeUndefined();
        expect(sortBy("text")).toBeUndefined();
        expect(sortBy(generate)).toBeUndefined();
        expect(
            sortBy({ array: "text" as never, keys: [(item: unknown) => item] }),
        ).toBeUndefined();
        expect(
            sortBy({
                array: new Uint8Array([1]) as never,
                keys: [(item: unknown) => item],
            }),
        ).toBeUndefined();
        expect(
            sortBy({
                array: new Set([1]) as never,
                keys: [(item: unknown) => item],
            }),
        ).toBeUndefined();
        expect(
            sortBy({
                array: generate() as never,
                keys: [(item: unknown) => item],
            }),
        ).toBeUndefined();
        expect(sortBy({ array: {} as never, keys: ["name"] })).toBeUndefined();
        const array = Object.freeze([{ name: "b" }, { name: "a" }]);
        expect(sortBy({ array, keys: ["name"], locale: "en-US" })).toEqual([
            { name: "a" },
            { name: "b" },
        ]);
        expect(array).toEqual([{ name: "b" }, { name: "a" }]);
    });

    it("reads each key once with the original index", () => {
        const indexes: number[] = [];
        sortBy({
            array: ["b", "c", "a"],
            keys: [
                (item: string, index: number) => {
                    indexes.push(index);
                    return item;
                },
            ],
            locale: "en-US",
        });
        expect(indexes).toEqual([0, 1, 2]);
    });

    it("throws when keys or a sort option is invalid", () => {
        expect(() => sortBy({ array: [1] } as never)).toThrow(TypeError);
        expect(() => sortBy({ array: [1], keys: "name" as never })).toThrow(
            TypeError,
        );
        expect(() =>
            sortBy({ array: "text" as never, keys: "name" as never }),
        ).toThrow(TypeError);
        expect(() =>
            sortBy({
                array: [1, 2],
                keys: [(item: number) => item],
                direction: "sideways" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            sortBy({
                array: [1, 2],
                keys: [
                    {
                        by: (item: number) => item,
                        direction: "sideways" as never,
                    },
                ],
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            sortBy({
                array: [1, 2],
                keys: [(item: number) => item],
                sensitivity: "high" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            sortBy({
                array: [1, 2],
                keys: [(item: number) => item],
                nulls: "middle" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            sortBy({
                array: [1, 2],
                keys: [(item: number) => item],
                numeric: "yes" as never,
                locale: "en-US",
            }),
        ).toThrow(TypeError);
        expect(() =>
            sortBy({
                array: ["a"],
                keys: [(item: string) => item],
                locale: "!!!" as never,
            }),
        ).toThrow(RangeError);
    });

    it("returns a sorted permutation of the input", () => {
        fc.assert(
            fc.property(fc.array(fc.integer(), { maxLength: 20 }), (values) => {
                const keys = [(item: number) => item];
                const sorted = sortBy({ array: values, keys });
                expect(isSorted({ array: sorted ?? [] })).toBe(true);
                expect(
                    isPermutationOf({
                        array: sorted ?? [],
                        other: values,
                    }),
                ).toBe(true);
            }),
            { numRuns: 25, seed: 1 },
        );
    });

    it("orders Date keys by time, not by their text", () => {
        const dates = [
            new Date("2024-01-01T00:00:00Z"),
            new Date("2024-01-02T00:00:00Z"),
            new Date("2023-06-05T00:00:00Z"),
        ];
        expect(
            sortBy({ array: dates, keys: [(date) => date] })?.map((date) =>
                date.toISOString().slice(0, 10),
            ),
        ).toEqual(["2023-06-05", "2024-01-01", "2024-01-02"]);
    });

    it("orders Date keys from another realm by time", () => {
        // A Date made in another realm fails `instanceof Date` but keeps its
        // internal time slot; a Date with a foreign prototype has that shape.
        const foreignDate = (iso: string): Date =>
            Object.setPrototypeOf(new Date(iso), Object.prototype) as Date;
        const dates = [
            foreignDate("2024-01-02T00:00:00Z"),
            foreignDate("2023-06-05T00:00:00Z"),
            foreignDate("invalid"),
            foreignDate("2024-01-01T00:00:00Z"),
        ];
        expect(
            sortBy({ array: dates, keys: [(date) => date] })?.map((date) => {
                const time = Date.prototype.getTime.call(date);
                return Number.isNaN(time)
                    ? "invalid"
                    : new Date(time).toISOString().slice(0, 10);
            }),
        ).toEqual(["2023-06-05", "2024-01-01", "2024-01-02", "invalid"]);
    });

    it("orders an object that only looks like a Date as text", () => {
        const notADate = Object.create(Date.prototype) as Date;
        expect(
            sortBy({
                array: [notADate, new Date(0)],
                keys: [(value) => value],
            }),
        ).toEqual([new Date(0), notADate]);
        const forgedTag = { [Symbol.toStringTag]: "Date" };
        expect(
            sortBy({
                array: [forgedTag, new Date(0)] as unknown[],
                keys: [(value) => value],
            }),
        ).toEqual([new Date(0), forgedTag]);
    });

    it("orders numbers and bigints together by value", () => {
        expect(
            sortBy({ array: [10n, 9, 10, 1n, 2], keys: [(value) => value] }),
        ).toEqual([1n, 2, 9, 10n, 10]);
    });

    it("gives one order for mixed number and string keys whatever the input order", () => {
        const sorted = (array: (number | string)[]): (number | string)[] =>
            sortBy({ array, keys: [(value) => value] }) ?? [];
        expect(sorted([2, 10, "1a"])).toEqual([2, 10, "1a"]);
        expect(sorted([10, "1a", 2])).toEqual([2, 10, "1a"]);
        expect(sorted(["1a", 2, 10])).toEqual([2, 10, "1a"]);
    });

    it("reads a hole in keys or a key locale as undefined", () => {
        const array = [
            { a: 1, b: 2 },
            { a: 1, b: 1 },
        ];
        // eslint-disable-next-line no-sparse-arrays -- the hole is the input under test
        expect(() => sortBy({ array, keys: ["a", , "b"] })).toThrow(
            new TypeError(
                'sortBy: expected "keys[1]" to be a property key, a function, or a key object, but received undefined.',
            ),
        );
        expect(() =>
            sortBy({
                array: ["b", "a"],
                // eslint-disable-next-line no-sparse-arrays -- the hole is the input under test
                keys: [{ by: (item: string) => item, locale: ["en", , "fr"] }],
            }),
        ).toThrow(
            new TypeError(
                'sortBy: expected "keys[0].locale" to be a BCP 47 language tag or a list of tags, but received an array of length 3.',
            ),
        );
    });
});

describe("sortBy key errors", () => {
    const by = (item: number): number => item;
    it.each([
        {
            keys: [by, null],
            error: new TypeError(
                'sortBy: expected "keys[1]" to be a property key, a function, or a key object, but received null.',
            ),
        },
        {
            keys: [{}],
            error: new TypeError(
                'sortBy: expected "keys[0].by" to be a property key or a function, but received undefined.',
            ),
        },
        {
            keys: [by, { by, direction: "up" }],
            error: new RangeError(
                'sortBy: expected "keys[1].direction" to be "ascending" or "descending", but received "up".',
            ),
        },
        {
            keys: [{ by, sensitivity: "loose" }],
            error: new RangeError(
                'sortBy: expected "keys[0].sensitivity" to be "base", "accent", "case", or "variant", but received "loose".',
            ),
        },
        {
            keys: [{ by, nulls: "middle" }],
            error: new RangeError(
                'sortBy: expected "keys[0].nulls" to be "first" or "last", but received "middle".',
            ),
        },
        {
            keys: [{ by, numeric: 1 }],
            error: new TypeError(
                'sortBy: expected "keys[0].numeric" to be a boolean, but received 1.',
            ),
        },
        {
            keys: [{ by, locale: 1 }],
            error: new TypeError(
                'sortBy: expected "keys[0].locale" to be a BCP 47 language tag or a list of tags, but received 1.',
            ),
        },
        {
            keys: [{ by, locale: "not a tag" }],
            error: new RangeError(
                'sortBy: expected "keys[0].locale" to be a BCP 47 language tag or a list of tags, but received "not a tag".',
            ),
        },
    ])("names the key position for $keys", ({ keys, error }) => {
        expect(() => sortBy({ array: [1], keys } as never)).toThrow(error);
    });
});

describe("sortBy keys that cannot become a primitive value", () => {
    it("lets the engine's TypeError through", () => {
        const key = Object.create(null) as object;
        expect(() => sortBy({ array: [1, 2], keys: [() => key] })).toThrow(
            TypeError,
        );
    });
});
