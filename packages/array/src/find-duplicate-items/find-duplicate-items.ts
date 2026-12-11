import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { FindDuplicateItemsArgumentsType } from "./find-duplicate-items.type.js";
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

/** One first-seen item and how many times it occurs. */
type ItemCountType<Item> = {
    item: Item;
    count: number;
};

/**
 * Returns the first occurrence of each value that appears more than once.
 *
 * `[1, 2, 1, 3, 2]` returns `[1, 2]`. The order is the order of those first
 * occurrences. `by` wins over `equals` and compares keys with SameValueZero.
 * The stored value is the original item.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns The first copy of each duplicate, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is present and is not an iteratee, or when `by` is omitted and `equals` is not a function.
 */
export function findDuplicateItems<Item>(
    array: readonly Item[],
): Item[] | undefined;
export function findDuplicateItems<Item>(
    findDuplicateItemsArguments: FindDuplicateItemsArgumentsType<Item>,
): Item[] | undefined;
export function findDuplicateItems(
    findDuplicateItemsArguments: unknown,
): unknown[] | undefined;
export function findDuplicateItems(
    findDuplicateItemsArguments: unknown,
): unknown[] | undefined {
    const resolved = readArrayArguments<
        FindDuplicateItemsArgumentsType<unknown>
    >(findDuplicateItemsArguments);
    if (resolved === undefined) return undefined;

    const comparison = readComparison<unknown>({
        by: resolved.by,
        equals: resolved.equals,
    });
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const groups =
        comparison.kind === "key"
            ? groupsByKey({ array, read: comparison.read })
            : groupsByEquals({ array, equals: comparison.equals });
    const result: unknown[] = [];
    for (const group of groups) {
        if (group.count > 1) {
            result.push(group.item);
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
            functionName: "findDuplicateItems",
            name: "by",
            value: by,
        });
        return { kind: "key", read: resolveIteratee(by as IterateeType<Item>) };
    }

    return {
        kind: "equals",
        equals: resolveEquals(
            equals as EqualsType<Item> | undefined,
            "findDuplicateItems",
        ),
    };
}

/**
 * @returns First-seen items and their counts.
 */
function groupsByEquals<Item>({
    array,
    equals,
}: {
    array: readonly Item[];
    equals: EqualsType<Item>;
}): ItemCountType<Item>[] {
    if (equals === sameValueZero) {
        return groupsByKey({ array, read: (item) => item });
    }

    const groups: ItemCountType<Item>[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const group = groups.find((candidate) =>
            equals({ left: candidate.item, right: item }),
        );
        if (group === undefined) {
            groups.push({ item, count: 1 });
            continue;
        }
        group.count += 1;
    }

    return groups;
}

/**
 * @returns First-seen items and their counts.
 */
function groupsByKey<Item>({
    array,
    read,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): ItemCountType<Item>[] {
    const groups: ItemCountType<Item>[] = [];
    const indexes = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = read(item, index, array);
        const groupIndex = indexes.get(key);
        if (groupIndex === undefined) {
            indexes.set(key, groups.length);
            groups.push({ item, count: 1 });
            continue;
        }

        const group = groups[groupIndex] as ItemCountType<Item>;
        group.count += 1;
    }

    return groups;
}
