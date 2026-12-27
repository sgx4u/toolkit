import type { RemoveItemsArgumentsType } from "./remove-items.type.js";
import { createMembershipFrom } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Removes the items that match a predicate or equal one of `values`.
 *
 * When both `predicate` and `values` are set, an item is removed when either
 * matches. Equality is SameValueZero unless `equals` is given, so `NaN` equals
 * `NaN`. When nothing matches, including for an empty array or an empty
 * `values`, the result is a copy. The result is always a new array and the
 * input is not mutated.
 *
 * @example
 * removeItems({ array: [1, 2, 3, 2], values: [2] }) // [1, 3]
 * removeItems({ array: [1, 2, 3, 4], predicate: (item) => item % 2 === 0 }) // [1, 3]
 * removeItems({ array: [1, 2, 3, 4], predicate: (item) => item === 1, values: [4] }) // [2, 3]
 * @see {@link removeAtIndexes} Removes by index instead of by value.
 * @see {@link toggleItem} Removes an item, or adds it when it is missing.
 */
export function removeItems<Item>({
    array,
    predicate,
    values = [],
    equals = sameValueZero,
}: RemoveItemsArgumentsType<Item>): Item[] {
    const listed = createMembershipFrom({
        items: values,
        equals,
        membersAreLater: true,
    });

    return array.filter(
        (item, index) => !(predicate?.(item, index, array) || listed.has(item)),
    );
}
