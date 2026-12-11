import type { SortKeyType } from "../types/sort.type.js";
import type { PreparedSortKeyType } from "../utils/sort.util.js";
import type { IsSortedArgumentsType } from "./is-sorted.type.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";
import {
    assertSortDefaults,
    compareSortKeys,
    normalizeSortKeys,
    sortDefaultsFrom,
} from "../utils/sort.util.js";

/**
 * Reports whether each item is less than or equal to the next item.
 *
 * The comparison uses the same rules as {@link sortBy}. An empty array and a
 * one-item array are sorted. A non-array returns `false`. Invalid keys or
 * options return `false` before the array is checked, whatever its length.
 * This function does not throw for those mistakes. An error thrown by your
 * own key function propagates. When `keys` is omitted, the items themselves
 * are compared with the call-level direction.
 *
 * A bare array is the same as `{ array }`.
 */
export function isSorted<Item>(array: readonly Item[]): boolean;
export function isSorted<Item>(
    isSortedArguments: IsSortedArgumentsType<Item>,
): boolean;
export function isSorted(isSortedArguments: unknown): boolean;
export function isSorted(isSortedArguments: unknown): boolean {
    const resolved =
        readArrayArguments<IsSortedArgumentsType<unknown>>(isSortedArguments);
    if (resolved === undefined) return false;

    const keys = readKeys(resolved);
    if (keys === undefined) return false;

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return false;

    // Each item's keys are read once and reused when it becomes the left
    // item. A later key is read only when the earlier keys tie.
    let previousKeys: unknown[] = [];
    for (let index = 1; index < array.length; index += 1) {
        const currentKeys: unknown[] = [];
        for (const [keyIndex, key] of keys.entries()) {
            if (!(keyIndex in previousKeys)) {
                previousKeys[keyIndex] = key.read(
                    array[index - 1],
                    index - 1,
                    array,
                );
            }
            currentKeys[keyIndex] = key.read(array[index], index, array);
            const comparison = compareSortKeys({
                left: previousKeys[keyIndex],
                right: currentKeys[keyIndex],
                direction: key.direction,
                nulls: key.nulls,
                collator: key.collator,
            });
            if (comparison > 0) return false;
            if (comparison < 0) break;
        }
        previousKeys = currentKeys;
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
