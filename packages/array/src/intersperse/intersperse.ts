import type { IntersperseArgumentsType } from "./intersperse.type.js";
import { copyArray } from "../utils/array.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Inserts a separator between items and returns a new array.
 *
 * An empty array or a one-item array returns a shallow copy. The separator
 * is not added in those cases. The input is not mutated.
 *
 * @returns The new array, or `undefined` when `array` is not an array.
 */
export function intersperse<Item, Separator = Item>(
    intersperseArguments: IntersperseArgumentsType<Item, Separator>,
): (Item | Separator)[] | undefined;
export function intersperse(
    intersperseArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function intersperse(
    intersperseArguments: object,
): unknown[] | undefined;
export function intersperse(
    intersperseArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArgumentRecord<IntersperseArgumentsType<unknown, unknown>>(
            intersperseArguments,
        );
    if (resolved === undefined) return undefined;

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;
    if (array.length <= 1) return copyArray(array);

    return withSeparators({ array, separator: resolved.separator });
}

/**
 * Places `separator` between the items of `array`.
 *
 * @returns A new array.
 */
function withSeparators<Item, Separator>({
    array,
    separator,
}: {
    array: readonly Item[];
    separator: Separator;
}): (Item | Separator)[] {
    const result: (Item | Separator)[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (index > 0) {
            result.push(separator);
        }

        result.push(array[index] as Item);
    }

    return result;
}
