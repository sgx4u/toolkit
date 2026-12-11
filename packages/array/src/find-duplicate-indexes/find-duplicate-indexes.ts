import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { FindDuplicateIndexesArgumentsType } from "./find-duplicate-indexes.type.js";
import { resolveEquals, sameValueZero } from "../utils/equality.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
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
 * Returns every index of each value that appears more than once.
 *
 * The first index is included. `[1, 2, 1, 3, 2]` returns `[0, 1, 2, 4]`.
 * The indexes are ascending. `by` wins over `equals`.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns The indexes, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function findDuplicateIndexes<Item>(
    array: readonly Item[],
): number[] | undefined;
export function findDuplicateIndexes<Item>(
    findDuplicateIndexesArguments: FindDuplicateIndexesArgumentsType<Item>,
): number[] | undefined;
export function findDuplicateIndexes(
    findDuplicateIndexesArguments: unknown,
): number[] | undefined;
export function findDuplicateIndexes(
    findDuplicateIndexesArguments: unknown,
): number[] | undefined {
    const resolved = readArrayArguments<
        FindDuplicateIndexesArgumentsType<unknown>
    >(findDuplicateIndexesArguments);
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const groups =
        comparison.kind === "key"
            ? indexesByKey({ array, read: comparison.read })
            : indexesByEquals({ array, equals: comparison.equals });
    const result: number[] = [];
    for (const indexes of groups) {
        if (indexes.length > 1) {
            for (const index of indexes) {
                result.push(index);
            }
        }
    }

    result.sort((left, right) => left - right);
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
            functionName: "findDuplicateIndexes",
            name: "by",
            value: by,
        });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "findDuplicateIndexes",
        ),
    };
}

/**
 * @returns Index lists, one per first-seen item.
 */
function indexesByEquals<Item>({
    array,
    equals,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
}): number[][] {
    if (equals === sameValueZero) {
        return indexesByKey({ array, read: (item) => item });
    }

    const items: Item[] = [];
    const groups: number[][] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        let groupIndex = -1;
        for (let candidate = 0; candidate < items.length; candidate += 1) {
            if (equals({ left: items[candidate] as Item, right: item })) {
                groupIndex = candidate;
                break;
            }
        }

        if (groupIndex < 0) {
            items.push(item);
            groups.push([index]);
            continue;
        }

        const group = groups[groupIndex] as number[];
        group.push(index);
    }

    return groups;
}

/**
 * @returns Index lists, one per first-seen key.
 */
function indexesByKey<Item>({
    array,
    read,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): number[][] {
    const groups: number[][] = [];
    const indexes = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const key = read(array[index] as Item, index, array);
        const groupIndex = indexes.get(key);
        if (groupIndex === undefined) {
            indexes.set(key, groups.length);
            groups.push([index]);
            continue;
        }

        const group = groups[groupIndex] as number[];
        group.push(index);
    }

    return groups;
}
