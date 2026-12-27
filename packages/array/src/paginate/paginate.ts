import type { PageResultType } from "../types/page.type.js";
import type { PaginateArgumentsType } from "./paginate.type.js";
import { assertPositiveInteger } from "../utils/number.util.js";

/**
 * Returns one page of items plus the metadata for a pager.
 *
 * A `pageSize` at or above the length gives one page. The input is not mutated.
 *
 * @returns An object with these fields:
 * - `items`: the items of the page, as a new array.
 * - `page` and `pageSize`: the arguments.
 * - `pageCount`: `Math.ceil(totalCount / pageSize)`, so `0` for an empty array.
 * - `totalCount`: the length of `array`.
 * - `offset`: `(page - 1) * pageSize`.
 * - `hasPreviousPage`: `page > 1` and the array is not empty.
 * - `hasNextPage`: `page < pageCount`.
 * @throws {@link RangeError} When `page` or `pageSize` is not a positive integer.
 * @decision A page past the end does not throw: it has no items and still reports the other fields, as `getPageItems` gives `[]` for it.
 * @example
 * paginate({ array: ["a", "b", "c", "d", "e"], page: 2, pageSize: 2 }).items // ["c", "d"]
 * paginate({ array: ["a", "b", "c", "d", "e"], page: 2, pageSize: 2 }).pageCount // 3
 * @see {@link getPageItems} Returns only the items of the page.
 * @see {@link getPaginationRange} Returns the page numbers and gaps a pager shows.
 */
export function paginate<Item>({
    array,
    page,
    pageSize,
}: PaginateArgumentsType<Item>): PageResultType<Item> {
    assertPositiveInteger({
        functionName: "paginate",
        name: "page",
        value: page,
    });
    assertPositiveInteger({
        functionName: "paginate",
        name: "pageSize",
        value: pageSize,
    });

    const totalCount = array.length;
    const pageCount = Math.ceil(totalCount / pageSize);
    const offset = (page - 1) * pageSize;

    return {
        items: array.slice(offset, offset + pageSize),
        page,
        pageSize,
        pageCount,
        totalCount,
        offset,
        hasPreviousPage: page > 1 && totalCount > 0,
        hasNextPage: page < pageCount,
    };
}
