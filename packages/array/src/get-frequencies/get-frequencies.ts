import type {
    FrequencyEntryType,
    GetFrequenciesArgumentsType,
} from "./get-frequencies.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns how often each distinct value appears, in first-seen order.
 *
 * `value` is the item, or the `by` result when `by` is set. `item` is the
 * first occurrence. Keys use SameValueZero. Numbers are not required.
 *
 * An empty array returns `undefined`, not an empty array. A value that is
 * not an arguments object, or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The frequencies, or `undefined` when there is nothing to count.
 * @throws {@link TypeError} When `by` is set and is not an iteratee.
 */
export function getFrequencies<Item>(
    array: readonly Item[],
): FrequencyEntryType<Item>[] | undefined;
export function getFrequencies<Item>(
    getFrequenciesArguments: GetFrequenciesArgumentsType<Item>,
): FrequencyEntryType<Item>[] | undefined;
export function getFrequencies(
    input: unknown,
): FrequencyEntryType<unknown>[] | undefined;
export function getFrequencies(
    input: unknown,
): FrequencyEntryType<unknown>[] | undefined {
    const getFrequenciesArguments =
        readArrayArguments<GetFrequenciesArgumentsType<unknown>>(input);
    if (getFrequenciesArguments === undefined) return undefined;

    if (getFrequenciesArguments.by !== undefined) {
        assertIteratee({
            functionName: "getFrequencies",
            name: "by",
            value: getFrequenciesArguments.by,
        });
    }

    const array = readArray(getFrequenciesArguments.array);
    if (array === undefined) return undefined;

    if (array.length === 0) return undefined;

    return countValues({ array, by: getFrequenciesArguments.by });
}

/**
 * @param array - A non-empty array.
 * @param by - An optional iteratee. Already checked when present.
 * @returns First-seen frequencies.
 */
function countValues({
    array,
    by,
}: {
    array: readonly unknown[];
    by: IterateeType<unknown> | undefined;
}): FrequencyEntryType<unknown>[] {
    const read = by === undefined ? undefined : resolveIteratee(by);
    const entries: FrequencyEntryType<unknown>[] = [];
    const indexByKey = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        const value = read === undefined ? item : read(item, index, array);
        const existing = indexByKey.get(value);
        if (existing === undefined) {
            indexByKey.set(value, entries.length);
            entries.push({ value, item, count: 1 });
            continue;
        }

        const entry = entries[existing] as FrequencyEntryType<unknown>;
        entry.count += 1;
    }

    return entries;
}
