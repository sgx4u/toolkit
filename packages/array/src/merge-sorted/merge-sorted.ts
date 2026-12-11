import type { DirectionType } from "../types/sort.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { MergeSortedArgumentsType } from "./merge-sorted.type.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import {
    compareSortKeys,
    searchComparison,
    searchKeyReader,
    sortDefaultsFrom,
} from "../utils/sort.util.js";

/**
 * Merges two sorted arrays into a new sorted array.
 *
 * Both inputs are assumed sorted
 * in the order `direction`, `nulls`, and `sensitivity` describe, which by default is ascending with nullish keys, `NaN`, and invalid dates last. When the keys compare equal, the item from `first` is taken, so
 * ties keep `first` ahead of `second`. Either side not being an array
 * returns `undefined`. The inputs are not mutated. A function `by` is
 * called with the item, index `0`, and a one-element array.
 *
 * @returns The merged array, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag, or `direction`, `nulls`, or `sensitivity` is not an allowed value.
 */
export function mergeSorted<Item>(
    mergeSortedArguments: MergeSortedArgumentsType<Item>,
): Item[] | undefined;
export function mergeSorted(
    mergeSortedArguments: unknown,
): unknown[] | undefined;
export function mergeSorted(
    mergeSortedArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArgumentRecord<MergeSortedArgumentsType<unknown>>(
            mergeSortedArguments,
        );
    if (resolved === undefined) return undefined;

    const search = searchComparison({
        functionName: "mergeSorted",
        defaults: sortDefaultsFrom(resolved),
        numeric: resolved.numeric === true,
    });
    const read = searchKeyReader(
        resolved.by as IterateeType<unknown> | undefined,
        "mergeSorted",
    );
    const first = readArray<unknown>(resolved.first);
    const second = readArray<unknown>(resolved.second);
    if (first === undefined || second === undefined) return undefined;

    return merge({
        first,
        second,
        read,
        collator: search.collator,
        nulls: search.nulls,
        direction: search.direction,
    });
}

/**
 * Merges two sorted arrays. A tie takes from `first`.
 *
 * @param direction - The direction both inputs are sorted in.
 * @returns A new array.
 */
function merge<Item>({
    first,
    second,
    read,
    collator,
    nulls,
    direction,
}: {
    first: readonly Item[];
    second: readonly Item[];
    read: (item: Item) => unknown;
    collator: Intl.Collator;
    nulls: "first" | "last";
    direction: DirectionType;
}): Item[] {
    const result: Item[] = [];
    let leftIndex = 0;
    let rightIndex = 0;
    if (first.length > 0 && second.length > 0) {
        // Each key is read once: only the side that advanced is read again.
        let leftKey = read(first[0] as Item);
        let rightKey = read(second[0] as Item);
        while (leftIndex < first.length && rightIndex < second.length) {
            const comparison = compareSortKeys({
                left: leftKey,
                right: rightKey,
                direction,
                nulls,
                collator,
            });
            if (comparison <= 0) {
                result.push(first[leftIndex] as Item);
                leftIndex += 1;
                if (leftIndex < first.length) {
                    leftKey = read(first[leftIndex] as Item);
                }
            } else {
                result.push(second[rightIndex] as Item);
                rightIndex += 1;
                if (rightIndex < second.length) {
                    rightKey = read(second[rightIndex] as Item);
                }
            }
        }
    }

    for (let index = leftIndex; index < first.length; index += 1) {
        result.push(first[index] as Item);
    }

    for (let index = rightIndex; index < second.length; index += 1) {
        result.push(second[index] as Item);
    }

    return result;
}
