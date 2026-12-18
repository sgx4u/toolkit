import type { CountByArgumentsType } from "./count-by.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Counts items by a key.
 *
 * The record key is `String` of the `by` result, so `1` and `"1"` share a
 * bucket. JavaScript lists integer-like keys in numeric order before the other
 * keys, which stay in first-seen order. An empty array gives an empty record.
 * The input is not mutated.
 *
 * @example
 * countBy({ array: [1.2, 1.5, 2.1], by: Math.floor }) // { 1: 2, 2: 1 }
 * @see {@link groupBy} Returns the items of each group, not only their count.
 * @see {@link getFrequencies} Counts values with SameValueZero and keeps the original value.
 */
export function countBy<Item>({
    array,
    by,
}: CountByArgumentsType<Item>): Record<string, number> {
    const read = resolveIteratee(by);
    const counts = new Map<string, number>();
    for (let index = 0; index < array.length; index += 1) {
        const key = String(read(array[index] as Item, index, array));
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Object.fromEntries(counts);
}
