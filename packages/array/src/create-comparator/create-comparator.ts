import type { CreateComparatorArgumentsType } from "./create-comparator.type.js";
import { typeError } from "../utils/errors.util.js";
import { readArgumentRecord } from "../utils/argument-record.util.js";
import {
    assertSortDefaults,
    comparatorForKeys,
    normalizeSortKeys,
    sortDefaultsFrom,
} from "../utils/sort.util.js";

/**
 * Builds a comparator from the same keys {@link sortBy} accepts.
 *
 * The result is `(left, right) => -1 | 0 | 1`. It does not take an array
 * and does not return `undefined`. A key function is called with the item,
 * index `0`, and a one-element array containing that item, because a
 * pairwise comparator has no source array. Invalid keys throw.
 *
 * @returns A comparator. `0` means the keys tied.
 * @throws {@link TypeError} When `createComparatorArguments` is not an object or is an array, `keys` is not an array, a key is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `direction`, `sensitivity`, `nulls`, or `locale` is not an allowed value.
 */
export function createComparator<Item>(
    createComparatorArguments: CreateComparatorArgumentsType<Item>,
): (left: Item, right: Item) => -1 | 0 | 1 {
    const resolved = readArgumentRecord<CreateComparatorArgumentsType<Item>>(
        createComparatorArguments,
    );
    if (resolved === undefined) {
        throw typeError({
            functionName: "createComparator",
            name: "arguments",
            requirement: "an arguments object such as { keys }",
            received: createComparatorArguments,
        });
    }

    const defaults = assertSortDefaults(
        sortDefaultsFrom(resolved),
        "createComparator",
    );
    const keys = normalizeSortKeys({
        functionName: "createComparator",
        keys: resolved.keys,
        defaults,
    });
    return comparatorForKeys(keys);
}
