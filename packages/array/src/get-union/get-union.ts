import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { GetUnionArgumentsType } from "./get-union.type.js";
import { createMembership, resolveEquals } from "../utils/equality.util.js";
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
 * Keeps the first-seen item from every array.
 *
 * One membership is shared across the whole list, so a value that appears
 * in a later array is dropped when an earlier array already had it. `by`
 * wins over `equals`: the key is compared with SameValueZero, and the
 * stored value is the original item. An empty list returns `[]`.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 *
 * @returns The union, or `undefined` when `arrays` is not an array of arrays.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function getUnion<Item>(
    arrays: readonly (readonly Item[])[],
): Item[] | undefined;
export function getUnion<Item>(
    getUnionArguments: GetUnionArgumentsType<Item>,
): Item[] | undefined;
export function getUnion(getUnionArguments: unknown): unknown[] | undefined;
export function getUnion(getUnionArguments: unknown): unknown[] | undefined {
    const resolved =
        readArraysArguments<GetUnionArgumentsType<unknown>>(getUnionArguments);
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;
    if (comparison.kind === "key") {
        return unionByKey({ arrays, read: comparison.read });
    }

    return unionByEquals({ arrays, equals: comparison.equals });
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
        assertIteratee({ functionName: "getUnion", name: "by", value: by });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "getUnion",
        ),
    };
}

/**
 * @returns First-seen items.
 */
function unionByKey<Item>({
    arrays,
    read,
}: {
    arrays: readonly (readonly Item[])[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Item[] {
    const seen = new Set<unknown>();
    const result: Item[] = [];
    for (let arrayIndex = 0; arrayIndex < arrays.length; arrayIndex += 1) {
        const array = arrays[arrayIndex] as readonly Item[];
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            const key = read(item, index, array);
            if (seen.has(key)) {
                continue;
            }

            seen.add(key);
            result.push(item);
        }
    }

    return result;
}

/**
 * @returns First-seen items.
 */
function unionByEquals<Item>({
    arrays,
    equals,
}: {
    arrays: readonly (readonly Item[])[];
    equals: EqualsType<Item>;
}): Item[] {
    const membership = createMembership(equals);
    const result: Item[] = [];
    for (let arrayIndex = 0; arrayIndex < arrays.length; arrayIndex += 1) {
        const array = arrays[arrayIndex] as readonly Item[];
        for (let index = 0; index < array.length; index += 1) {
            const item = array[index] as Item;
            if (membership.has(item)) {
                continue;
            }

            membership.add(item);
            result.push(item);
        }
    }

    return result;
}
