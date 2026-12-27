import type { GetUniqueItemsByArgumentsType } from "./get-unique-items-by.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Drops items whose `by` result was already seen, keeping the first or last.
 *
 * The result holds the original items in the order of the kept occurrences, so
 * with `keep: "last"` an item sits at the position of its last occurrence. An
 * empty array gives `[]`. The input is not mutated.
 *
 * @decision `by` results are compared with SameValueZero only, with no `equals` option, so objects match by reference and the work stays linear.
 * @example
 * getUniqueItemsBy({ array: [{ id: 1 }, { id: 2 }, { id: 1 }], by: "id" }) // [{ id: 1 }, { id: 2 }]
 * @see {@link getUniqueItems} Compares the items themselves and accepts a custom `equals`.
 * @see {@link upsertByKey} Replaces or appends items of another array by key.
 */
export function getUniqueItemsBy<Item>({
    array,
    by,
    keep = "first",
}: GetUniqueItemsByArgumentsType<Item>): Item[] {
    const keys = array.map(resolveIteratee(by));
    const keepLast = keep === "last";
    const seen = new Set<unknown>();
    const result: Item[] = [];
    for (let step = 0; step < array.length; step += 1) {
        const index = keepLast ? array.length - 1 - step : step;
        const key = keys[index];
        if (seen.has(key)) continue;

        seen.add(key);
        result.push(array[index] as Item);
    }

    return keepLast ? result.reverse() : result;
}
