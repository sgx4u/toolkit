import type { EqualsType } from "../types/equals.type.js";
import type { IsUniqueArgumentsType } from "./is-unique.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { createMembership, sameValueZero } from "../utils/equality.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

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
    const {
        array,
        by,
        equals = sameValueZero,
    } = readArrayArguments<IsUniqueArgumentsType<Item>>(input);
    const values: readonly unknown[] =
        by === undefined ? array : array.map(resolveIteratee(by));
    const seen = createMembership<unknown>(
        by === undefined ? (equals as EqualsType<unknown>) : sameValueZero,
    );
    for (const value of values) {
        if (seen.has(value)) return false;

        seen.add(value);
    }

    return true;
}
