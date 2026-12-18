import type { TakeWhileArgumentsType } from "./take-while.type.js";

/**
 * Returns the leading run of items that satisfy `predicate`.
 *
 * `predicate` is called with the item, its index and the array. The run ends
 * before the first item that does not satisfy it, and `predicate` is not called
 * after that. A truthy result counts. An empty array gives `[]`, and so does an
 * array whose first item fails. An array where every item passes comes back as
 * a copy. The result is always a new array, and the input is not mutated.
 *
 * @example
 * takeWhile({ array: [1, 2, 3, 1], predicate: (item) => item < 3 }) // [1, 2]
 * @see {@link takeLastWhile} Takes the trailing run, not the leading one.
 * @see {@link dropWhile} Keeps the rest after the leading run, not the run itself.
 * @see {@link dropLastWhile} Keeps the rest before the trailing run.
 * @see {@link splitWhen} Splits at the first match and returns both sides.
 */
export function takeWhile<Item>({
    array,
    predicate,
}: TakeWhileArgumentsType<Item>): Item[] {
    let end = 0;
    while (end < array.length && predicate(array[end] as Item, end, array)) {
        end += 1;
    }

    return array.slice(0, end);
}
