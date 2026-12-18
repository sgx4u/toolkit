import type { RepeatArrayArgumentsType } from "./repeat-array.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Joins `times` copies of an array end to end and returns a new array.
 *
 * A `times` of `0` gives `[]`, and `1` gives a shallow copy. An empty array
 * gives `[]` for any valid `times`. Items keep their references. The input is
 * not mutated.
 *
 * @throws {@link RangeError} When `times` is not a non-negative integer.
 * @throws {@link RangeError} When the result would hold more than 1,000,000 items. The error comes before anything is built.
 * @decision The limit counts the items of the result, so an empty array with any valid `times` gives `[]` and does not throw, where `cycleItems` checks its count first.
 * @example
 * repeatArray({ array: [1, 2], times: 3 }) // [1, 2, 1, 2, 1, 2]
 * repeatArray({ array: [1, 2], times: 0 }) // []
 * @see {@link cycleItems} Takes an exact number of items, which can end partway through the array.
 */
export function repeatArray<Item>({
    array,
    times,
}: RepeatArrayArgumentsType<Item>): Item[] {
    assertNonNegativeInteger({
        functionName: "repeatArray",
        name: "times",
        value: times,
    });

    const length = array.length * times;
    assertResultCount({ functionName: "repeatArray", count: length });

    return Array.from(
        { length },
        (_, index) => array[index % array.length] as Item,
    );
}
