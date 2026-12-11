import type { PreparedSortKeyType } from "../utils/sort.util.js";
import type { SortByArgumentsType } from "./sort-by.type.js";
import { copyArray } from "../utils/array.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import {
    assertSortDefaults,
    compareSortKeys,
    normalizeSortKeys,
    sortDefaultsFrom,
} from "../utils/sort.util.js";

/** One item, its original index, and the keys already read from it. */
type DecoratedType<Item> = {
    item: Item;
    index: number;
    values: unknown[];
};

/**
 * Sorts a copy of `array` by one or more keys.
 *
 * The sort is stable: equal keys keep their input order. Later keys break
 * ties. A key's direction, locale, numeric mode, sensitivity, and null
 * placement override the call-level defaults. `null`, `undefined`, `NaN`,
 * and invalid-date keys use `nulls` (default `"last"`), and that placement
 * does not flip when the direction is descending. An empty `keys` list
 * returns a shallow copy. Each key function is called once, with the item,
 * its original index, and the source array.
 *
 * @returns The sorted copy, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `keys` is not an array, a key is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `direction`, `sensitivity`, `nulls`, or `locale` is not an allowed value.
 */
export function sortBy<Item>(
    sortByArguments: SortByArgumentsType<Item>,
): Item[] | undefined;
export function sortBy(sortByArguments: unknown): unknown[] | undefined;
export function sortBy(sortByArguments: unknown): unknown[] | undefined {
    const resolved =
        readArgumentRecord<SortByArgumentsType<unknown>>(sortByArguments);
    if (resolved === undefined) return undefined;

    const defaults = assertSortDefaults(sortDefaultsFrom(resolved), "sortBy");
    const keys = normalizeSortKeys({
        functionName: "sortBy",
        keys: resolved.keys,
        defaults,
    });
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    return sortStable({ array, keys });
}

/**
 * Sorts by precomputed keys and uses the original index to break ties.
 *
 * @param keys - Normalized keys. Empty means a shallow copy.
 * @returns A new array.
 */
function sortStable<Item>({
    array,
    keys,
}: {
    array: readonly Item[];
    keys: readonly PreparedSortKeyType<Item>[];
}): Item[] {
    if (keys.length === 0) return copyArray(array);

    const decorated = decorate({ array, keys });
    const sorted = decorated.toSorted((left, right) =>
        compareDecorated({ left, right, keys }),
    );
    const result: Item[] = [];
    for (const entry of sorted) {
        result.push(entry.item);
    }

    return result;
}

/**
 * Reads every key once.
 *
 * @returns DecoratedType items in input order.
 */
function decorate<Item>({
    array,
    keys,
}: {
    array: readonly Item[];
    keys: readonly PreparedSortKeyType<Item>[];
}): DecoratedType<Item>[] {
    const decorated: DecoratedType<Item>[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const values: unknown[] = [];
        for (const key of keys) {
            values.push(key.read(item, index, array));
        }

        decorated.push({ item, index, values });
    }

    return decorated;
}

/**
 * Compares precomputed keys, then the original index.
 *
 * @param keys - Normalized keys, aligned with `values`.
 * @returns A negative number, zero, or a positive number.
 */
function compareDecorated<Item>({
    left,
    right,
    keys,
}: {
    left: DecoratedType<Item>;
    right: DecoratedType<Item>;
    keys: readonly PreparedSortKeyType<Item>[];
}): number {
    for (let keyIndex = 0; keyIndex < keys.length; keyIndex += 1) {
        const key = keys[keyIndex] as PreparedSortKeyType<Item>;
        const comparison = compareSortKeys({
            left: left.values[keyIndex] as unknown,
            right: right.values[keyIndex] as unknown,
            direction: key.direction,
            nulls: key.nulls,
            collator: key.collator,
        });
        if (comparison !== 0) return comparison;
    }

    return left.index - right.index;
}
