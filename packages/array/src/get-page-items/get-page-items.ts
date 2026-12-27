import type { GetPageItemsArgumentsType } from "./get-page-items.type.js";
import { assertPositiveInteger } from "../utils/number.util.js";

/**
 * Returns the items on one page and nothing else.
 *
 * `page` is 1-based. A page past the end, and an empty array, give `[]`. A
 * `pageSize` at or above the length gives every item on page 1. The result is a
 * new array, and the input is not mutated.
 *
 * @throws {@link RangeError} When `page` or `pageSize` is not a positive integer.
 * @decision A page past the end gives `[]` and does not throw, as `paginate` gives no items for it.
 * @example
 * getPageItems({ array: ["a", "b", "c"], page: 2, pageSize: 2 }) // ["c"]
 * @see {@link paginate} Also returns the page count and the neighbour flags.
 * @see {@link getPaginationRange} Returns the page numbers and gaps a pager shows.
 */
export function getPageItems<Item>({
    array,
    page,
    pageSize,
}: GetPageItemsArgumentsType<Item>): Item[] {
    assertPositiveInteger({
        functionName: "getPageItems",
        name: "page",
        value: page,
    });
    assertPositiveInteger({
        functionName: "getPageItems",
        name: "pageSize",
        value: pageSize,
    });

    const offset = (page - 1) * pageSize;

    return array.slice(offset, offset + pageSize);
}
