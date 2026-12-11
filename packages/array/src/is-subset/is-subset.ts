import type { EqualsType } from "../types/equals.type.js";
import type { IsSubsetArgumentsType } from "./is-subset.type.js";
import { membershipFrom, sameValueZero } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Reports whether every item of `array` appears in `of`.
 *
 * An empty array is a subset of any array, including an empty one. Multiplicity
 * is ignored: `[1, 1]` is a subset of `[1]`. Bad input never throws. An error
 * thrown by your own `equals` propagates. A non-array, or an `equals` that is
 * not a function, returns `false`.
 */
export function isSubset<Item>(
    isSubsetArguments: IsSubsetArgumentsType<Item>,
): boolean;
export function isSubset(isSubsetArguments: unknown): boolean;
export function isSubset(isSubsetArguments: unknown): boolean {
    const resolved =
        readArgumentRecord<IsSubsetArgumentsType<unknown>>(isSubsetArguments);
    if (resolved === undefined) return false;

    const equals = readEquals<unknown>(resolved.equals);
    const array = readArray<unknown>(resolved.array);
    const of = readArray<unknown>(resolved.of);
    if (equals === undefined || array === undefined || of === undefined) {
        return false;
    }

    const members = membershipFrom({
        array: of,
        equals,
        membersAreLater: true,
    });
    for (let index = 0; index < array.length; index += 1) {
        if (!members.has(array[index] as unknown)) return false;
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
