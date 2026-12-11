import { copyRange } from "../utils/array.util.js";
import { readArray } from "../utils/argument-record.util.js";

/**
 * Returns every item except the first.
 *
 * An empty array and a one-item array both return a new empty array. A
 * non-array returns `undefined`. The result is a new dense array, so a
 * hole becomes `undefined`. The input is not mutated.
 */
export function getTail<Item>(array: readonly Item[]): Item[] | undefined;
export function getTail(
    array: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getTail(array: object): unknown[] | undefined;
export function getTail(array: unknown): unknown[] | undefined {
    const items = readArray(array);
    if (items === undefined) return undefined;
    if (items.length === 0) return [];

    return copyRange({ array: items, start: 1, end: items.length });
}
