import type { InsertItemsArgumentsType } from "./insert-items.type.js";
import { readItem, resolveInsertIndex } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Inserts several items at an index and returns a new array.
 *
 * Index rules match {@link insertItem}. `items` must be an array when this
 * is a real call. A present `items` value that is not an array throws
 * before the source array is read. The inputs are not mutated.
 *
 * @returns The new array, or `undefined` when `array` is not an array or the index is out of range.
 * @throws {@link TypeError} When `items` is present and is not an array, or when `array` is an array and `items` is missing.
 */
export function insertItems<Item>(
    insertItemsArguments: InsertItemsArgumentsType<Item>,
): Item[] | undefined {
    const resolved =
        readArgumentRecord<InsertItemsArgumentsType<Item>>(
            insertItemsArguments,
        );
    if (resolved === undefined) return undefined;
    if (!Array.isArray(resolved.items)) {
        throw typeError({
            functionName: "insertItems",
            name: "items",
            requirement: "an array",
            received: resolved.items,
        });
    }

    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    const index = resolveInsertIndex({
        index: resolved.index,
        length: array.length,
    });
    if (index === undefined) return undefined;

    // A loop, not `splice(index, 0, ...items)`: spreading a long `items`
    // array passes every item as an argument and overflows the call stack.
    const items = resolved.items as readonly Item[];
    const result: Item[] = [];
    for (let position = 0; position < index; position += 1) {
        result.push(readItem({ array, index: position }));
    }

    for (let position = 0; position < items.length; position += 1) {
        result.push(readItem({ array: items, index: position }));
    }

    for (let position = index; position < array.length; position += 1) {
        result.push(readItem({ array, index: position }));
    }

    return result;
}
