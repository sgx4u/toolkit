import type { GetPageItemsArgumentsType } from "./get-page-items.type.js";
import { rangeError } from "../utils/errors.util.js";
import { assertInteger, assertPositiveInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the items on one page and nothing else.
 *
 * `page` is 1-based. A page past the end returns `[]`, not `undefined`, when
 * the array is valid. The slice is dense: a sparse hole becomes `undefined`.
 * A value that is not an arguments object, or whose `array` is not an array,
 * returns `undefined`. An invalid `page` or `pageSize` throws before the
 * array is checked.
 *
 * @returns A new array of items, `[]` when the page is past the end, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `page` or `pageSize` is not a number.
 * @throws {@link RangeError} When `page` is not a finite integer greater than or equal to 1, or when `pageSize` is not a positive integer.
 */
export function getPageItems<Item>(
    getPageItemsArguments: GetPageItemsArgumentsType<Item>,
): Item[] | undefined;
export function getPageItems(input: unknown): unknown[] | undefined;
export function getPageItems(input: unknown): unknown[] | undefined {
    const getPageItemsArguments =
        readArgumentRecord<GetPageItemsArgumentsType<unknown>>(input);
    if (getPageItemsArguments === undefined) return undefined;

    const page = assertInteger({
        functionName: "getPageItems",
        name: "page",
        value: getPageItemsArguments.page,
    });
    if (page < 1) {
        throw rangeError({
            functionName: "getPageItems",
            name: "page",
            requirement: "a finite integer greater than or equal to 1",
            received: page,
        });
    }

    const pageSize = assertPositiveInteger({
        functionName: "getPageItems",
        name: "pageSize",
        value: getPageItemsArguments.pageSize,
    });
    const array = readArray(getPageItemsArguments.array);
    if (array === undefined) return undefined;

    const offset = (page - 1) * pageSize;
    return denseSlice({ array, start: offset, end: offset + pageSize });
}

/**
 * @returns A new dense array.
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
