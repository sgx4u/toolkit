import type { EqualsType } from "../types/equals.type.js";
import type { IsEqualArrayArgumentsType } from "./is-equal-array.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Reports whether two arrays have the same length and the same items in order.
 *
 * A hole is equal to `undefined`. `NaN` equals `NaN` by default, and `-0`
 * equals `0`. A different order is not equal. Bad input never throws. An error
 * thrown by your own `equals` propagates. A non-array, or an `equals` that is
 * not a function, returns `false`.
 *
 * @example isEqualArray({ first: [1, Number.NaN], second: [1, Number.NaN] })
 */
export function isEqualArray<Item>(
    isEqualArrayArguments: IsEqualArrayArgumentsType<Item>,
): boolean;
export function isEqualArray(isEqualArrayArguments: unknown): boolean;
export function isEqualArray(isEqualArrayArguments: unknown): boolean {
    const resolved = readArgumentRecord<IsEqualArrayArgumentsType<unknown>>(
        isEqualArrayArguments,
    );
    if (resolved === undefined) return false;

    const equals = readEquals<unknown>(resolved.equals);
    const first = readArray<unknown>(resolved.first);
    const second = readArray<unknown>(resolved.second);
    if (equals === undefined || first === undefined || second === undefined) {
        return false;
    }

    if (first.length !== second.length) return false;

    for (let index = 0; index < first.length; index += 1) {
        if (
            !equals({
                left: first[index] as unknown,
                right: second[index] as unknown,
            })
        )
            return false;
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
