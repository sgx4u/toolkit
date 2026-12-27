import type { IsEqualArrayArgumentsType } from "./is-equal-array.type.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Reports whether two arrays have the same length and equal items in the same
 * order.
 *
 * The default comparison is SameValueZero, so `NaN` equals `NaN` and `-0`
 * equals `0`; objects match by reference. Arrays of different lengths are never
 * equal, two empty arrays are equal, and a different order is not equal. The
 * comparison stops at the first unequal pair. The inputs are not mutated.
 *
 * @example
 * isEqualArray({ first: [1, Number.NaN], second: [1, Number.NaN] }) // true
 * isEqualArray({ first: [1, 2], second: [2, 1] }) // false
 */
export function isEqualArray<Item>({
    first,
    second,
    equals = sameValueZero,
}: IsEqualArrayArgumentsType<Item>): boolean {
    if (first.length !== second.length) return false;

    for (let index = 0; index < first.length; index += 1) {
        if (
            !equals({
                left: first[index] as Item,
                right: second[index] as Item,
            })
        ) {
            return false;
        }
    }

    return true;
}
