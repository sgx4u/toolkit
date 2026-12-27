import type { GroupByKeysArgumentsType } from "./group-by-keys.type.js";
import { groupBy } from "../group-by/group-by.js";

/**
 * Groups items once for each key, nesting one record per key.
 *
 * The deepest level is an `Item[]`. Record keys are `String` of the iteratee
 * result, as in `groupBy`. Each iteratee receives the item, its index in the
 * group being split and that group. An empty `keys` returns a shallow copy of
 * `array`. An empty array gives an empty record. The input is not mutated.
 *
 * @decision The result is typed `unknown`, because its depth depends on `keys` at run time.
 * @example
 * groupByKeys({ array: ["ab", "ac", "b"], keys: [(text) => text.length, (text) => text[0]] })
 * // { 1: { b: ["b"] }, 2: { a: ["ab", "ac"] } }
 * @see {@link groupBy} Groups by one key and can return a `Map`.
 * @see {@link pivotRows} Turns records into a table with rows and columns.
 */
export function groupByKeys<Item>({
    array,
    keys,
}: GroupByKeysArgumentsType<Item>): unknown {
    if (keys.length === 0) return [...array];

    return nestGroups({ array, keys, depth: 0 });
}

/** Groups `array` by the key at `depth`, then groups each group by the next key. */
function nestGroups<Item>({
    array,
    keys,
    depth,
}: GroupByKeysArgumentsType<Item> & { depth: number }): unknown {
    const groups = groupBy({ array, by: keys[depth] as (typeof keys)[number] });
    if (depth === keys.length - 1) return groups;

    return Object.fromEntries(
        Object.entries(groups).map(([key, items]) => [
            key,
            nestGroups({ array: items, keys, depth: depth + 1 }),
        ]),
    );
}
