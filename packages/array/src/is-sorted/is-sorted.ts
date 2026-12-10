import type { SortKeyType } from "../types/sort.type.js";
import type {
    PreparedSortKeyType,
    SortDefaultsType,
} from "../utils/sort.util.js";
import type { IsSortedArgumentsType } from "./is-sorted.type.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import {
    assertSortDefaults,
    comparePreparedItems,
    normalizeSortKeys,
} from "../utils/sort.util.js";

/**
 * Reports whether each item is less than or equal to the next item.
 *
 * The comparison uses the same rules as {@link sortBy}. An empty array and a
 * one-item array are sorted, even when `keys` or the options would be invalid.
 * A non-array returns `false`. When the array has more than one item and the
 * keys or options are invalid, the result is `false`. This function does not
 * throw for those mistakes. An error thrown by your own key function
 * propagates. When `keys` is omitted, the items themselves are compared with
 * the call-level direction.
 */
export function isSorted<Item>(
    isSortedArguments: IsSortedArgumentsType<Item>,
): boolean;
export function isSorted(isSortedArguments: unknown): boolean;
export function isSorted(isSortedArguments: unknown): boolean {
    const resolved =
        readArgumentRecord<IsSortedArgumentsType<unknown>>(isSortedArguments);
    if (resolved === undefined) return false;

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return false;
    if (array.length <= 1) return true;

    const keys = readKeys(resolved);
    if (keys === undefined) return false;

    for (let index = 1; index < array.length; index += 1) {
        const comparison = comparePreparedItems({
            left: array[index - 1] as unknown,
            leftIndex: index - 1,
            right: array[index] as unknown,
            rightIndex: index,
            array,
            keys,
        });
        if (comparison > 0) return false;
    }

    return true;
}

/**
 * Normalizes keys, turning invalid options into `undefined`.
 *
 */
function readKeys(
    isSortedArguments: IsSortedArgumentsType<unknown>,
): PreparedSortKeyType<unknown>[] | undefined {
    try {
        const defaults = assertSortDefaults(
            sortDefaultsFrom(isSortedArguments),
            "isSorted",
        );
        const source =
            isSortedArguments.keys === undefined
                ? [((item: unknown) => item) as SortKeyType<unknown>]
                : isSortedArguments.keys;

        return normalizeSortKeys({
            functionName: "isSorted",
            keys: source,
            defaults,
        });
    } catch (error) {
        if (error instanceof RangeError || error instanceof TypeError) {
            return undefined;
        }

        throw error;
    }
}

/** Copies defined sort options into a defaults object. */
function sortDefaultsFrom(
    source: IsSortedArgumentsType<unknown>,
): SortDefaultsType {
    const defaults: SortDefaultsType = {};
    if (source.direction !== undefined) {
        defaults.direction = source.direction;
    }

    if (source.locale !== undefined) {
        defaults.locale = source.locale;
    }

    if (source.numeric !== undefined) {
        defaults.numeric = source.numeric;
    }

    if (source.sensitivity !== undefined) {
        defaults.sensitivity = source.sensitivity;
    }

    if (source.nulls !== undefined) {
        defaults.nulls = source.nulls;
    }

    return defaults;
}
