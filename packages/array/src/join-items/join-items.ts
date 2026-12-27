import type { JoinItemsArgumentsType } from "./join-items.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Joins the formatted items into one string.
 *
 * `separator` goes between items, and `lastSeparator` goes before the last one.
 * An empty array gives `""`, and one item is just that item formatted, with no
 * separator. Two items are joined by `lastSeparator` when it is set, otherwise
 * by `separator`. Three or more items use `separator` between every pair except
 * the last. An empty string is a valid separator. A bare array is the same as
 * `{ array }`. The input is not mutated.
 *
 * @throws Only what `format`, or `String` on an item that cannot become text,
 * throws.
 * @decision Two items are joined by `lastSeparator` alone, without `separator`.
 * @example
 * joinItems({ array: ["A", "B", "C"], lastSeparator: ", and " }) // "A, B, and C"
 * joinItems({ array: ["A", "B"], lastSeparator: " and " }) // "A and B"
 * joinItems(["A"]) // "A"
 */
export function joinItems<Item>(array: readonly Item[]): string;
export function joinItems<Item>(
    joinItemsArguments: JoinItemsArgumentsType<Item>,
): string;
export function joinItems<Item>(
    input: readonly Item[] | JoinItemsArgumentsType<Item>,
): string {
    const {
        array,
        separator = ", ",
        lastSeparator = separator,
        format = String,
    } = readArrayArguments<JoinItemsArgumentsType<Item>>(input);
    if (array.length === 0) return "";

    const lastIndex = array.length - 1;
    let text = format(array[0] as Item, 0);
    for (let index = 1; index < array.length; index += 1) {
        text += index === lastIndex ? lastSeparator : separator;
        text += format(array[index] as Item, index);
    }

    return text;
}
