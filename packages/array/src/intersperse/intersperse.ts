import type { IntersperseArgumentsType } from "./intersperse.type.js";

/**
 * Places a separator between the items of an array and returns a new array.
 *
 * An empty array gives `[]` and a one-item array gives a copy of it, because no
 * pair of neighbours exists. The same separator value is used every time, not
 * copied, and items keep their references. The input is not mutated.
 *
 * @example
 * intersperse({ array: [1, 2, 3], separator: 0 }) // [1, 0, 2, 0, 3]
 * intersperse({ array: [1, 2], separator: "and" }) // [1, "and", 2]
 * @see {@link joinItems} Joins items into a string instead of an array.
 */
export function intersperse<Item, Separator = Item>({
    array,
    separator,
}: IntersperseArgumentsType<Item, Separator>): (Item | Separator)[] {
    return array.flatMap((item, index) =>
        index === 0 ? [item] : [separator, item],
    );
}
