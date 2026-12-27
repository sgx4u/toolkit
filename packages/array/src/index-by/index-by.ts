import type { IndexByArgumentsType } from "./index-by.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Keeps one item for each key.
 *
 * The record key is `String` of the `by` result, so distinct objects share
 * `"[object Object]"`. `onConflict` picks the item kept when a key repeats:
 * `"last"` (the default) keeps the latest, `"first"` the earliest. `1` and
 * `"1"` share a key. An empty array gives an empty record. The input is not
 * mutated.
 *
 * @throws {@link RangeError} When `onConflict` is `"throw"` and a key repeats.
 * @decision The result is a plain object, so whole-number keys come first in key order, not in first-seen order.
 * @example
 * indexBy({ array: [{ id: "a" }, { id: "b" }], by: "id" }) // { a: { id: "a" }, b: { id: "b" } }
 * indexBy({ array: [{ id: "a", n: 1 }, { id: "a", n: 2 }], by: "id", onConflict: "first" }) // { a: { id: "a", n: 1 } }
 * @see {@link groupBy} Keeps every item of a key as a list.
 * @see {@link orderByKeys} Returns one item per key, in the order of the keys.
 * @see {@link upsertByKey} Replaces or appends items of another array by key.
 */
export function indexBy<Item>({
    array,
    by,
    onConflict = "last",
}: IndexByArgumentsType<Item>): Record<string, Item> {
    const read = resolveIteratee(by);
    const items = new Map<string, Item>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = String(read(item, index, array));
        if (items.has(key)) {
            if (onConflict === "throw") {
                throw new RangeError(
                    `indexBy: by must give distinct keys when onConflict is "throw", received ${JSON.stringify(key)} twice`,
                );
            }
            if (onConflict === "first") continue;
        }

        items.set(key, item);
    }

    return Object.fromEntries(items);
}
