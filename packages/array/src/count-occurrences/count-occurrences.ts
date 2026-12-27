import type { CountOccurrencesArgumentsType } from "./count-occurrences.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Counts the items equal to `value`.
 *
 * The default comparison is SameValueZero, so `NaN` equals `NaN` and `-0`
 * equals `0`, and objects match by reference. A custom `equals` replaces that
 * comparison. An empty array, or a value that never matches, gives `0`. The
 * input is not mutated.
 *
 * @example
 * countOccurrences({ array: [1, 2, 1], value: 1 }) // 2
 * countOccurrences({ array: [Number.NaN, 1], value: Number.NaN }) // 1
 * @see {@link findIndexes} Lists the positions of matching items instead of counting them.
 */
export function countOccurrences<Item>({
    array,
    value,
    equals = sameValueZero,
}: CountOccurrencesArgumentsType<Item>): number {
    let count = 0;
    for (const item of array) {
        if (equals({ left: item, right: value })) count += 1;
    }

    return count;
}
