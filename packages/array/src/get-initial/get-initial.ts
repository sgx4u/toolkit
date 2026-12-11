import { copyRange } from "../utils/array.util.js";
import { readArray } from "../utils/argument-record.util.js";

/**
 * Returns every item except the last.
 *
 * An empty array and a one-item array both return a new empty array. A
 * non-array returns `undefined`. The result is a new dense array, so a
 * hole becomes `undefined`. The input is not mutated.
 */
export function getInitial<Item>(array: readonly Item[]): Item[] | undefined;
export function getInitial(
    array: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getInitial(array: object): unknown[] | undefined;
export function getInitial(array: unknown): unknown[] | undefined {
    const items = readArray(array);
    if (items === undefined) return undefined;

    return copyRange({ array: items, start: 0, end: items.length - 1 });
}
