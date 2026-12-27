import type { DropWhileArgumentsType } from "./drop-while.type.js";

/**
 * Drops the leading run of items that satisfy `predicate` and returns the rest.
 *
 * The first item that does not satisfy `predicate` starts the result, and
 * `predicate` is not called after that. An empty array gives `[]`, and so does
 * an array where every item passes. An array whose first item fails comes back
 * as a copy. The result is always a new array, and the input is not mutated.
 *
 * @example
 * dropWhile({ array: [1, 2, 3, 1], predicate: (item) => item < 3 }) // [3, 1]
 * @see {@link takeWhile} Returns the leading run itself, not the rest.
 * @see {@link dropLastWhile} Drops the trailing run, not the leading one.
 * @see {@link takeLastWhile} Returns the trailing run itself.
 * @see {@link splitWhen} Splits at the first match and returns both sides.
 */
export function dropWhile<Item>({
    array,
    predicate,
}: DropWhileArgumentsType<Item>): Item[] {
    let start = 0;
    while (
        start < array.length &&
        predicate(array[start] as Item, start, array)
    ) {
        start += 1;
    }

    return array.slice(start);
}
