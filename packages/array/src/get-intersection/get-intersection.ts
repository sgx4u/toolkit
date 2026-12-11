import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { GetIntersectionArgumentsType } from "./get-intersection.type.js";
import {
    createMembership,
    membershipFrom,
    resolveEquals,
    uniqueInOrder,
} from "../utils/equality.util.js";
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

/**
 * Keeps items from the first array that appear in every later array.
 *
 * The result is unique and stays in first-seen order. One array returns
 * that array's unique items. An empty list returns `[]`, not `undefined`.
 * `by` wins over `equals`. The stored value is the item from the first array.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 *
 * @returns The intersection, or `undefined` when `arrays` is not an array of arrays.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function getIntersection<Item>(
    arrays: readonly (readonly Item[])[],
): Item[] | undefined;
export function getIntersection<Item>(
    getIntersectionArguments: GetIntersectionArgumentsType<Item>,
): Item[] | undefined;
export function getIntersection(
    getIntersectionArguments: unknown,
): unknown[] | undefined;
export function getIntersection(
    getIntersectionArguments: unknown,
): unknown[] | undefined {
    const resolved = readArraysArguments<GetIntersectionArgumentsType<unknown>>(
        getIntersectionArguments,
    );
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;
    if (comparison.kind === "key") {
        return intersectionByKey({ arrays, read: comparison.read });
    }

    return intersectionByEquals({ arrays, equals: comparison.equals });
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
            functionName: "getIntersection",
            name: "by",
            value: by,
        });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "getIntersection",
        ),
    };
}

/**
 * @param arrays - Arrays of items. The first array supplies the result.
 */
function intersectionByKey<Item>({
    arrays,
    read,
}: {
    arrays: readonly (readonly Item[])[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Item[] {
    const first = arrays[0] as readonly Item[] | undefined;
    if (first === undefined) return [];

    const later = keySets({ arrays, read });
    const seen = new Set<unknown>();
    const result: Item[] = [];
    for (let index = 0; index < first.length; index += 1) {
        const item = first[index] as Item;
        const key = read(item, index, first);
        if (seen.has(key)) {
            continue;
        }

        if (!later.every((keys) => keys.has(key))) {
            continue;
        }

        seen.add(key);
        result.push(item);
    }

    return result;
}

/**
 * @param arrays - Arrays of items. The first array supplies the result.
 */
function intersectionByEquals<Item>({
    arrays,
    equals,
}: {
    arrays: readonly (readonly Item[])[];
    equals: EqualsType<Item>;
}): Item[] {
    const first = arrays[0] as readonly Item[] | undefined;
    if (first === undefined) return [];
    if (arrays.length === 1) {
        return uniqueInOrder({ array: first, equals, keep: "first" });
    }

    const memberships = [];
    for (let arrayIndex = 1; arrayIndex < arrays.length; arrayIndex += 1) {
        memberships.push(
            membershipFrom({
                array: arrays[arrayIndex] as readonly Item[],
                equals,
                membersAreLater: true,
            }),
        );
    }

    const kept = createMembership(equals);
    const result: Item[] = [];
    for (let index = 0; index < first.length; index += 1) {
        const item = first[index] as Item;
        if (kept.has(item)) {
            continue;
        }

        if (!memberships.every((membership) => membership.has(item))) {
            continue;
        }

        kept.add(item);
        result.push(item);
    }

    return result;
}

/** Builds a key set for every array after the first. */
function keySets<Item>({
    arrays,
    read,
}: {
    arrays: readonly (readonly Item[])[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Set<unknown>[] {
    const sets: Set<unknown>[] = [];
    for (let arrayIndex = 1; arrayIndex < arrays.length; arrayIndex += 1) {
        const array = arrays[arrayIndex] as readonly Item[];
        const keys = new Set<unknown>();
        for (let index = 0; index < array.length; index += 1) {
            keys.add(read(array[index] as Item, index, array));
        }

        sets.push(keys);
    }

    return sets;
}
