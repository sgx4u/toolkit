import type { IsSupersetArgumentsType } from "./is-superset.type.js";
import { createMembershipFrom } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Reports whether `array` contains every item of `of`.
 *
 * Any array, including an empty one, contains an empty `of`. Repeats are
 * ignored. `NaN` matches `NaN` by default, and `-0` matches `0`. With the
 * default equality the work is linear; a custom `equals` compares items pair by
 * pair. The inputs are not mutated.
 *
 * @example
 * isSuperset({ array: [1, 2, 2], of: [2, 1] }) // true
 * @see {@link isSubset} Asks the same question the other way round.
 * @see {@link isDisjoint} Asks whether two arrays share nothing.
 */
export function isSuperset<Item>({
    array,
    of,
    equals = sameValueZero,
}: IsSupersetArgumentsType<Item>): boolean {
    const members = createMembershipFrom({ items: array, equals });

    return of.every((item) => members.has(item));
}
