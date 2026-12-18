import { describe, expect, it } from "vitest";
import { getPageItems } from "./get-page-items.js";

const letters = ["a", "b", "c", "d", "e"];

describe("getPageItems", () => {
    it("returns each page of the array", () => {
        expect(getPageItems({ array: letters, page: 1, pageSize: 2 })).toEqual([
            "a",
            "b",
        ]);
        expect(getPageItems({ array: letters, page: 2, pageSize: 2 })).toEqual([
            "c",
            "d",
        ]);
        expect(getPageItems({ array: letters, page: 3, pageSize: 2 })).toEqual([
            "e",
        ]);
    });

    it("returns an empty array past the end", () => {
        expect(getPageItems({ array: letters, page: 4, pageSize: 2 })).toEqual(
            [],
        );
    });

    it("returns every item when pageSize is at least the length", () => {
        expect(getPageItems({ array: letters, page: 1, pageSize: 5 })).toEqual(
            letters,
        );
        expect(getPageItems({ array: letters, page: 1, pageSize: 50 })).toEqual(
            letters,
        );
    });

    it("returns an empty array for an empty array", () => {
        expect(getPageItems({ array: [], page: 1, pageSize: 2 })).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];
        const result = getPageItems({ array, page: 1, pageSize: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });

    it.each([0, -1, 1.5])("throws RangeError for page %s", (page) => {
        expect(() =>
            getPageItems({ array: letters, page, pageSize: 2 }),
        ).toThrow(
            new RangeError(
                `getPageItems: page must be a positive integer, received ${page}`,
            ),
        );
    });

    it.each([0, -1, 1.5])("throws RangeError for pageSize %s", (pageSize) => {
        expect(() =>
            getPageItems({ array: letters, page: 1, pageSize }),
        ).toThrow(
            new RangeError(
                `getPageItems: pageSize must be a positive integer, received ${pageSize}`,
            ),
        );
    });
});
