import type { IsSubsetArgumentsType } from "./is-subset.type.js";
import { createMembershipFrom } from "../utils/comparison.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Reports whether every item of `array` appears in `of`.
 *
 * An empty array is a subset of any array, including an empty one. Repeats are
 * ignored, so `[1, 1]` is a subset of `[1]`. `NaN` matches `NaN` by default,
 * and `-0` matches `0`. With the default equality the work is linear; a custom
 * `equals` compares items pair by pair. The inputs are not mutated.
 *
 * @example
 * isSubset({ array: [1, 1], of: [1, 2] }) // true
 * @see {@link isSuperset} Asks the same question the other way round.
 * @see {@link isDisjoint} Asks whether two arrays share nothing.
 */
export function isSubset<Item>({
    array,
    of,
    equals = sameValueZero,
}: IsSubsetArgumentsType<Item>): boolean {
    const members = createMembershipFrom({
        items: of,
        equals,
        membersAreLater: true,
    });

    return array.every((item) => members.has(item));
}
