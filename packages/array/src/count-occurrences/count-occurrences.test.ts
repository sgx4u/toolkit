import { describe, expect, it } from "vitest";
import { countOccurrences } from "./count-occurrences.js";

describe("countOccurrences", () => {
    it("counts the items equal to the value", () => {
        expect(countOccurrences({ array: [1, 2, 1, 3, 1], value: 1 })).toBe(3);
        expect(countOccurrences({ array: ["a", "b"], value: "b" })).toBe(1);
    });

    it("returns 0 when nothing matches or the array is empty", () => {
        expect(countOccurrences({ array: [1, 2], value: 3 })).toBe(0);
        expect(countOccurrences({ array: [], value: 1 })).toBe(0);
    });

    it("compares with SameValueZero by default", () => {
        expect(
            countOccurrences({ array: [Number.NaN, 1], value: Number.NaN }),
        ).toBe(1);
        expect(countOccurrences({ array: [-0, 0], value: 0 })).toBe(2);
        expect(countOccurrences({ array: ["1", 1], value: 1 })).toBe(1);
    });

    it("compares objects by reference", () => {
        const object = { id: 1 };

        expect(
            countOccurrences({
                array: [object, { id: 1 }, object],
                value: object,
            }),
        ).toBe(2);
    });

    it("counts undefined and null values", () => {
        expect(
            countOccurrences({
                array: [undefined, null, undefined],
                value: undefined,
            }),
        ).toBe(2);
    });

    it("uses a custom equals with the item as left and value as right", () => {
        const calls: unknown[] = [];

        const count = countOccurrences({
            array: [{ id: 1 }, { id: 2 }, { id: 1 }],
            value: { id: 1 },
            equals: ({ left, right }) => {
                calls.push([left.id, right.id]);
                return left.id === right.id;
            },
        });

        expect(count).toBe(2);
        expect(calls).toEqual([
            [1, 1],
            [2, 1],
            [1, 1],
        ]);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze([1, 1]);

        countOccurrences({ array, value: 1 });

        expect(array).toEqual([1, 1]);
    });
});
