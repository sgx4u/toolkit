import type { ScanItemsArgumentsType } from "./scan-items.type.js";

/**
 * Returns every accumulated value of a left-to-right reduction, one per item.
 *
 * The first result is `reducer(initial, array[0], 0)`, and each later result
 * uses the previous result as the accumulator. `initial` itself is not in the
 * result. An empty array gives `[]` and does not call `reducer`. The result
 * has the same length as the input. The result is a new array, and the input
 * is not mutated.
 *
 * @example
 * scanItems({ array: [1, 2, 3], initial: 0, reducer: (sum, item) => sum + item }) // [1, 3, 6]
 * scanItems({ array: [], initial: 0, reducer: (sum, item) => sum + item }) // []
 * @see {@link reduceAsync} Reduces asynchronously and returns only the last accumulator.
 */
export function scanItems<Item, Result>({
    array,
    reducer,
    initial,
}: ScanItemsArgumentsType<Item, Result>): Result[] {
    const result: Result[] = [];
    let accumulator = initial;
    for (let index = 0; index < array.length; index += 1) {
        accumulator = reducer(accumulator, array[index] as Item, index, array);
        result.push(accumulator);
    }

    return result;
}
