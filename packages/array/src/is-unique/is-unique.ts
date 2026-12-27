import type { IsUniqueArgumentsType } from "./is-unique.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveComparison } from "../utils/comparison.util.js";
import { createMembership } from "../utils/equality.util.js";

/**
 * Reports whether no two items are equal.
 *
 * An empty array and an array of one item are unique. A bare array is the same
 * as `{ array }`. `by` wins over `equals` and compares its results with
 * SameValueZero. The default equality is SameValueZero, so `NaN` matches `NaN`,
 * `0` matches `-0`, and objects match by reference. It runs in linear time; a
 * custom `equals` compares each item with the earlier ones. The input is not
 * mutated.
 *
 * @example
 * isUnique([1, 2, 3]) // true
 * isUnique({ array: [{ id: 1 }, { id: 1 }], by: "id" }) // false
 * @see {@link getUniqueItems} Removes the repeats instead of reporting them.
 */
export function isUnique<Item>(array: readonly Item[]): boolean;
export function isUnique<Item>(
    isUniqueArguments: IsUniqueArgumentsType<Item>,
): boolean;
export function isUnique<Item>(
    input: readonly Item[] | IsUniqueArgumentsType<Item>,
): boolean {
    const { array, by, equals } =
        readArrayArguments<IsUniqueArgumentsType<Item>>(input);
    const comparison = resolveComparison({ by, equals });
    const seen = createMembership(comparison.equals);
    for (const key of comparison.keysOf(array)) {
        if (seen.has(key)) return false;

        seen.add(key);
    }

    return true;
}
