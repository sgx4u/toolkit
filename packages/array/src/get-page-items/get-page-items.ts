import type { GetPageItemsArgumentsType } from "./get-page-items.type.js";
import { copyRange } from "../utils/array.util.js";
import { rangeError } from "../utils/errors.util.js";
import {
    assertInteger,
    assertPositiveInteger,
    readPageOffset,
} from "../utils/number.util.js";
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
 * @throws {@link RangeError} When `page` is not a finite integer greater than or equal to 1, when `pageSize` is not a positive integer, or when `(page - 1) * pageSize` is above `Number.MAX_SAFE_INTEGER`.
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
    const offset = readPageOffset({
        functionName: "getPageItems",
        page,
        pageSize,
    });
    const array = readArray(getPageItemsArguments.array);
    if (array === undefined) return undefined;

    return copyRange({
        array,
        start: offset,
        end: Math.min(offset + pageSize, array.length),
    });
}
