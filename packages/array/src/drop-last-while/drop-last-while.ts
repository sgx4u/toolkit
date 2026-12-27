import type { DropLastWhileArgumentsType } from "./drop-last-while.type.js";

/**
 * Drops the trailing run of items that satisfy `predicate` and returns the
 * rest.
 *
 * `predicate` is checked from the end, and the run stops at the first item that
 * does not satisfy it. The rest keeps its original order. An empty array gives
 * `[]`, and so does an array where every item passes. An array whose last item
 * fails comes back as a copy. The result is always a new array, and the input
 * is not mutated.
 *
 * @example
 * dropLastWhile({ array: [1, 2, 3, 4], predicate: (item) => item > 2 }) // [1, 2]
 * @see {@link takeLastWhile} Returns the trailing run itself, not the rest.
 * @see {@link dropWhile} Drops the leading run, not the trailing one.
 * @see {@link takeWhile} Returns the leading run itself.
 * @see {@link splitWhen} Splits at the first match and returns both sides.
 */
export function dropLastWhile<Item>({
    array,
    predicate,
}: DropLastWhileArgumentsType<Item>): Item[] {
    let end = array.length;
    while (end > 0 && predicate(array[end - 1] as Item, end - 1, array)) {
        end -= 1;
    }

    return array.slice(0, end);
}
