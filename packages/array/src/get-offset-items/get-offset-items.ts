import type { GetOffsetItemsArgumentsType } from "./get-offset-items.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns a dense slice starting at `offset`.
 *
 * `offset` of `0` is the start. `limit` of `0` returns `[]`. An offset past
 * the end returns `[]`, not `undefined`, when the array is valid. A sparse
 * hole becomes `undefined`. A value that is not an arguments object, or whose
 * `array` is not an array, returns `undefined`. An invalid `offset` or
 * `limit` throws before the array is checked.
 *
 * @returns A new array, `[]` when nothing is in range, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `offset` or `limit` is not a number.
 * @throws {@link RangeError} When `offset` or `limit` is not a finite integer greater than or equal to 0.
 */
export function getOffsetItems<Item>(
    getOffsetItemsArguments: GetOffsetItemsArgumentsType<Item>,
): Item[] | undefined;
export function getOffsetItems(input: unknown): unknown[] | undefined;
export function getOffsetItems(input: unknown): unknown[] | undefined {
    const getOffsetItemsArguments =
        readArgumentRecord<GetOffsetItemsArgumentsType<unknown>>(input);
    if (getOffsetItemsArguments === undefined) return undefined;

    const offset = assertNonNegativeInteger({
        functionName: "getOffsetItems",
        name: "offset",
        value: getOffsetItemsArguments.offset,
    });
    const limit = assertNonNegativeInteger({
        functionName: "getOffsetItems",
        name: "limit",
        value: getOffsetItemsArguments.limit,
    });
    const array = readArray(getOffsetItemsArguments.array);
    if (array === undefined) return undefined;

    if (limit === 0) return [];

    const items: unknown[] = [];
    const end = offset + limit;
    const last = end < array.length ? end : array.length;
    for (let index = offset; index < last; index += 1) {
        items.push(array[index] as unknown);
    }

    return items;
}
