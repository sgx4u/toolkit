import { describe, expect, it } from "vitest";
import { getPaginationRange } from "./get-pagination-range.js";

describe("getPaginationRange", () => {
    it("shows the example range", () => {
        expect(getPaginationRange({ page: 5, pageCount: 20 })).toEqual([
            1,
            "gap",
            4,
            5,
            6,
            "gap",
            20,
        ]);
    });

    it("uses siblingCount 1 and boundaryCount 1 by default", () => {
        expect(
            getPaginationRange({
                page: 5,
                pageCount: 20,
                siblingCount: 1,
                boundaryCount: 1,
            }),
        ).toEqual(getPaginationRange({ page: 5, pageCount: 20 }));
    });

    it("returns an empty array when pageCount is 0", () => {
        expect(getPaginationRange({ page: 1, pageCount: 0 })).toEqual([]);
    });

    it("shows every page when they all fit", () => {
        expect(getPaginationRange({ page: 2, pageCount: 5 })).toEqual([
            1, 2, 3, 4, 5,
        ]);
    });

    it("treats a page past the last page as the last page", () => {
        expect(getPaginationRange({ page: 21, pageCount: 20 })).toEqual(
            getPaginationRange({ page: 20, pageCount: 20 }),
        );
    });

    it("keeps the same number of entries while the page moves", () => {
        const lengths = new Set(
            Array.from(
                { length: 20 },
                (_, index) =>
                    getPaginationRange({ page: index + 1, pageCount: 20 })
                        .length,
            ),
        );

        expect(lengths.size).toBe(1);
    });

    it("never lets a gap stand for a single page", () => {
        const range = getPaginationRange({ page: 4, pageCount: 7 });

        expect(range).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it("matches a brute-force description for every page of every page count up to 30", () => {
        const siblingCounts = [0, 1, 2];
        const boundaryCounts = [0, 1, 2];
        for (const siblingCount of siblingCounts) {
            for (const boundaryCount of boundaryCounts) {
                for (let pageCount = 0; pageCount <= 30; pageCount += 1) {
                    const lastPage = Math.max(pageCount, 1);
                    for (let page = 1; page <= lastPage + 1; page += 1) {
                        expect(
                            getPaginationRange({
                                page,
                                pageCount,
                                siblingCount,
                                boundaryCount,
                            }),
                        ).toEqual(
                            describePaginationRange({
                                page,
                                pageCount,
                                siblingCount,
                                boundaryCount,
                            }),
                        );
                    }
                }
            }
        }
    });

    it("throws RangeError when the result would hold more than 1,000,000 entries", () => {
        expect(() =>
            getPaginationRange({
                page: 1,
                pageCount: 1_000_001,
                boundaryCount: 1_000_001,
            }),
        ).toThrow(RangeError);
        expect(
            getPaginationRange({ page: 1, pageCount: 1_000_000_000 }),
        ).toHaveLength(7);
    });

    it("does not mutate and returns a new array", () => {
        const first = getPaginationRange({ page: 5, pageCount: 20 });
        const second = getPaginationRange({ page: 5, pageCount: 20 });

        expect(first).toEqual(second);
        expect(first).not.toBe(second);
    });

    it.each([0, -1, 1.5])("throws RangeError for page %s", (page) => {
        expect(() => getPaginationRange({ page, pageCount: 10 })).toThrow(
            new RangeError(
                `getPaginationRange: page must be a positive integer, received ${page}`,
            ),
        );
    });

    it.each([-1, 1.5])("throws RangeError for pageCount %s", (pageCount) => {
        expect(() => getPaginationRange({ page: 1, pageCount })).toThrow(
            new RangeError(
                `getPaginationRange: pageCount must be a non-negative integer, received ${pageCount}`,
            ),
        );
    });

    it.each([-1, 1.5])(
        "throws RangeError for siblingCount %s",
        (siblingCount) => {
            expect(() =>
                getPaginationRange({ page: 1, pageCount: 10, siblingCount }),
            ).toThrow(
                new RangeError(
                    `getPaginationRange: siblingCount must be a non-negative integer, received ${siblingCount}`,
                ),
            );
        },
    );

    it.each([-1, 1.5])(
        "throws RangeError for boundaryCount %s",
        (boundaryCount) => {
            expect(() =>
                getPaginationRange({ page: 1, pageCount: 10, boundaryCount }),
            ).toThrow(
                new RangeError(
                    `getPaginationRange: boundaryCount must be a non-negative integer, received ${boundaryCount}`,
                ),
            );
        },
    );
});

/**
 * Builds the pager entries from the rules: show the boundary pages and the
 * siblings of the current page, grow the window toward the far end when the
 * current page is near an edge so the entry count stays constant, and put a
 * gap only where two or more pages are skipped.
 */
function describePaginationRange({
    page,
    pageCount,
    siblingCount,
    boundaryCount,
}: {
    page: number;
    pageCount: number;
    siblingCount: number;
    boundaryCount: number;
}): (number | "gap")[] {
    if (pageCount === 0) return [];

    const currentPage = page > pageCount ? pageCount : page;
    const entryCount = boundaryCount * 2 + siblingCount * 2 + 3;
    if (pageCount <= entryCount) {
        return Array.from({ length: pageCount }, (_, index) => index + 1);
    }

    const shown = new Set<number>();
    const show = (value: number): void => {
        if (value >= 1 && value <= pageCount) shown.add(value);
    };
    for (let index = 1; index <= boundaryCount; index += 1) show(index);
    for (
        let index = pageCount - boundaryCount + 1;
        index <= pageCount;
        index += 1
    ) {
        show(index);
    }
    for (
        let index = currentPage - siblingCount;
        index <= currentPage + siblingCount;
        index += 1
    ) {
        show(index);
    }

    const nearStart = currentPage - siblingCount < boundaryCount + 2;
    const nearEnd = currentPage + siblingCount > pageCount - boundaryCount - 1;
    const targetPages = nearStart || nearEnd ? entryCount - 1 : entryCount - 2;
    if (nearStart) {
        for (
            let index = 1;
            index <= pageCount && shown.size < targetPages;
            index += 1
        ) {
            show(index);
        }
    } else if (nearEnd) {
        for (
            let index = pageCount;
            index >= 1 && shown.size < targetPages;
            index -= 1
        ) {
            show(index);
        }
    }

    const pages = [...shown].sort((left, right) => left - right);
    const entries: (number | "gap")[] = [];
    if ((pages[0] as number) > 1) {
        if (pages[0] === 2) entries.push(1);
        else entries.push("gap");
    }
    for (let index = 0; index < pages.length; index += 1) {
        const current = pages[index] as number;
        const previous = pages[index - 1];
        if (previous !== undefined && current > previous + 1) {
            if (current === previous + 2) entries.push(previous + 1);
            else entries.push("gap");
        }
        entries.push(current);
    }
    const last = pages[pages.length - 1] as number;
    if (last < pageCount) {
        if (last === pageCount - 1) entries.push(pageCount);
        else entries.push("gap");
    }

    return entries;
}
