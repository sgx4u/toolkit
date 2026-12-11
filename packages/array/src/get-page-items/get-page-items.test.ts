import { describe, expect, it } from "vitest";
import { getPageItems } from "./get-page-items.js";

describe("getPageItems", () => {
    it("returns the slice for a page, including a page past the end", () => {
        const values = Object.freeze(["a", "b", "c", "d", "e"]);
        expect(getPageItems({ array: values, page: 1, pageSize: 2 })).toEqual([
            "a",
            "b",
        ]);
        expect(getPageItems({ array: values, page: 2, pageSize: 2 })).toEqual([
            "c",
            "d",
        ]);
        expect(getPageItems({ array: values, page: 4, pageSize: 2 })).toEqual(
            [],
        );
        expect(getPageItems({ array: values, page: 5, pageSize: 1 })).toEqual([
            "e",
        ]);
        expect(getPageItems({ array: [], page: 1, pageSize: 1 })).toEqual([]);
        expect(values).toEqual(["a", "b", "c", "d", "e"]);
    });

    it("returns undefined when array is not an array", () => {
        expect(
            getPageItems({ array: null, page: 1, pageSize: 1 } as never),
        ).toBeUndefined();
    });

    it("throws when page or pageSize is unusable", () => {
        expect(() =>
            getPageItems({ array: [1], page: 0, pageSize: 1 }),
        ).toThrow(RangeError);
        expect(() =>
            getPageItems({ array: [1], page: 1, pageSize: 0 }),
        ).toThrow(RangeError);
    });

    it("validates page and pageSize before the array", () => {
        expect(() =>
            getPageItems({ array: null, page: 0, pageSize: 1 } as never),
        ).toThrow(RangeError);
        expect(() =>
            getPageItems({ array: null, page: 1, pageSize: "1" } as never),
        ).toThrow(TypeError);
    });
});

describe("getPageItems with a missing arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
        { scenario: "a number", input: 5 },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getPageItems(input as never)).toBeUndefined();
    });
});

describe("getPageItems offset beyond the safe integers", () => {
    it.each([
        { page: 1e308, pageSize: 10 },
        { page: 2 ** 53, pageSize: 3 },
        { page: 2 ** 52 + 1, pageSize: 2 },
    ])("throws RangeError for page $page", ({ page, pageSize }) => {
        expect(() =>
            getPageItems({ array: null as never, page, pageSize }),
        ).toThrow(
            new RangeError(
                `getPageItems: expected "page" to be small enough that (page - 1) * pageSize is a safe integer, but received ${page}.`,
            ),
        );
    });

    it("accepts the last page whose offset is still safe", () => {
        const page = Number.MAX_SAFE_INTEGER;
        expect(getPageItems({ array: [1], page, pageSize: 1 })).toEqual([]);
    });
});

describe("getPageItems offset at the safe-integer edge", () => {
    it("accepts an offset of exactly Number.MAX_SAFE_INTEGER", () => {
        expect(
            getPageItems({
                array: [1],
                page: 2,
                pageSize: Number.MAX_SAFE_INTEGER,
            }),
        ).toEqual([]);
    });
});
