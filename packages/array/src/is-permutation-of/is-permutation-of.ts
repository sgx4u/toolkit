import type { EqualsType } from "../types/equals.type.js";
import type { IsPermutationOfArgumentsType } from "./is-permutation-of.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Reports whether two arrays hold the same items with the same multiplicities.
 *
 * Order does not matter. `[1, 2, 2]` is a permutation of `[2, 1, 2]`, and it is
 * not a permutation of `[1, 2]`. `NaN` equals `NaN` by default. Bad input never
 * throws. An error thrown by your own `equals` propagates. A non-array, or an
 * `equals` that is not a function, returns `false`.
 */
export function isPermutationOf<Item>(
    isPermutationOfArguments: IsPermutationOfArgumentsType<Item>,
): boolean;
export function isPermutationOf(isPermutationOfArguments: unknown): boolean;
export function isPermutationOf(isPermutationOfArguments: unknown): boolean {
    const resolved = readArgumentRecord<IsPermutationOfArgumentsType<unknown>>(
        isPermutationOfArguments,
    );
    if (resolved === undefined) return false;

    const equals = readEquals<unknown>(resolved.equals);
    const array = readArray<unknown>(resolved.array);
    const other = readArray<unknown>(resolved.other);
    if (equals === undefined || array === undefined || other === undefined) {
        return false;
    }

    if (array.length !== other.length) return false;
    if (equals === sameValueZero) return sameCounts({ array, other });

    return sameCountsWithEquals({ array, other, equals });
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

/** Compares multiplicities with a `Map`, which uses SameValueZero. */
function sameCounts({
    array,
    other,
}: {
    array: readonly unknown[];
    other: readonly unknown[];
}): boolean {
    const counts = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        counts.set(item, (counts.get(item) ?? 0) + 1);
    }

    for (let index = 0; index < other.length; index += 1) {
        const item = other[index] as unknown;
        const count = counts.get(item);
        if (count === undefined) return false;
        if (count === 1) {
            counts.delete(item);
            continue;
        }

        counts.set(item, count - 1);
    }

    return counts.size === 0;
}

/**
 * Compares multiplicities with a custom equality function.
 *
 * The copy of `other` is local. The input arrays are not mutated.
 */
function sameCountsWithEquals({
    array,
    other,
    equals,
}: {
    array: readonly unknown[];
    other: readonly unknown[];
    equals: EqualsType<unknown>;
}): boolean {
    const unmatched = other.slice();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        const matchIndex = unmatched.findIndex((candidate) =>
            equals({ left: candidate, right: item }),
        );
        if (matchIndex < 0) return false;

        unmatched.splice(matchIndex, 1);
    }

    return unmatched.length === 0;
}
