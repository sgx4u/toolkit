import type { EqualsType } from "../types/equals.type.js";
import type { IsDisjointArgumentsType } from "./is-disjoint.type.js";
import { membershipFrom, sameValueZero } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Reports whether two arrays share no item.
 *
 * Empty arrays are disjoint. Bad input never throws. An error thrown by your
 * own `equals` propagates. A non-array, or an `equals` that is not a function,
 * returns `false`. `NaN` matches `NaN` by default, so `[NaN]` and `[NaN]` are
 * not disjoint.
 */
export function isDisjoint<Item>(
    isDisjointArguments: IsDisjointArgumentsType<Item>,
): boolean;
export function isDisjoint(isDisjointArguments: unknown): boolean;
export function isDisjoint(isDisjointArguments: unknown): boolean {
    const resolved =
        readArgumentRecord<IsDisjointArgumentsType<unknown>>(
            isDisjointArguments,
        );
    if (resolved === undefined) return false;

    const equals = readEquals<unknown>(resolved.equals);
    const first = readArray<unknown>(resolved.first);
    const second = readArray<unknown>(resolved.second);
    if (equals === undefined || first === undefined || second === undefined) {
        return false;
    }

    const members = membershipFrom({
        array: second,
        equals,
        membersAreLater: true,
    });
    for (let index = 0; index < first.length; index += 1) {
        if (members.has(first[index] as unknown)) return false;
    }

    return true;
}

/**
 * Reads `equals` without throwing.
 *
 * @returns The comparer, or `undefined` when it is not a function.
 */
function readEquals<Item>(equals: unknown): EqualsType<Item> | undefined {
    if (equals === undefined) return sameValueZero;
    if (typeof equals !== "function") return undefined;

    return equals as EqualsType<Item>;
}
