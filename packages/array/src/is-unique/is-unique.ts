import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { IsUniqueArgumentsType } from "./is-unique.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { isIterateeValue, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/** One way to decide that two items are the same. */
type ItemComparisonType<Item> =
    | {
          kind: "key";
          read: (item: Item, index: number, array: readonly Item[]) => unknown;
      }
    | { kind: "equals"; equals: EqualsType<Item> };

/**
 * Reports whether every item is distinct.
 *
 * An empty array is unique. `by` wins over `equals` and uses SameValueZero on
 * the key. Bad input never throws. An error thrown by your own `by` or `equals`
 * propagates. A non-array returns `false`. A non-empty array with an invalid
 * `by`, or with an invalid `equals` when `by` is omitted, returns `false`.
 *
 * A bare array is the same as `{ array }`.
 */
export function isUnique<Item>(array: readonly Item[]): boolean;
export function isUnique<Item>(
    isUniqueArguments: IsUniqueArgumentsType<Item>,
): boolean;
export function isUnique(isUniqueArguments: unknown): boolean;
export function isUnique(isUniqueArguments: unknown): boolean {
    const resolved =
        readArrayArguments<IsUniqueArgumentsType<unknown>>(isUniqueArguments);
    if (resolved === undefined) return false;

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return false;
    if (array.length === 0) return true;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    if (comparison === undefined) return false;
    if (comparison.kind === "key") {
        return !hasRepeatedKey({ array, read: comparison.read });
    }

    return !hasRepeatedItem({ array, equals: comparison.equals });
}

/**
 * Resolves `by` or `equals` without throwing. `by` wins.
 *
 * @param equals - An optional comparer, used only when `by` is omitted.
 * @returns The comparison, or `undefined` when the selected option is invalid.
 */
function readComparison<Item>({
    by,
    equals,
}: {
    by: unknown;
    equals: unknown;
}): ItemComparisonType<Item> | undefined {
    if (by !== undefined) {
        if (!isIterateeValue(by)) return undefined;

        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    if (equals !== undefined && typeof equals !== "function") return undefined;

    const resolved =
        equals === undefined ? sameValueZero : (equals as EqualsType<Item>);
    return { kind: "equals", equals: resolved };
}

/**
 * @returns `true` when an item occurs more than once.
 */
function hasRepeatedItem<Item>({
    array,
    equals,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
}): boolean {
    if (equals === sameValueZero) {
        return hasRepeatedKey({ array, read: (item) => item });
    }

    const seen: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        if (
            seen.some((candidate) => equals({ left: candidate, right: item }))
        ) {
            return true;
        }

        seen.push(item);
    }

    return false;
}

/**
 * @returns `true` when a key occurs more than once.
 */
function hasRepeatedKey<Item>({
    array,
    read,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): boolean {
    const seen = new Set<unknown>();
    for (let index = 0; index < array.length; index += 1) {
        const key = read(array[index] as Item, index, array);
        if (seen.has(key)) return true;

        seen.add(key);
    }

    return false;
}
