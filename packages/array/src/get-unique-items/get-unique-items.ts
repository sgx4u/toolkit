import type { GetUniqueItemsArgumentsType } from "./get-unique-items.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { createMembership, sameValueZero } from "../utils/equality.util.js";

/**
 * Drops duplicate items, keeping the first or last occurrence.
 *
 * The result keeps the order of the kept occurrences, so with `keep: "last"` an
 * item sits at the position of its last occurrence. The default equality is
 * SameValueZero and runs in linear time: `NaN` matches `NaN`, `0` matches `-0`,
 * and objects match by reference. A custom `equals` compares each item with the
 * kept ones, and its `left` is the earlier item. An empty array gives `[]`. The
 * input is not mutated.
 *
 * @example
 * getUniqueItems([1, 2, 1, 3]) // [1, 2, 3]
 * getUniqueItems({ array: [1, 2, 1], keep: "last" }) // [2, 1]
 * @see {@link getUniqueItemsBy} Compares a key of each item, in linear time.
 * @see {@link getUniqueSorted} Drops only adjacent repeats of a sorted array.
 * @see {@link isUnique} Reports whether there is any repeat.
 */
export function getUniqueItems<Item>(array: readonly Item[]): Item[];
export function getUniqueItems<Item>(
    getUniqueItemsArguments: GetUniqueItemsArgumentsType<Item>,
): Item[];
export function getUniqueItems<Item>(
    input: readonly Item[] | GetUniqueItemsArgumentsType<Item>,
): Item[] {
    const {
        array,
        equals = sameValueZero,
        keep = "first",
    } = readArrayArguments<GetUniqueItemsArgumentsType<Item>>(input);
    const keepLast = keep === "last";
    // Walking from the end, the kept items are the later input of `equals`.
    const kept = createMembership<Item>(equals, keepLast);
    const result: Item[] = [];
    for (let step = 0; step < array.length; step += 1) {
        const item = array[keepLast ? array.length - 1 - step : step] as Item;
        if (kept.has(item)) continue;

        kept.add(item);
        result.push(item);
    }

    return keepLast ? result.reverse() : result;
}
