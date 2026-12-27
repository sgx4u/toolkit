import type { GroupByArgumentsType } from "./group-by.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Groups items by a key.
 *
 * The default result is a record keyed by `String` of the `by` result, so `1`
 * and `"1"` share a group. With `asMap: true` the result is a `Map` keyed by
 * the original results. Items keep their input order in each group. An empty
 * array gives an empty record or an empty map. The input is not mutated.
 *
 * @decision The default result is a plain object, so whole-number keys come first in key order, not in first-seen order.
 * @example
 * groupBy({ array: [1.2, 1.5, 2.1], by: Math.floor }) // { 1: [1.2, 1.5], 2: [2.1] }
 * groupBy({ array: [1.2, 2.1], by: Math.floor, asMap: true }) // Map { 1 => [1.2], 2 => [2.1] }
 * @see {@link groupByKeys} Groups by several keys, nesting one record per key.
 * @see {@link countBy} Returns only how many items fall in each group.
 * @see {@link indexBy} Keeps one item per key instead of a list.
 * @see {@link orderByKeys} Returns one item per key, in the order of the keys.
 */
export function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item> & { asMap: true },
): Map<unknown, Item[]>;
export function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item> & { asMap?: false },
): Record<string, Item[]>;
export function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item>,
): Map<unknown, Item[]> | Record<string, Item[]>;
export function groupBy<Item>({
    array,
    by,
    asMap = false,
}: GroupByArgumentsType<Item>): Map<unknown, Item[]> | Record<string, Item[]> {
    const read = resolveIteratee(by);
    const groups = new Map<unknown, Item[]>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const result = read(item, index, array);
        const key = asMap ? result : String(result);
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [item]);
        else group.push(item);
    }

    // `Object.fromEntries` defines own properties, so a `__proto__` key stays data.
    return asMap ? groups : Object.fromEntries(groups as Map<string, Item[]>);
}
