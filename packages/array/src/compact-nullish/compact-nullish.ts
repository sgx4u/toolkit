import { readItem } from "../utils/array.util.js";
import { readArray } from "../utils/argument-record.util.js";

/**
 * Returns a new array without `null` and `undefined`.
 *
 * `0`, `false`, `""`, and `NaN` are kept. A hole is `undefined` and is
 * removed. The input is not mutated. A non-array returns `undefined`.
 * The result is a new array.
 */
export function compactNullish<Item>(
    array: readonly Item[],
): Array<NonNullable<Item>> | undefined;
export function compactNullish(
    array: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function compactNullish(
    array: object,
): Array<NonNullable<unknown>> | undefined;
export function compactNullish(
    array: unknown,
): Array<NonNullable<unknown>> | undefined {
    const items = readArray(array);
    if (items === undefined) return undefined;

    const result: Array<NonNullable<unknown>> = [];
    for (let index = 0; index < items.length; index += 1) {
        const item = readItem({ array: items, index });
        if (item !== null && item !== undefined) {
            result.push(item);
        }
    }

    return result;
}
