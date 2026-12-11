import type { IterateeType } from "../types/iteratee.type.js";
import type { GetUniqueSortedArgumentsType } from "./get-unique-sorted.type.js";
import { sameValueZero } from "../utils/equality.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Drops adjacent duplicates from an array that is already sorted.
 *
 * This is one pass. It is not a full unique: a later repeat that is not
 * next to its twin is kept. Comparison is SameValueZero on the key, or on
 * the item when `by` is omitted. `NaN` matches `NaN`, and `-0` matches `0`.
 * The input is not mutated.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns A new array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is present and is not an iteratee.
 */
export function getUniqueSorted<Item>(
    array: readonly Item[],
): Item[] | undefined;
export function getUniqueSorted<Item>(
    getUniqueSortedArguments: GetUniqueSortedArgumentsType<Item>,
): Item[] | undefined;
export function getUniqueSorted(
    getUniqueSortedArguments: unknown,
): unknown[] | undefined;
export function getUniqueSorted(
    getUniqueSortedArguments: unknown,
): unknown[] | undefined {
    const resolved = readArrayArguments<GetUniqueSortedArgumentsType<unknown>>(
        getUniqueSortedArguments,
    );
    if (resolved === undefined) return undefined;

    const read = readKey<unknown>(resolved.by);
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    return dropAdjacent({ array, read });
}

/**
 * Resolves `by` when it is present.
 *
 * @returns A key reader. The item itself is the key when `by` is omitted.
 * @throws {@link TypeError} When `by` is present and is not an iteratee.
 */
function readKey<Item>(
    by: unknown,
): (item: Item, index: number, array: readonly Item[]) => unknown {
    if (by === undefined) return (item: Item) => item;

    assertIteratee({ functionName: "getUniqueSorted", name: "by", value: by });
    return resolveIteratee(by as IterateeType<Item>);
}

/** Copies items, skipping a key that matches the previous key. */
function dropAdjacent<Item>({
    array,
    read,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Item[] {
    const result: Item[] = [];
    let previousKey: unknown;
    let hasPrevious = false;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = read(item, index, array);
        if (hasPrevious && sameValueZero({ left: key, right: previousKey })) {
            continue;
        }

        result.push(item);
        previousKey = key;
        hasPrevious = true;
    }

    return result;
}
