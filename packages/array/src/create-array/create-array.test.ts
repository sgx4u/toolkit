import { describe, expect, it } from "vitest";
import { createArray } from "./create-array.js";
import * as root from "../index.js";
import * as asyncEntry from "../async.js";
import * as combinatorics from "../combinatorics.js";

describe("createArray", () => {
    it("binds equals without changing the standalone function", () => {
        const byIdentity = ({
            left,
            right,
        }: {
            left: unknown;
            right: unknown;
        }): boolean =>
            typeof left === "object" &&
            left !== null &&
            typeof right === "object" &&
            right !== null &&
            "id" in left &&
            "id" in right &&
            left.id === right.id;
        const arrays = createArray({ equals: byIdentity });
        const first = { id: 1 };
        const second = { id: 1 };
        expect(
            arrays.isEqualArray({
                first: [first],
                second: [second],
            }),
        ).toBe(true);
        expect(
            root.isEqualArray({
                first: [first],
                second: [second],
            }),
        ).toBe(false);
    });

    it("lets a per-call equals replace the bound one", () => {
        const arrays = createArray({
            equals: () => false,
        });
        expect(
            arrays.isEqualArray({
                first: [1],
                second: [1],
                equals: ({ left, right }) => Object.is(left, right),
            }),
        ).toBe(true);
    });

    it("uses a bound random and lets seed win on that call", () => {
        const arrays = createArray({
            random: () => 0,
        });
        const first = arrays.shuffleItems([1, 2, 3, 4]);
        const second = arrays.shuffleItems([1, 2, 3, 4]);
        expect(second).toEqual(first);
        const seeded = arrays.shuffleItems({
            array: [1, 2, 3, 4],
            seed: 7,
        });
        const seededAgain = createArray().shuffleItems({
            array: [1, 2, 3, 4],
            seed: 7,
        });
        expect(seeded).toEqual(seededAgain);
    });

    it("applies a bound collator sensitivity to natural sort", () => {
        const arrays = createArray({ locale: "en", sensitivity: "base" });
        const array = ["b", "A", "a"];

        expect(arrays.sortNatural({ array })).toEqual(["A", "a", "b"]);
        expect(arrays.sortNatural({ array, sensitivity: "variant" })).toEqual([
            "a",
            "A",
            "b",
        ]);
    });

    it("keeps two instances isolated", () => {
        const numeric = createArray({ numeric: true, locale: "en-US" });
        const text = createArray({ numeric: false, locale: "en-US" });
        const values = ["item10", "item2"];
        expect(
            numeric.sortBy({
                array: values,
                keys: [(item: string) => item],
            }),
        ).toEqual(["item2", "item10"]);
        expect(
            text.sortBy({
                array: values,
                keys: [(item: string) => item],
            }),
        ).toEqual(["item10", "item2"]);
    });

    it("freezes the toolkit and rejects invalid config", () => {
        const arrays = createArray();
        expect(Object.isFrozen(arrays)).toBe(true);
        expect(() => createArray({ concurrency: 0 })).toThrow(RangeError);
        expect(() =>
            createArray({ random: "math" as unknown as () => number }),
        ).toThrow(TypeError);
        expect(() => createArray(null as unknown as undefined)).toThrow(
            TypeError,
        );
    });

    it.each([
        {
            config: { equals: 1 },
            error: new TypeError(
                'createArray: expected "config.equals" to be a function, but received 1.',
            ),
        },
        {
            config: { locale: 1 },
            error: new TypeError(
                'createArray: expected "config.locale" to be a BCP 47 language tag or a list of tags, but received 1.',
            ),
        },
        {
            config: { locale: "not a tag" },
            error: new RangeError(
                'createArray: expected "config.locale" to be a BCP 47 language tag or a list of tags, but received "not a tag".',
            ),
        },
        {
            config: { numeric: 1 },
            error: new TypeError(
                'createArray: expected "config.numeric" to be a boolean, but received 1.',
            ),
        },
        {
            config: { sensitivity: "loose" },
            error: new RangeError(
                'createArray: expected "config.sensitivity" to be "base", "accent", "case", or "variant", but received "loose".',
            ),
        },
        {
            config: { nulls: "middle" },
            error: new RangeError(
                'createArray: expected "config.nulls" to be "first" or "last", but received "middle".',
            ),
        },
        {
            config: { random: 1 },
            error: new TypeError(
                'createArray: expected "config.random" to be a function, but received 1.',
            ),
        },
        {
            config: { concurrency: 0 },
            error: new RangeError(
                'createArray: expected "config.concurrency" to be a positive finite integer or Infinity, but received 0.',
            ),
        },
    ])("prefixes the field with config. for $config", ({ config, error }) => {
        expect(() => createArray(config as never)).toThrow(error);
    });

    it("does not publish async or combinatorics helpers from the root", () => {
        expect("mapAsync" in root).toBe(false);
        expect("getPermutations" in root).toBe(false);
        expect("createAsyncArray" in root).toBe(false);
        expect(typeof root.createArray).toBe("function");
        expect(typeof asyncEntry.mapAsync).toBe("function");
        expect(typeof combinatorics.getPermutations).toBe("function");
    });
});

describe("createArray bound functions with input that is not an object", () => {
    const equals = ({ left, right }: { left: unknown; right: unknown }) =>
        left === right;

    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
        {
            scenario: "an array for a function without a bare array form",
            input: [1],
        },
    ])("passes $scenario through unchanged", ({ input }) => {
        const arrays = createArray({ equals });
        expect(arrays.withoutValues(input as never)).toBeUndefined();
    });
});

describe("createArray config", () => {
    it("accepts every sort option and a locale list", () => {
        expect(
            Object.isFrozen(
                createArray({
                    locale: ["en-US", "de"],
                    numeric: true,
                    sensitivity: "base",
                    nulls: "first",
                }),
            ),
        ).toBe(true);
        expect(Object.isFrozen(createArray({ locale: "en-US" }))).toBe(true);
    });

    it.each([
        {
            scenario: "equals is not a function",
            config: { equals: "same" },
            errorClass: TypeError,
        },
        {
            scenario: "numeric is not a boolean",
            config: { numeric: "yes" },
            errorClass: TypeError,
        },
        {
            scenario: "locale is a number",
            config: { locale: 5 },
            errorClass: TypeError,
        },
        {
            scenario: "a locale tag is not a string",
            config: { locale: [1] },
            errorClass: TypeError,
        },
    ])("throws when $scenario", ({ config, errorClass }) => {
        expect(() => createArray(config as never)).toThrow(errorClass);
    });

    it("applies bound sort options to the sort and sorted-search functions", () => {
        const arrays = createArray({
            numeric: true,
            nulls: "first",
            locale: "en",
        });
        expect(
            arrays.sortBy({
                array: ["item10", null, "item2"],
                keys: [(value) => value],
            }),
        ).toEqual([null, "item2", "item10"]);
        expect(arrays.isSorted({ array: [null, "item2", "item10"] })).toBe(
            true,
        );
        expect(
            arrays.insertSorted({ array: ["item2", "item10"], value: "item3" }),
        ).toEqual(["item2", "item3", "item10"]);
        expect(
            arrays.getSortedInsertIndex({
                array: [null, "item2", "item10"],
                value: "item3",
            }),
        ).toBe(2);
        expect(
            arrays.binarySearch({
                array: ["item2", "item10"],
                value: "item10",
            }),
        ).toBe(1);
        expect(
            arrays.mergeSorted({ first: [null, "item2"], second: ["item10"] }),
        ).toEqual([null, "item2", "item10"]);
    });

    it("keeps argument fields that the object inherits, as the standalone functions do", () => {
        class Arguments {
            get array(): number[] {
                return [3, 1, 3];
            }
        }
        const arrays = createArray({
            equals: ({ left, right }) => left === right,
        });
        expect(arrays.getUniqueItems(new Arguments() as never)).toEqual([3, 1]);
    });

    it("binds defaults onto a frozen argument object with an explicit undefined field", () => {
        const arrays = createArray({ locale: "en" });
        const input = Object.freeze({
            array: ["b", "a"],
            locale: undefined,
        });
        expect(arrays.sortNatural(input)).toEqual(["a", "b"]);
        expect(input.locale).toBeUndefined();
    });

    it("leaves diffArraysByKey's equals unbound, since there it compares items that share a key", () => {
        const arrays = createArray({
            equals: ({ left, right }) =>
                (left as { id: number }).id === (right as { id: number }).id,
        });
        expect(
            arrays.diffArraysByKey({
                first: [{ id: 1, name: "a" }],
                second: [{ id: 1, name: "b" }],
                key: "id",
            })?.updated,
        ).toEqual([
            { previous: { id: 1, name: "a" }, next: { id: 1, name: "b" } },
        ]);
    });

    it("binds nulls and sensitivity into sorted search, matching the bound sorts", () => {
        const arrays = createArray({ nulls: "first", sensitivity: "base" });
        const sorted = arrays.sortBy({
            array: [2, null, 1],
            keys: [(value) => value],
        }) as (number | null)[];
        expect(sorted).toEqual([null, 1, 2]);
        expect(arrays.binarySearch({ array: sorted, value: 2 })).toBe(2);
        expect(arrays.insertSorted({ array: sorted, value: 0 })).toEqual([
            null,
            0,
            1,
            2,
        ]);
        expect(
            arrays.getSortedInsertIndex({ array: ["a", "c"], value: "A" }),
        ).toBe(0);
        expect(
            arrays.getSortedLastInsertIndex({ array: ["a", "c"], value: "A" }),
        ).toBe(1);
        expect(
            arrays.mergeSorted({ first: [null, 3], second: [null, 1] }),
        ).toEqual([null, null, 1, 3]);
    });

    it("binds config into a bare array for the functions that accept one", () => {
        const arrays = createArray({
            equals: ({ left, right }) => String(left) === String(right),
            numeric: true,
        });
        expect(arrays.isUnique([1, "1"])).toBe(false);
        expect(arrays.findDuplicateItems([1, "1"])).toEqual([1]);
        expect(arrays.findDuplicateIndexes([1, "1"])).toEqual([0, 1]);
        expect(arrays.isSorted(["item2", "item10"])).toBe(true);
        expect(arrays.sortNatural(["item10", "item2"])).toEqual([
            "item2",
            "item10",
        ]);
    });

    it("binds the config equals into a bare list of arrays", () => {
        const arrays = createArray({
            equals: ({ left, right }) => String(left) === String(right),
        });
        expect(arrays.getUnion([[1], ["1", 2]])).toEqual([1, 2]);
        expect(arrays.getIntersection([[1, 2], ["1"]])).toEqual([1]);
        expect(arrays.getSymmetricDifference([[1, 2], ["1"]])).toEqual([2]);
    });

    it("accepts a bare list of arrays in concatArrays, interleave and zip", () => {
        const arrays = createArray({
            equals: ({ left, right }) => left === right,
        });
        expect(arrays.concatArrays([[1], [2, 3]])).toEqual([1, 2, 3]);
        expect(arrays.interleave([[1, 2], [3]])).toEqual([1, 3, 2]);
        expect(arrays.zip([[1, 2], [3]])).toEqual([
            [1, 3],
            [2, undefined],
        ]);
    });

    it("binds the config equals into both diffArraySequence and applyArrayPatch", () => {
        const arrays = createArray({
            equals: ({ left, right }) =>
                (left as { id: number }).id === (right as { id: number }).id,
        });
        const first = [{ id: 1 }, { id: 2 }];
        const second = [{ id: 1 }, { id: 3 }];
        const patch = arrays.diffArraySequence({ first, second });
        expect(arrays.applyArrayPatch({ array: first, patch })).toEqual(second);
    });

    it("applies its own diff when the config equals compares two shapes", () => {
        const arrays = createArray({
            equals: ({ left, right }) =>
                (left as { id: number }).id === (right as { key: number }).key,
        });
        const first: object[] = [{ id: 1 }, { id: 2 }, { id: 3 }];
        const second: object[] = [{ key: 1 }, { key: 3 }, { key: 4 }];
        const patch = arrays.diffArraySequence({ first, second });
        expect(arrays.applyArrayPatch({ array: first, patch })).toEqual([
            { id: 1 },
            { id: 3 },
            { key: 4 },
        ]);
    });

    it("keeps rejecting a bare array in the bound removeItems", () => {
        const arrays = createArray({
            equals: ({ left, right }) => left === right,
        });
        expect(() => arrays.removeItems([1] as never)).toThrow(TypeError);
    });
});
