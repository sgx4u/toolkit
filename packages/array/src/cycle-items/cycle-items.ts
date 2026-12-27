import type { CycleItemsArgumentsType } from "./cycle-items.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Takes `count` items from an array, starting over after the last one.
 *
 * A `count` larger than the array wraps around it. A `count` of `0`, or an
 * empty array with any valid `count`, gives `[]`. Items keep their references,
 * and the input is not mutated.
 *
 * @throws {@link RangeError} When `count` is not a non-negative integer, or is more than 1,000,000.
 * @decision An empty array with a `count` above 1,000,000 throws, though it would create nothing, because the limit is checked before the array is looked at.
 * @example
 * cycleItems({ array: [1, 2, 3], count: 5 }) // [1, 2, 3, 1, 2]
 * cycleItems({ array: [1, 2, 3], count: 2 }) // [1, 2]
 * @see {@link repeatArray} Repeats the whole array a number of times.
 */
export function cycleItems<Item>({
    array,
    count,
}: CycleItemsArgumentsType<Item>): Item[] {
    assertNonNegativeInteger({
        functionName: "cycleItems",
        name: "count",
        value: count,
    });
    assertResultCount({ functionName: "cycleItems", count });

    const length = array.length === 0 ? 0 : count;

    return Array.from(
        { length },
        (_, index) => array[index % array.length] as Item,
    );
}
