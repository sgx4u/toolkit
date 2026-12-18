import { describe, expect, it } from "vitest";
import { isUnique } from "./is-unique.js";

describe("isUnique", () => {
    it("is true when every item is distinct", () => {
        expect(isUnique([1, 2, 3])).toBe(true);
        expect(isUnique({ array: ["a", "b"] })).toBe(true);
    });

    it("is false when an item repeats", () => {
        expect(isUnique([1, 2, 1])).toBe(false);
        expect(isUnique([1, 1])).toBe(false);
    });

    it("is true for an empty array and for one item", () => {
        expect(isUnique([])).toBe(true);
        expect(isUnique({ array: [], by: "x" })).toBe(true);
        expect(isUnique({ array: [], equals: () => true })).toBe(true);
        expect(isUnique([1])).toBe(true);
    });

    it("compares with SameValueZero by default", () => {
        expect(isUnique([Number.NaN, Number.NaN])).toBe(false);
        expect(isUnique([0, -0])).toBe(false);
        expect(isUnique([1, "1"])).toBe(true);
    });

    it("compares references for objects", () => {
        const item = { id: 1 };

        expect(isUnique([{ id: 1 }, { id: 1 }])).toBe(true);
        expect(isUnique([item, item])).toBe(false);
    });

    it("compares keys when by is set", () => {
        const array = [{ id: 1 }, { id: 2 }, { id: 1 }];

        expect(isUnique({ array, by: "id" })).toBe(false);
        expect(isUnique({ array: array.slice(0, 2), by: "id" })).toBe(true);
        expect(isUnique({ array, by: (item) => item.id % 2 })).toBe(false);
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        isUnique({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("uses a custom equals with the earlier item as left", () => {
        const pairs: [string, string][] = [];
        /** Compares two strings ignoring case and records each pair. */
        const equals = ({ left, right }: { left: string; right: string }) => {
            pairs.push([left, right]);
            return left.toLowerCase() === right.toLowerCase();
        };

        expect(isUnique({ array: ["a", "b", "A"], equals })).toBe(false);
        expect(pairs).toContainEqual(["a", "A"]);
        expect(isUnique({ array: ["a", "b"], equals })).toBe(true);
    });

    it("lets by win over equals", () => {
        expect(
            isUnique({ array: [1, 2], by: () => 0, equals: () => false }),
        ).toBe(false);
        expect(
            isUnique({
                array: [1, 1],
                by: (item) => item * 2,
                equals: () => false,
            }),
        ).toBe(false);
        expect(
            isUnique({
                array: [1, 1],
                by: (item, index) => item + index,
                equals: () => true,
            }),
        ).toBe(true);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 1];

        isUnique(array);

        expect(array).toEqual([1, 2, 1]);
    });
});
