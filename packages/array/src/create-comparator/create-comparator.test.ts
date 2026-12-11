import { describe, expect, it } from "vitest";
import type { CreateComparatorArgumentsType } from "./create-comparator.type.js";
import { createComparator } from "./create-comparator.js";

describe("createComparator", () => {
    it("returns -1, 0, or 1 and calls the iteratee with index 0", () => {
        const seen: Array<{ index: number; array: readonly string[] }> = [];
        const createComparatorArguments: CreateComparatorArgumentsType<string> =
            {
                keys: [
                    (item, index, array) => {
                        seen.push({ index, array });
                        return item;
                    },
                ],
                locale: "en-US",
            };
        const comparator = createComparator(createComparatorArguments);
        expect(comparator("a", "b")).toBe(-1);
        expect(comparator("b", "a")).toBe(1);
        expect(comparator("a", "a")).toBe(0);
        expect(seen).toEqual([
            { index: 0, array: ["a"] },
            { index: 0, array: ["b"] },
            { index: 0, array: ["b"] },
            { index: 0, array: ["a"] },
            { index: 0, array: ["a"] },
            { index: 0, array: ["a"] },
        ]);
    });

    it("uses mixed directions and numeric order for en-US and en-IN", () => {
        const rows = [
            { group: "b", label: "item10" },
            { group: "a", label: "item2" },
            { group: "a", label: "item10" },
        ];
        for (const locale of ["en-US", "en-IN"] as const) {
            const comparator = createComparator({
                keys: [
                    { by: "group", direction: "ascending" },
                    { by: "label", direction: "ascending", numeric: true },
                ],
                locale,
            });
            const sorted = rows.toSorted(comparator);
            expect(sorted).toEqual([
                { group: "a", label: "item2" },
                { group: "a", label: "item10" },
                { group: "b", label: "item10" },
            ]);
        }
    });

    it("places nulls first or last without flipping for direction", () => {
        const first = createComparator<number | null>({
            keys: [(item) => item],
            nulls: "first",
            locale: "en-US",
        });
        expect(first(null, 1)).toBe(-1);
        expect(first(1, null)).toBe(1);
        const last = createComparator<number | null>({
            keys: [{ by: (item) => item, direction: "descending" }],
            nulls: "last",
            locale: "en-US",
        });
        expect(last(null, 1)).toBe(1);
        expect(last(2, 1)).toBe(-1);
    });

    it("treats every pair as a tie when keys is empty", () => {
        const comparator = createComparator<number>({
            keys: [],
            locale: "en-US",
        });
        expect(comparator(2, 1)).toBe(0);
    });

    it("throws when keys or an option is invalid and does not return undefined", () => {
        expect(() => createComparator(null as never)).toThrow(TypeError);
        expect(() => createComparator({} as never)).toThrow(TypeError);
        expect(() =>
            createComparator({ keys: "name" as never, locale: "en-US" }),
        ).toThrow(TypeError);
        expect(() =>
            createComparator({
                keys: [(item: number) => item],
                direction: "sideways" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            createComparator({
                keys: [(item: number) => item],
                sensitivity: "high" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
        expect(() =>
            createComparator({
                keys: [(item: number) => item],
                nulls: "middle" as never,
                locale: "en-US",
            }),
        ).toThrow(RangeError);
    });
});

describe("createComparator numeric option", () => {
    it("orders digit runs by value when numeric is true", () => {
        const comparator = createComparator<string>({
            keys: [(item) => item],
            locale: "en-US",
            numeric: true,
        });
        expect(comparator("a2", "a10")).toBe(-1);
        const textComparator = createComparator<string>({
            keys: [(item) => item],
            locale: "en-US",
            numeric: false,
        });
        expect(textComparator("a2", "a10")).toBe(1);
    });
});

describe("createComparator across value kinds and key shapes", () => {
    it.each([
        { scenario: "bigint ascending", left: 1n, right: 2n, expected: -1 },
        { scenario: "bigint descending", left: 2n, right: 1n, expected: 1 },
        { scenario: "bigint tie", left: 1n, right: 1n, expected: 0 },
    ])("compares $scenario", ({ left, right, expected }) => {
        const comparator = createComparator<bigint>({ keys: [(item) => item] });
        expect(comparator(left, right)).toBe(expected);
    });

    it("reads a numeric index as a key", () => {
        const comparator = createComparator<number[]>({ keys: [0] });
        expect(comparator([2], [1])).toBe(1);
        expect(comparator([1], [2])).toBe(-1);
    });

    it("throws a type error when a key's numeric option is not a boolean", () => {
        expect(() =>
            createComparator({
                keys: [{ by: "name", numeric: "yes" as never }],
            }),
        ).toThrow(TypeError);
    });

    it("rejects a hole in keys when it is created", () => {
        // eslint-disable-next-line no-sparse-arrays -- the hole is the input under test
        expect(() => createComparator({ keys: ["a", , "b"] as never })).toThrow(
            TypeError,
        );
    });

    it("asks for the arguments object when given a bare array of keys", () => {
        expect(() => createComparator(["a"] as never)).toThrow(
            new TypeError(
                'createComparator: expected "arguments" to be an arguments object such as { keys }, but received an array of length 1.',
            ),
        );
    });
});

describe("createComparator key errors", () => {
    const by = (item: number): number => item;
    it.each([
        {
            keys: [by, null],
            error: new TypeError(
                'createComparator: expected "keys[1]" to be a property key, a function, or a key object, but received null.',
            ),
        },
        {
            keys: [{}],
            error: new TypeError(
                'createComparator: expected "keys[0].by" to be a property key or a function, but received undefined.',
            ),
        },
        {
            keys: [by, { by, direction: "up" }],
            error: new RangeError(
                'createComparator: expected "keys[1].direction" to be "ascending" or "descending", but received "up".',
            ),
        },
        {
            keys: [{ by, sensitivity: "loose" }],
            error: new RangeError(
                'createComparator: expected "keys[0].sensitivity" to be "base", "accent", "case", or "variant", but received "loose".',
            ),
        },
        {
            keys: [{ by, nulls: "middle" }],
            error: new RangeError(
                'createComparator: expected "keys[0].nulls" to be "first" or "last", but received "middle".',
            ),
        },
        {
            keys: [{ by, numeric: 1 }],
            error: new TypeError(
                'createComparator: expected "keys[0].numeric" to be a boolean, but received 1.',
            ),
        },
        {
            keys: [{ by, locale: 1 }],
            error: new TypeError(
                'createComparator: expected "keys[0].locale" to be a BCP 47 language tag or a list of tags, but received 1.',
            ),
        },
        {
            keys: [{ by, locale: "not a tag" }],
            error: new RangeError(
                'createComparator: expected "keys[0].locale" to be a BCP 47 language tag or a list of tags, but received "not a tag".',
            ),
        },
    ])("names the key position for $keys", ({ keys, error }) => {
        expect(() => createComparator({ keys } as never)).toThrow(error);
    });
});
