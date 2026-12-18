import { describe, expect, it } from "vitest";
import { paginate } from "./paginate.js";

const letters = ["a", "b", "c", "d", "e"];

describe("paginate", () => {
    it("returns the first page with its metadata", () => {
        expect(paginate({ array: letters, page: 1, pageSize: 2 })).toEqual({
            items: ["a", "b"],
            page: 1,
            pageSize: 2,
            pageCount: 3,
            totalCount: 5,
            offset: 0,
            hasPreviousPage: false,
            hasNextPage: true,
        });
    });

    it("returns a middle page", () => {
        expect(paginate({ array: letters, page: 2, pageSize: 2 })).toEqual({
            items: ["c", "d"],
            page: 2,
            pageSize: 2,
            pageCount: 3,
            totalCount: 5,
            offset: 2,
            hasPreviousPage: true,
            hasNextPage: true,
        });
    });

    it("returns a shorter last page", () => {
        expect(paginate({ array: letters, page: 3, pageSize: 2 })).toEqual({
            items: ["e"],
            page: 3,
            pageSize: 2,
            pageCount: 3,
            totalCount: 5,
            offset: 4,
            hasPreviousPage: true,
            hasNextPage: false,
        });
    });

    it("returns a full last page when the length is a multiple of pageSize", () => {
        const result = paginate({
            array: ["a", "b", "c", "d"],
            page: 2,
            pageSize: 2,
        });

        expect(result.items).toEqual(["c", "d"]);
        expect(result.pageCount).toBe(2);
        expect(result.hasNextPage).toBe(false);
    });

    it("returns no items past the end and still reports the metadata", () => {
        expect(paginate({ array: ["a"], page: 3, pageSize: 1 })).toEqual({
            items: [],
            page: 3,
            pageSize: 1,
            pageCount: 1,
            totalCount: 1,
            offset: 2,
            hasPreviousPage: true,
            hasNextPage: false,
        });
    });

    it("returns one page when pageSize is at least the length", () => {
        const result = paginate({ array: letters, page: 1, pageSize: 10 });

        expect(result.items).toEqual(letters);
        expect(result.pageCount).toBe(1);
        expect(result.hasNextPage).toBe(false);
    });

    it("reports no pages for an empty array", () => {
        expect(paginate({ array: [], page: 1, pageSize: 3 })).toEqual({
            items: [],
            page: 1,
            pageSize: 3,
            pageCount: 0,
            totalCount: 0,
            offset: 0,
            hasPreviousPage: false,
            hasNextPage: false,
        });
        expect(
            paginate({ array: [], page: 2, pageSize: 3 }).hasPreviousPage,
        ).toBe(false);
    });

    it("does not mutate the input and returns a new items array", () => {
        const array = [1, 2, 3];
        const result = paginate({ array, page: 1, pageSize: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(result.items).not.toBe(array);
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for page %s",
        (page) => {
            expect(() =>
                paginate({ array: letters, page, pageSize: 2 }),
            ).toThrow(
                new RangeError(
                    `paginate: page must be a positive integer, received ${page}`,
                ),
            );
        },
    );

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for pageSize %s",
        (pageSize) => {
            expect(() =>
                paginate({ array: letters, page: 1, pageSize }),
            ).toThrow(
                new RangeError(
                    `paginate: pageSize must be a positive integer, received ${pageSize}`,
                ),
            );
        },
    );
});
