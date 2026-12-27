import type { TakeLastWhileArgumentsType } from "./take-last-while.type.js";

/**
 * Returns the trailing run of items that satisfy `predicate`.
 *
 * `predicate` is called with the item, its index and the array, starting at the
 * last item. The run stops at the first item that does not satisfy it, and
 * `predicate` is not called after that. A truthy result counts. The run keeps
 * its original order. An empty array gives `[]`, and so does an array whose
 * last item fails. An array where every item passes comes back as a copy. The
 * result is always a new array, and the input is not mutated.
 *
 * @example
 * takeLastWhile({ array: [1, 2, 3, 4], predicate: (item) => item > 2 }) // [3, 4]
 * @see {@link takeWhile} Takes the leading run, not the trailing one.
 * @see {@link dropLastWhile} Keeps the rest before the trailing run, not the run itself.
 * @see {@link dropWhile} Keeps the rest after the leading run.
 * @see {@link splitWhen} Splits at the first match and returns both sides.
 */
export function takeLastWhile<Item>({
    array,
    predicate,
}: TakeLastWhileArgumentsType<Item>): Item[] {
    let start = array.length;
    while (start > 0 && predicate(array[start - 1] as Item, start - 1, array)) {
        start -= 1;
    }

    return array.slice(start);
}
