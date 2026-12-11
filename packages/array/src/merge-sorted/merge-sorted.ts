import type { DirectionType } from "../types/sort.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import type { SortDefaultsType } from "../utils/sort.util.js";
import type { MergeSortedArgumentsType } from "./merge-sorted.type.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import {
    compareSortKeys,
    searchComparison,
    searchKeyReader,
} from "../utils/sort.util.js";

/**
 * Merges two sorted arrays into a new sorted array.
 *
 * Both inputs are assumed sorted ascending, with nullish keys, `NaN`, and
 * invalid dates last. When the keys compare equal, the item from `first` is taken, so
 * ties keep `first` ahead of `second`. Either side not being an array
 * returns `undefined`. The inputs are not mutated. A function `by` is
 * called with the item, index `0`, and a one-element array.
 *
 * @returns The merged array, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag.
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
 * Copies defined search options. Direction stays ascending.
 */
function sortDefaultsFrom(
    source: MergeSortedArgumentsType<unknown>,
): SortDefaultsType {
    const defaults: SortDefaultsType = {};
    if (source.locale !== undefined) {
        defaults.locale = source.locale;
    }

    if (source.numeric !== undefined) {
        defaults.numeric = source.numeric;
    }

    return defaults;
}

/**
 * Merges two sorted arrays. A tie takes from `first`.
 *
 * @param direction - Always `"ascending"` for this merge.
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
    while (leftIndex < first.length && rightIndex < second.length) {
        const left = first[leftIndex] as Item;
        const right = second[rightIndex] as Item;
        const comparison = compareSortKeys({
            left: read(left),
            right: read(right),
            direction,
            nulls,
            collator,
        });
        if (comparison <= 0) {
            result.push(left);
            leftIndex += 1;
        } else {
            result.push(right);
            rightIndex += 1;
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
