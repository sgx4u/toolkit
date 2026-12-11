import type { RemoveAtIndexesArgumentsType } from "./remove-at-indexes.type.js";
import { resolveIndex } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Removes every listed index and returns a new array.
 *
 * Negative indexes count from the end. Out-of-range indexes and values
 * that are not integers are skipped. Duplicate indexes remove the element
 * once. The order of `indexes` does not change which items remain. A
 * present `indexes` value that is not an array throws before the source
 * array is read.
 *
 * @returns The kept items, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `indexes` is missing or is not an array, even when `array` is not an array.
 * @example
 * removeAtIndexes({ array: [1, 2, 3, 4], indexes: [0, -1] });
 */
export function removeAtIndexes<Item>(
    removeAtIndexesArguments: RemoveAtIndexesArgumentsType<Item>,
): Item[] | undefined {
    const resolved = readArgumentRecord<RemoveAtIndexesArgumentsType<Item>>(
        removeAtIndexesArguments,
    );
    if (resolved === undefined) return undefined;
    if (!Array.isArray(resolved.indexes)) {
        throw typeError({
            functionName: "removeAtIndexes",
            name: "indexes",
            requirement: "an array",
            received: resolved.indexes,
        });
    }

    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    return withoutIndexes({ array, indexes: resolved.indexes });
}

/**
 * Copies `array`, leaving out every in-range index.
 *
 * @param indexes - Caller-supplied indexes. Invalid entries are skipped.
 */
function withoutIndexes<Item>({
    array,
    indexes,
}: {
    array: readonly Item[];
    indexes: readonly unknown[];
}): Item[] {
    const removed = new Set<number>();
    for (const index of indexes) {
        if (typeof index !== "number") {
            continue;
        }

        const resolvedIndex = resolveIndex({ index, length: array.length });
        if (resolvedIndex === undefined) {
            continue;
        }

        removed.add(resolvedIndex);
    }

    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (removed.has(index)) {
            continue;
        }

        result.push(array[index] as Item);
    }

    return result;
}
