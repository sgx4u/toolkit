import type { ToggleItemArgumentsType } from "./toggle-item.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Removes every item equal to `item`, or inserts `item` when none is equal.
 *
 * Equality is SameValueZero unless `equals` is given, so `NaN` equals `NaN`. An
 * empty array gets `item` at the chosen end. The input is not mutated, and the
 * result is always a new array.
 *
 * @decision One equal item removes every equal item, not only the first.
 * @example
 * toggleItem({ array: [1, 2, 2, 3], item: 2 }) // [1, 3]
 * toggleItem({ array: [1, 3], item: 2 }) // [1, 3, 2]
 * toggleItem({ array: [1, 3], item: 2, placement: "start" }) // [2, 1, 3]
 * @see {@link replaceItem} Swaps a matching item for another instead of removing it.
 * @see {@link removeItems} Removes by value or predicate and never inserts.
 */
export function toggleItem<Item>({
    array,
    item,
    equals = sameValueZero,
    placement = "end",
}: ToggleItemArgumentsType<Item>): Item[] {
    const isOther = (candidate: Item): boolean =>
        !equals({ left: candidate, right: item });
    const kept = array.filter(isOther);
    if (kept.length < array.length) return kept;

    return placement === "start" ? [item, ...array] : [...array, item];
}
