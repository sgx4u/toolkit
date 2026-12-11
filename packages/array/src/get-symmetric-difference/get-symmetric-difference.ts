import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { GetSymmetricDifferenceArgumentsType } from "./get-symmetric-difference.type.js";
import { resolveEquals, sameValueZero } from "../utils/equality.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArrayList,
    readArraysArguments,
} from "../utils/argument-record.util.js";

/** One way to decide that two items are the same. */
type ItemComparisonType<Item> =
    | {
          kind: "key";
          read: (item: Item, index: number, array: readonly Item[]) => unknown;
      }
    | { kind: "equals"; equals: EqualsType<Item> };

/** One first-seen item and how many arrays contain it. */
type PresenceType<Item> = {
    item: Item;
    count: number;
};

/**
 * Keeps items that occur in an odd number of input arrays.
 *
 * Each array contributes at most one to the count, so duplicates inside one
 * array do not change the result. Order is first-seen across the arrays from
 * left to right. Two arrays are the usual symmetric difference. An empty
 * list returns `[]`. `by` wins over `equals`. The stored value is the first
 * item that produced the key.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 *
 * @returns The symmetric difference, or `undefined` when `arrays` is not an array of arrays.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function getSymmetricDifference<Item>(
    arrays: readonly (readonly Item[])[],
): Item[] | undefined;
export function getSymmetricDifference<Item>(
    getSymmetricDifferenceArguments: GetSymmetricDifferenceArgumentsType<Item>,
): Item[] | undefined;
export function getSymmetricDifference(
    getSymmetricDifferenceArguments: unknown,
): unknown[] | undefined;
export function getSymmetricDifference(
    getSymmetricDifferenceArguments: unknown,
): unknown[] | undefined {
    const resolved = readArraysArguments<
        GetSymmetricDifferenceArgumentsType<unknown>
    >(getSymmetricDifferenceArguments);
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    const presences =
        comparison.kind === "key"
            ? presencesByKey({ arrays, read: comparison.read })
            : presencesByEquals({ arrays, equals: comparison.equals });
    const result: unknown[] = [];
    for (const presence of presences) {
        if (presence.count % 2 === 1) {
            result.push(presence.item);
        }
    }

    return result;
}

/**
 * Resolves `by` or `equals`. `by` wins.
 *
 * @param equals - An optional comparer, used only when `by` is omitted.
 * @throws {@link TypeError} When the selected option has the wrong type.
 */
function readComparison<Item>({
    by,
    equals,
}: {
    by: unknown;
    equals: unknown;
}): ItemComparisonType<Item> {
    if (by !== undefined) {
        assertIteratee({
            functionName: "getSymmetricDifference",
            name: "by",
            value: by,
        });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "getSymmetricDifference",
        ),
    };
}

/**
 * @returns First-seen items and how many arrays contain each item.
 */
function presencesByEquals<Item>({
    arrays,
    equals,
}: {
    arrays: readonly (readonly Item[])[];
    equals: EqualsType<Item>;
}): PresenceType<Item>[] {
    if (equals === sameValueZero) {
        return presencesByKey({ arrays, read: (item) => item });
    }

    const presences: PresenceType<Item>[] = [];
    for (let arrayIndex = 0; arrayIndex < arrays.length; arrayIndex += 1) {
        const array = arrays[arrayIndex] as readonly Item[];
        const seenHere: Item[] = [];
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            if (
                seenHere.some((candidate) =>
                    equals({ left: candidate, right: item }),
                )
            ) {
                continue;
            }

            seenHere.push(item);
            const presence = presences.find((candidate) =>
                equals({ left: candidate.item, right: item }),
            );
            if (presence === undefined) {
                presences.push({ item, count: 1 });
                continue;
            }
            presence.count += 1;
        }
    }

    return presences;
}

/**
 * @returns First-seen items and how many arrays contain each key.
 */
function presencesByKey<Item>({
    arrays,
    read,
}: {
    arrays: readonly (readonly Item[])[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): PresenceType<Item>[] {
    const presences: PresenceType<Item>[] = [];
    const indexes = new Map<unknown, number>();
    for (let arrayIndex = 0; arrayIndex < arrays.length; arrayIndex += 1) {
        const array = arrays[arrayIndex] as readonly Item[];
        const seenHere = new Set<unknown>();
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            const key = read(item, index, array);
            if (seenHere.has(key)) {
                continue;
            }

            seenHere.add(key);
            const groupIndex = indexes.get(key);
            if (groupIndex === undefined) {
                indexes.set(key, presences.length);
                presences.push({ item, count: 1 });
                continue;
            }

            const presence = presences[groupIndex] as PresenceType<Item>;
            presence.count += 1;
        }
    }

    return presences;
}
