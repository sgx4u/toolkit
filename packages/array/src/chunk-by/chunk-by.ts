import type { ChunkByArgumentsType } from "./chunk-by.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Splits an array into groups of consecutive items that share a key.
 *
 * A new group starts each time the key changes. Keys are compared with
 * SameValueZero, so `NaN` matches `NaN` and `-0` matches `0`. An empty array
 * gives `[]`, and a missing property is the key `undefined`. The input is not
 * mutated, and each group is a new array.
 *
 * @decision Only neighbours are compared, so a later repeat of an earlier key starts a new group.
 * @example
 * chunkBy({ array: [1, 1, 2, 2, 1], by: (item) => item }) // [[1, 1], [2, 2], [1]]
 * @see {@link chunk} Starts a new group at a fixed size, not where a key changes.
 * @see {@link chunkWhen} Starts a new group where two neighbours meet a condition.
 */
export function chunkBy<Item>({
    array,
    by,
}: ChunkByArgumentsType<Item>): Item[][] {
    const getKey = resolveIteratee(by);
    const groups: Item[][] = [];
    let previousKey: unknown;

    array.forEach((item, index) => {
        const key = getKey(item, index, array);
        if (index > 0 && sameValueZero({ left: previousKey, right: key })) {
            groups[groups.length - 1]?.push(item);
        } else {
            groups.push([item]);
        }

        previousKey = key;
    });

    return groups;
}
