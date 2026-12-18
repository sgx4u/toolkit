import type { IsDisjointArgumentsType } from "./is-disjoint.type.js";
import { createMembershipFrom } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Reports whether two arrays share no item.
 *
 * Empty arrays are disjoint, so an empty `first` or `second` gives `true`.
 * Repeats do not matter. `NaN` matches `NaN` by default, so `[NaN]` and `[NaN]`
 * are not disjoint, and `-0` matches `0`. With the default equality the work is
 * linear; a custom `equals` compares items pair by pair and stops at the first
 * match. The inputs are not mutated.
 *
 * @example
 * isDisjoint({ first: [1, 2], second: [3, 4] }) // true
 * isDisjoint({ first: [1, 2], second: [2, 3] }) // false
 * @see {@link isSubset} Asks whether all items of one array are in another.
 * @see {@link getIntersection} Returns the shared items.
 */
export function isDisjoint<Item>({
    first,
    second,
    equals = sameValueZero,
}: IsDisjointArgumentsType<Item>): boolean {
    const members = createMembershipFrom({
        items: second,
        equals,
        membersAreLater: true,
    });

    return !first.some((item) => members.has(item));
}
