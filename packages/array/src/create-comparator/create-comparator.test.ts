import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { createComparator } from "./create-comparator.js";

describe("createComparator", () => {
    it("orders two items by a property key", () => {
        const compare = createComparator({ keys: ["id"] });

        expect(compare({ id: 1 }, { id: 2 })).toBeLessThan(0);
        expect(compare({ id: 2 }, { id: 1 })).toBeGreaterThan(0);
        expect(compare({ id: 1 }, { id: 1 })).toBe(0);
    });

    it("works as an Array.prototype.sort comparator", () => {
        const array = [{ id: 3 }, { id: 1 }, { id: 2 }];

        expect(array.sort(createComparator({ keys: ["id"] }))).toEqual([
            { id: 1 },
            { id: 2 },
            { id: 3 },
        ]);
    });

    it("lets a later key break a tie", () => {
        const compare = createComparator({ keys: ["age", "name"] });

        expect(
            compare({ age: 1, name: "b" }, { age: 1, name: "a" }),
        ).toBeGreaterThan(0);
        expect(
            compare({ age: 1, name: "b" }, { age: 2, name: "a" }),
        ).toBeLessThan(0);
        expect(compare({ age: 1, name: "a" }, { age: 1, name: "a" })).toBe(0);
    });

    it("applies the direction, the nulls placement and per-key overrides", () => {
        const descending = createComparator<number | null>({
            keys: [(n) => n],
            direction: "descending",
        });
        const nullsFirst = createComparator<number | null>({
            keys: [(n) => n],
            nulls: "first",
        });
        const overridden = createComparator<number>({
            keys: [{ by: (n) => n, direction: "descending" }],
        });

        expect(descending(1, 2)).toBeGreaterThan(0);
        expect(descending(null, 2)).toBeGreaterThan(0);
        expect(nullsFirst(null, 2)).toBeLessThan(0);
        expect(overridden(1, 2)).toBeGreaterThan(0);
    });

    it("compares text with the locale, numeric and sensitivity options", () => {
        expect(
            createComparator<string>({ keys: [(s) => s], locale: "sv" })(
                "z",
                "ä",
            ),
        ).toBeLessThan(0);
        expect(
            createComparator<string>({
                keys: [(s) => s],
                locale: "en-US",
                numeric: true,
            })("a10", "a2"),
        ).toBeGreaterThan(0);
        expect(
            createComparator<string>({
                keys: [(s) => s],
                locale: "en-US",
                sensitivity: "base",
            })("a", "A"),
        ).toBe(0);
    });

    it("calls a key function with the item, index 0 and a one-element array", () => {
        const calls: unknown[][] = [];
        const compare = createComparator<number>({
            keys: [
                (item, index, array) => {
                    calls.push([item, index, [...array]]);
                    return item;
                },
            ],
        });
        compare(1, 2);

        expect(calls).toEqual([
            [1, 0, [1]],
            [2, 0, [2]],
        ]);
    });

    it("orders items the way sortBy does", () => {
        const array = [3, null, 1, Number.NaN, 2];
        const options = {
            keys: [(n: number | null) => n],
            nulls: "first" as const,
        };

        expect([...array].sort(createComparator(options))).toEqual(
            sortBy({ array, ...options }),
        );
    });

    it("ties every item when there are no keys", () => {
        expect(createComparator({ keys: [] })(1, 2)).toBe(0);
    });

    it("throws RangeError for an invalid locale", () => {
        expect(() =>
            createComparator({ keys: ["id"], locale: "not a locale" }),
        ).toThrow(RangeError);
    });
});
