import { describe, expect, it } from "vitest";
import { intersperse } from "./intersperse.js";

describe("intersperse", () => {
    it("places the separator between items", () => {
        expect(intersperse({ array: [1, 2, 3], separator: 0 })).toEqual([
            1, 0, 2, 0, 3,
        ]);
    });

    it("accepts a separator of another type", () => {
        expect(intersperse({ array: [1, 2], separator: "and" })).toEqual([
            1,
            "and",
            2,
        ]);
    });

    it("adds no separator to a one-item array", () => {
        expect(intersperse({ array: [1], separator: 0 })).toEqual([1]);
    });

    it("returns an empty array for an empty array", () => {
        expect(intersperse({ array: [], separator: 0 })).toEqual([]);
    });

    it("keeps array items and separators as they are", () => {
        const first = [1];
        const second = [2];
        const separator = [0];
        const result = intersperse({ array: [first, second], separator });

        expect(result[0]).toBe(first);
        expect(result[1]).toBe(separator);
        expect(result[2]).toBe(second);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2];
        const result = intersperse({ array, separator: 0 });

        expect(array).toEqual([1, 2]);
        expect(intersperse({ array: [1], separator: 0 })).not.toBe(array);
        expect(result).not.toBe(array);
    });
});
