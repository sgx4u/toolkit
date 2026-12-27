import type {
    GetPaginationRangeArgumentsType,
    PaginationRangeEntryType,
} from "./get-pagination-range.type.js";
import {
    assertNonNegativeInteger,
    assertPositiveInteger,
} from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns the page numbers and gaps a pager shows.
 *
 * The result lists 1-based page numbers and `"gap"` where pages are skipped,
 * such as `[1, "gap", 4, 5, 6, "gap", 20]`. A gap never stands for a single
 * page: that page is shown instead. While the current page moves, the number
 * of entries stays the same, so the pager does not jump. `pageCount` `0` gives
 * `[]`. A page past the last page is treated as the last page and does not
 * throw, as `getPageItems` does not throw for a page past the end. The result
 * is a new array.
 *
 * @throws {@link RangeError} When `page` is not a positive integer, when `pageCount`, `siblingCount` or `boundaryCount` is not a non-negative integer, or when the result would hold more than 1,000,000 entries.
 * @example
 * getPaginationRange({ page: 5, pageCount: 20 })
 * // [1, "gap", 4, 5, 6, "gap", 20]
 * getPaginationRange({ page: 1, pageCount: 0 }) // []
 * @see {@link getPageItems} Returns the items on one page.
 * @see {@link paginate} Returns one page of items plus the pager metadata.
 */
export function getPaginationRange({
    page,
    pageCount,
    siblingCount = 1,
    boundaryCount = 1,
}: GetPaginationRangeArgumentsType): PaginationRangeEntryType[] {
    assertPositiveInteger({
        functionName: "getPaginationRange",
        name: "page",
        value: page,
    });
    assertNonNegativeInteger({
        functionName: "getPaginationRange",
        name: "pageCount",
        value: pageCount,
    });
    assertNonNegativeInteger({
        functionName: "getPaginationRange",
        name: "siblingCount",
        value: siblingCount,
    });
    assertNonNegativeInteger({
        functionName: "getPaginationRange",
        name: "boundaryCount",
        value: boundaryCount,
    });
    if (pageCount === 0) return [];
    assertResultCount({
        functionName: "getPaginationRange",
        count: Math.min(pageCount, boundaryCount * 2 + siblingCount * 2 + 3),
    });

    const currentPage = Math.min(page, pageCount);
    const startPages = listPages(1, Math.min(boundaryCount, pageCount));
    const endPagesStart = Math.max(
        pageCount - boundaryCount + 1,
        boundaryCount + 1,
    );
    const siblingsStart = Math.max(
        Math.min(
            currentPage - siblingCount,
            pageCount - boundaryCount - siblingCount * 2 - 1,
        ),
        boundaryCount + 2,
    );
    const siblingsEnd = Math.min(
        Math.max(
            currentPage + siblingCount,
            boundaryCount + siblingCount * 2 + 2,
        ),
        endPagesStart - 2,
    );

    return [
        ...startPages,
        ...listStartGap({
            siblingsStart,
            boundaryCount,
            pageCount,
        }),
        ...listPages(siblingsStart, siblingsEnd),
        ...listEndGap({
            siblingsEnd,
            boundaryCount,
            pageCount,
        }),
        ...listPages(endPagesStart, pageCount),
    ];
}

/** Lists the integers from `start` through `end`, or `[]` when `end` is before `start`. */
function listPages(start: number, end: number): number[] {
    const pages: number[] = [];
    for (let page = start; page <= end; page += 1) pages.push(page);

    return pages;
}

/** The gap or the single page between the start boundary and the siblings. */
function listStartGap({
    siblingsStart,
    boundaryCount,
    pageCount,
}: {
    siblingsStart: number;
    boundaryCount: number;
    pageCount: number;
}): PaginationRangeEntryType[] {
    if (siblingsStart > boundaryCount + 2) return ["gap"];
    if (boundaryCount + 1 < pageCount - boundaryCount) {
        return [boundaryCount + 1];
    }

    return [];
}

/** The gap or the single page between the siblings and the end boundary. */
function listEndGap({
    siblingsEnd,
    boundaryCount,
    pageCount,
}: {
    siblingsEnd: number;
    boundaryCount: number;
    pageCount: number;
}): PaginationRangeEntryType[] {
    if (siblingsEnd < pageCount - boundaryCount - 1) return ["gap"];
    if (pageCount - boundaryCount > boundaryCount) {
        return [pageCount - boundaryCount];
    }

    return [];
}
