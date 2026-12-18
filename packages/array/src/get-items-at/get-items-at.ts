import type { GetItemsAtArgumentsType } from "./get-items-at.type.js";

/**
 * Returns the items at `indexes`, in the order of `indexes`.
 *
 * A valid index is an integer from `-length` through `length - 1`, and a
 * negative one counts from the end. An index outside that range, or a fraction,
 * is skipped, so the result can be shorter than `indexes`. A duplicate index
 * repeats its item. An empty `array` or empty `indexes` gives `[]`. The result
 * is a new array, and neither input is mutated.
 *
 * @decision An index that is out of range or a fraction is skipped, not thrown on, while `updateAt`, `moveItem`, `swapItems` and `removeAtIndexes` throw on a fraction.
 * @example
 * getItemsAt({ array: ["a", "b", "c"], indexes: [2, 0, -1] }) // ["c", "a", "c"]
 * getItemsAt({ array: ["a", "b", "c"], indexes: [-1, 5, 1.5] }) // ["c"]
 */
export function getItemsAt<Item>({
    array,
    indexes,
}: GetItemsAtArgumentsType<Item>): Item[] {
    const items: Item[] = [];
    for (const index of indexes) {
        const position = index < 0 ? array.length + index : index;
        if (
            Number.isInteger(position) &&
            position >= 0 &&
            position < array.length
        ) {
            items.push(array[position] as Item);
        }
    }

    return items;
}
