import type {
    ArrayMultisetDiffType,
    DiffArraysArgumentsType,
} from "./diff-arrays.type.js";
import type { EqualsType } from "../types/equals.type.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the multiset difference of two arrays.
 *
 * `removed` holds items of `first` that were not matched in `second`.
 * `added` holds items of `second` that were not matched in `first`. One
 * match consumes one occurrence. Both lists keep appearance order.
 *
 * Either side not being an array returns `undefined`. The inputs are not
 * mutated.
 *
 * @returns `{ added, removed }`, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function diffArrays<Item>(
    diffArraysArguments: DiffArraysArgumentsType<Item>,
): ArrayMultisetDiffType<Item> | undefined;
export function diffArrays(
    input: unknown,
): ArrayMultisetDiffType<unknown> | undefined;
export function diffArrays(
    input: unknown,
): ArrayMultisetDiffType<unknown> | undefined {
    const diffArraysArguments =
        readArgumentRecord<DiffArraysArgumentsType<unknown>>(input);
    if (diffArraysArguments === undefined) return undefined;

    const first = readArray(diffArraysArguments.first);
    const second = readArray(diffArraysArguments.second);
    if (first === undefined || second === undefined) return undefined;

    return multisetDiff({
        first,
        second,
        equals: resolveEquals(diffArraysArguments.equals, "diffArrays"),
    });
}

/**
 * @returns Added and removed items, in appearance order.
 */
function multisetDiff({
    first,
    second,
    equals,
}: {
    first: readonly unknown[];
    second: readonly unknown[];
    equals: EqualsType<unknown>;
}): ArrayMultisetDiffType<unknown> {
    const matched = new Array<boolean>(second.length).fill(false);
    const removed: unknown[] = [];
    for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
        const item = first[firstIndex] as unknown;
        const matchIndex = unmatchedIndex({
            array: second,
            matched,
            item,
            equals,
        });
        if (matchIndex === undefined) {
            removed.push(item);
            continue;
        }
        matched[matchIndex] = true;
    }

    const added: unknown[] = [];
    for (let secondIndex = 0; secondIndex < second.length; secondIndex += 1) {
        if (!matched[secondIndex]) {
            added.push(second[secondIndex] as unknown);
        }
    }

    return { added, removed };
}

/**
 * @param matched - Which indexes are already consumed.
 * @returns The first unmatched equal index, or `undefined`.
 */
function unmatchedIndex({
    array,
    matched,
    item,
    equals,
}: {
    array: readonly unknown[];
    matched: readonly boolean[];
    item: unknown;
    equals: EqualsType<unknown>;
}): number | undefined {
    for (let index = 0; index < array.length; index += 1) {
        if (matched[index]) {
            continue;
        }

        if (equals({ left: item, right: array[index] as unknown })) {
            return index;
        }
    }

    return undefined;
}
