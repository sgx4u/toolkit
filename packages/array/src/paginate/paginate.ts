import type { PaginateArgumentsType } from "./paginate.type.js";
import type { PageResultType } from "../types/page.type.js";
import { rangeError } from "../utils/errors.util.js";
import { assertInteger, assertPositiveInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns one page of items plus the metadata for a pager.
 *
 * `page` is 1-based. A page past the end has `items: []` and still reports
 * `pageCount`, `offset`, and the neighbour flags. `pageCount` is `0` when
 * the source is empty, and otherwise `Math.ceil(totalCount / pageSize)`.
 * `offset` is `(page - 1) * pageSize`. `hasPreviousPage` is
 * `page > 1 && totalCount > 0`. `hasNextPage` is `page < pageCount`.
 *
 * A value that is not an arguments object, or whose `array` is not an array,
 * returns `undefined`. An invalid `page` or `pageSize` throws before the
 * array is checked. The items are a dense slice: a sparse hole becomes
 * `undefined`.
 *
 * @throws {@link TypeError} When `page` or `pageSize` is not a number.
 * @throws {@link RangeError} When `page` is not a finite integer greater than or equal to 1, or when `pageSize` is not a positive integer.
 */
export function paginate<Item>(
    paginateArguments: PaginateArgumentsType<Item>,
): PageResultType<Item> | undefined;
export function paginate(input: unknown): PageResultType<unknown> | undefined;
export function paginate(input: unknown): PageResultType<unknown> | undefined {
    const paginateArguments =
        readArgumentRecord<PaginateArgumentsType<unknown>>(input);
    if (paginateArguments === undefined) return undefined;

    const page = readPage(paginateArguments.page);
    const pageSize = assertPositiveInteger({
        functionName: "paginate",
        name: "pageSize",
        value: paginateArguments.pageSize,
    });
    const array = readArray(paginateArguments.array);
    if (array === undefined) return undefined;

    return pageOf({ array, page, pageSize });
}

function readPage(page: unknown): number {
    const integer = assertInteger({
        functionName: "paginate",
        name: "page",
        value: page,
    });
    if (integer < 1) {
        throw rangeError({
            functionName: "paginate",
            name: "page",
            requirement: "a finite integer greater than or equal to 1",
            received: integer,
        });
    }

    return integer;
}

/**
 * @param pageSize - A positive page size.
 * @returns The page. `items` is a new dense array.
 */
function pageOf({
    array,
    page,
    pageSize,
}: {
    array: readonly unknown[];
    page: number;
    pageSize: number;
}): PageResultType<unknown> {
    const totalCount = array.length;
    const pageCount = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);
    const offset = (page - 1) * pageSize;

    return {
        items: denseSlice({ array, start: offset, end: offset + pageSize }),
        page,
        pageSize,
        pageCount,
        totalCount,
        offset,
        hasPreviousPage: page > 1 && totalCount > 0,
        hasNextPage: page < pageCount,
    };
}

/**
 * @returns A new dense array. Indexes past the source are omitted.
 */
function denseSlice({
    array,
    start,
    end,
}: {
    array: readonly unknown[];
    start: number;
    end: number;
}): unknown[] {
    const items: unknown[] = [];
    const last = end < array.length ? end : array.length;
    for (let index = start; index < last; index += 1) {
        items.push(array[index] as unknown);
    }

    return items;
}
