import type {
    FrequencyEntryType,
    GetFrequenciesArgumentsType,
} from "./get-frequencies.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Returns how often each distinct value appears, in first-seen order.
 *
 * `value` is the item, or the `by` result when `by` is set, and `item` is the
 * first item that produced it. Values are compared with SameValueZero, so
 * objects match by reference. An empty array gives `[]`. A bare array is the
 * same as `{ array }`. The input is not mutated.
 *
 * @example
 * getFrequencies(["a", "b", "a"])
 * // [{ value: "a", item: "a", count: 2 }, { value: "b", item: "b", count: 1 }]
 * @see {@link getMode} Returns only the most frequent items.
 * @see {@link countBy} Counts into a record keyed by text.
 */
export function getFrequencies<Item>(
    array: readonly Item[],
): FrequencyEntryType<Item>[];
export function getFrequencies<Item>(
    getFrequenciesArguments: GetFrequenciesArgumentsType<Item> & {
        by?: undefined;
    },
): FrequencyEntryType<Item>[];
export function getFrequencies<Item>(
    getFrequenciesArguments: GetFrequenciesArgumentsType<Item>,
): FrequencyEntryType<Item, unknown>[];
export function getFrequencies<Item>(
    input: readonly Item[] | GetFrequenciesArgumentsType<Item>,
): FrequencyEntryType<Item, unknown>[] {
    const { array, by } =
        readArrayArguments<GetFrequenciesArgumentsType<Item>>(input);
    const read = by === undefined ? undefined : resolveIteratee(by);
    const entries = new Map<unknown, FrequencyEntryType<Item, unknown>>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read === undefined ? item : read(item, index, array);
        const entry = entries.get(value);
        if (entry === undefined) entries.set(value, { value, item, count: 1 });
        else entry.count += 1;
    }

    return [...entries.values()];
}
